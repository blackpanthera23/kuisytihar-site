// Portfolio audit (task 13.1). Every brand-like name, account ID and token
// here is made up; the real denylist terms are never written into the tree.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';

import { pages } from '../../site.manifest.js';
import { loadPartials, pageContext, renderPage } from '../../build/partials.js';
import { portfolioContext } from '../../build/portfolio.js';
import {
  RULES,
  cli,
  denylistMatches,
  entryFindings,
  lineUnits,
  pageFindings,
  pageTextUnits,
  renderDenylist,
  run,
  termHash,
  textFindings,
} from '../portfolio.js';

const REPO_ROOT = resolve(import.meta.dirname, '..', '..');
const hashes = new Set(['Zorblax Foods', 'Quillon', '4444333322221111'].map(termHash));
const rulesOf = (violations) => violations.map((v) => v.rule);

const entry = (order, extra = {}) => ({
  order,
  draft: true,
  category: `Kategori ${order}`,
  context: 'Konteks.',
  work: 'Kerja.',
  decision_logic: 'Logik.',
  artifact: null,
  adAccountCount: 2,
  hasPermissionRecord: false,
  resultFigures: [],
  ...extra,
});
const figure = (extra = {}) => ({
  label: 'Kos per lead',
  value: 'RM12',
  source_system: 'Sistem Ujian',
  extracted: '2026-11-01',
  window: 'Oktober 2026',
  direction: 'loss',
  source_record: 'claims/sources/contoh.md',
  ...extra,
});
const data = (entries, extra = {}) => ({ orderNote: 'Disusun ikut nombor.', showAdAccountCount: false, entries, ...extra });

const FIXTURE = `<!doctype html><html lang="{{page.lang}}"><head>{{> head-meta }}</head><body>{{> header }}
<main id="main"><h1>Contoh kerja</h1><section>{{> portfolio-entries }}</section></main>{{> footer }}</body></html>`;
const partials = loadPartials();
const portfolioPage = pages.find((page) => page.id === 'portfolio');
const rendered = (value) =>
  renderPage(FIXTURE, { ...pageContext(portfolioPage, pages), ...(value ? { portfolio: portfolioContext(value) } : {}) }, partials);

describe('terms', () => {
  test('a term matches across case and punctuation, only as whole words', () => {
    expect(denylistMatches('Kerja untuk ZORBLAX-foods!', hashes)).toEqual(['zorblax foods']);
    expect(denylistMatches('superzorblax foods dan zorblaxfoods', hashes)).toEqual([]);
    expect(termHash('  ')).toBeNull();
    expect(termHash('satu dua tiga empat lima enam tujuh')).toBeNull();
  });

  test('the denylist file holds a header and sorted unique hashes only', () => {
    const text = renderDenylist([termHash('b'), termHash('a'), termHash('a')], ['Tajuk']);
    const lines = text.trim().split('\n');
    expect(lines[0]).toBe('# Tajuk');
    expect(lines.slice(1)).toEqual([termHash('a'), termHash('b')].sort());
  });
});

describe('textFindings', () => {
  test('flags denylisted terms in visible text, the title and attributes', () => {
    const html = '<html><head><title>Quillon</title></head><body><p>Bersama Zorblax Foods.</p><img src="a.png" alt="x" data-x="quillon"></body></html>';
    const found = textFindings(pageTextUnits(html), hashes, 'portfolio.html');
    expect(rulesOf(found)).toEqual([RULES.DENYLISTED_TERM, RULES.DENYLISTED_TERM, RULES.DENYLISTED_TERM]);
  });

  test('flags account IDs, tokens and API response bodies, not phone numbers or the build marker', () => {
    const text = [
      'Akaun act_123456 dan 9876543210987654.',
      'Token EAAGm0PX4ZCpsBAabcdefghijklmnop123 dan 0123456789abcdef0123456789abcdef01.',
      'Respons {"data": [], "paging": {}}',
      'Hubungi 601123456789.',
    ].join(' ');
    const found = textFindings([{ element: '<p>', text }], new Set(), 'portfolio.html');
    expect(found.map((v) => v.message.split(';')[0])).toEqual([
      'Meta ad account ID',
      'long digit run (ad account ID shape)',
      'Meta access token',
      'hex token',
      'API response body',
      'API response body',
    ]);
    const marker = '<html><head><meta name="build-commit" content="0123456789abcdef0123456789abcdef01234567"></head><body></body></html>';
    expect(textFindings(pageTextUnits(marker), new Set(), 'portfolio.html')).toEqual([]);
  });

  test('scans every line of the YAML, comments included', () => {
    const found = textFindings(lineUnits('# dari Zorblax Foods\ncategory: Kedai'), hashes, 'content/portfolio.yaml');
    expect(found).toHaveLength(1);
    expect(found[0].element).toBe('line 1');
  });
});

describe('entryFindings', () => {
  const exists = (path) => path === 'claims/sources/contoh.md';

  test('passes anonymized entries and a permitted, sourced figure', () => {
    const value = data([entry(1), entry(2, { hasPermissionRecord: true, resultFigures: [figure()] })]);
    expect(entryFindings(value, { sourceExists: exists })).toEqual([]);
  });

  test('fails a figure without a Permission_Record or without a Source_Record file', () => {
    const noPermission = data([entry(1, { resultFigures: [figure()] })]);
    expect(rulesOf(entryFindings(noPermission, { sourceExists: exists }))).toEqual([RULES.FIGURE_WITHOUT_RECORDS]);
    const missing = data([entry(1, { hasPermissionRecord: true, resultFigures: [figure({ source_record: 'claims/sources/tiada.md' })] })]);
    expect(rulesOf(entryFindings(missing, { sourceExists: exists }))).toEqual([RULES.FIGURE_WITHOUT_RECORDS]);
    const inPublic = data([entry(1, { hasPermissionRecord: true, resultFigures: [figure({ source_record: 'public/x.md' })] })]);
    expect(rulesOf(entryFindings(inPublic, { sourceExists: () => true }))).toEqual([RULES.FIGURE_WITHOUT_RECORDS]);
  });

  test('fails unknown fields, duplicate orders and a figure missing its window', () => {
    const value = data([
      entry(1, { brand: 'Quillon' }),
      entry(1),
      entry(2, { hasPermissionRecord: true, resultFigures: [figure({ window: '' })] }),
    ]);
    const found = entryFindings(value, { sourceExists: exists });
    expect(rulesOf(found)).toEqual([RULES.SCHEMA, RULES.SCHEMA, RULES.SCHEMA]);
    expect(found.map((v) => v.value)).toEqual(['brand', 'order', 'window']);
  });
});

describe('pageFindings', () => {
  test('a rendered anonymized portfolio passes', () => {
    const value = data([entry(1), entry(2)], { showAdAccountCount: true });
    expect(pageFindings(rendered(value), value)).toEqual([]);
  });

  test('fails an entry that is not rendered or not marked anonymized', () => {
    const value = data([entry(1), entry(2)]);
    const html = rendered(data([entry(1)])).replace('data-anonymized="true"', 'data-anonymized="false"');
    expect(rulesOf(pageFindings(html, value))).toEqual([RULES.NOT_ANONYMIZED, RULES.NOT_ANONYMIZED]);
  });

  test('a figure outside entries in a heading or beside an aggregation word is a blended total', () => {
    const value = data([entry(1)]);
    const html = rendered(value)
      .replace('<h1>Contoh kerja</h1>', '<h1>RM1.2 juta belanja iklan</h1><p>Jumlah semua: 4.6× ROAS</p><p>Kos turun 12%</p>');
    expect(rulesOf(pageFindings(html, value))).toEqual([RULES.BLENDED_TOTAL, RULES.BLENDED_TOTAL, RULES.FIGURE_WITHOUT_RECORDS]);
  });

  test('a figure written into an entry without a data-result-figure is unsourced', () => {
    const value = data([entry(1)]);
    const html = rendered(value).replace('<dd>Kerja.</dd>', '<dd>Kerja. 1,200 pembelian.</dd>');
    expect(rulesOf(pageFindings(html, value))).toEqual([RULES.FIGURE_WITHOUT_RECORDS]);
  });

  test('the published count must be the one sum of the entries', () => {
    const value = data([entry(1), entry(2, { adAccountCount: 3 })], { showAdAccountCount: true });
    const html = rendered(value);
    expect(html).toContain('data-ad-account-total>5<');
    expect(rulesOf(pageFindings(html.replace('data-ad-account-total>5<', 'data-ad-account-total>44<'), value))).toEqual([RULES.AD_ACCOUNT_COUNT]);
    const extra = html.replace('<h1>Contoh kerja</h1>', '<h1>Contoh kerja</h1><p>Merentas 25 ad accounts.</p>');
    expect(rulesOf(pageFindings(extra, value))).toEqual([RULES.AD_ACCOUNT_COUNT]);
  });
});

describe('run', () => {
  const dirs = [];
  const tempDist = (html) => {
    const dir = mkdtempSync(join(tmpdir(), 'kdh-portfolio-'));
    dirs.push(dir);
    if (html !== null) writeFileSync(join(dir, 'portfolio.html'), html);
    mkdirSync(join(dir, 'assets'), { recursive: true });
    return dir;
  };
  afterAll(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

  test('content/portfolio.yaml rendered into a page passes against the real denylist', () => {
    const result = run({ distDir: tempDist(rendered(null)), pages, repoRoot: REPO_ROOT, log: () => {} });
    expect(result.violations).toEqual([]);
    expect(result.exempt.map((e) => e.page)).not.toContain('portfolio.html');
    expect(result.exempt).toHaveLength(pages.length - 1);
  });

  test('a missing page is a violation', () => {
    const result = run({ distDir: tempDist(null), pages, repoRoot: REPO_ROOT, log: () => {} });
    expect(rulesOf(result.violations)).toEqual([RULES.MISSING_PAGE]);
  });
});

describe('cli', () => {
  test('--hash prints the hash of one term; anything else is a usage error', () => {
    const lines = [];
    expect(cli(['--hash', 'Quillon'], (line) => lines.push(line), () => {})).toBe(0);
    expect(lines).toEqual([termHash('quillon')]);
    expect(cli([], () => {}, () => {})).toBe(2);
    expect(cli(['--hash', '!!'], () => {}, () => {})).toBe(2);
  });
});
