// Unit tests for audits/verification.js (task 12.4; Requirements 11.2, 11.3,
// 11.4). Each rule has a passing and a failing fixture.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { parseDocument } from '../lib/html.js';
import {
  changelogOrderFindings,
  exactFactFindings,
  factFormFindings,
  mentionsRebuild,
  rebuildEntryFindings,
  RULES,
  run,
  scanValues,
  sourcedFindings,
  sourcedKeys,
} from '../verification.js';

const page = (main, { header = '', footer = '' } = {}) =>
  `<!doctype html><html lang="en"><head><title>t</title></head><body><header>${header}</header><main>${main}</main><footer>${footer}</footer></body></html>`;
const doc = (main, options) => parseDocument(page(main, options));
const keysOf = (text) => scanValues(text).map((token) => token.key);
const values = (findings) => findings.map((f) => f.value);

const FACTS = [
  { id: 'ssm-renewal-receipt', label: 'SSM renewal receipt', value: '25 September 2025' },
  { id: 'ssm-certificate', label: 'SSM certificate', value: '202403000557 (JM0997416-U)' },
];

describe('scanValues', () => {
  test('reads English, BM and ISO dates as the same ISO day', () => {
    expect(keysOf('Renewed 25 September 2025, registered 16 Mac 2025, 5 Ogos 2026, built 2026-09-16, paid September 25, 2025.')).toEqual([
      'date:2025-09-25',
      'date:2025-03-16',
      'date:2026-08-05',
      'date:2026-09-16',
      'date:2025-09-25',
    ]);
  });

  test('reads month-years, registration numbers and numbers of 2 or more digits', () => {
    expect(keysOf('Since Disember 2025 and March 2025')).toEqual(['month:2025-12', 'month:2025-03']);
    expect(keysOf('SSM 202403000557 (JM0997416-U), 1,200 leads, 9 brands, GA4, section A3, 25 accounts')).toEqual([
      'number:202403000557',
      'registration:JM0997416U',
      'number:1200',
      'number:25',
    ]);
  });
});

describe('changelog-order', () => {
  test('passes newest-first entries, equal dates allowed, and prefers [data-changelog]', () => {
    const html = `<ul><li>not an entry</li></ul><ol data-changelog>
      <li><time datetime="2026-10-27">27 October 2026</time> Portfolio</li>
      <li><time datetime="2026-10-18">18 October 2026</time> Short link</li>
      <li><time datetime="2026-10-18">18 October 2026</time> Consulting</li></ol>`;
    expect(changelogOrderFindings(doc(html))).toEqual([]);
  });

  test('fails an older entry above a newer one, an entry without time[datetime] and a bad datetime', () => {
    const html = `<ol>
      <li><time datetime="2026-10-01">1 October 2026</time> A</li>
      <li><time datetime="2026-10-18">18 October 2026</time> B</li>
      <li><p class="doc-date">8 October 2026</p> C</li>
      <li><time datetime="2026-13-01">bad</time> D</li></ol>`;
    const findings = changelogOrderFindings(doc(html));
    expect(findings.map((f) => [f.element, f.value])).toEqual([
      ['entry 3', '8 October 2026 C'],
      ['time[datetime]', '2026-10-18'],
      ['time[datetime]', '2026-13-01'],
    ]);
  });

  test('fails a page with no entry list', () => {
    expect(changelogOrderFindings(doc('<p>No list.</p>'))).toHaveLength(1);
  });
});

describe('sourced-values', () => {
  const keys = sourcedKeys(['25 September 2025', '2025-03-16', '202403000557 (JM0997416-U)']);

  test('passes sourced values in any date form and ignores the header and footer', () => {
    const html = `<p>Renewed 25 September 2025. Domain 16 Mac 2025.</p><p>202403000557 (JM0997416-U)</p>
      <time datetime="2025-09-25">25 Sep 2025</time>`;
    expect(sourcedFindings(doc(html, { header: 'Since 2099', footer: '© 2099 ref 12345' }), keys)).toEqual([]);
  });

  test('fails unsourced dates, numbers, registrations and datetime values, and a month-year of a sourced day', () => {
    const html = `<p>Started 30 December 2023 with 9 brands and 25 accounts, ref SA0123456-X, since September 2025.</p>
      <time datetime="2026-10-27">27 October 2026</time>`;
    const findings = sourcedFindings(doc(html), keys);
    expect(findings.map((f) => [f.element, f.value])).toEqual([
      ['<p>', '30 December 2023'],
      ['<p>', '25'],
      ['<p>', 'SA0123456-X'],
      ['<p>', 'September 2025'],
      ['<main>', '27 October 2026'],
      ['time[datetime]', '2026-10-27'],
    ]);
    expect(findings[0].message).toBe('date is not in claims/facts.yaml or a Source_Record');
  });
});

describe('exact-fact and fact-form on facts.html', () => {
  test('pass when every fact appears with exactly its text', () => {
    const d = doc('<dl><dt>Renewed</dt><dd>25 September 2025</dd><dt>SSM</dt><dd>202403000557   (JM0997416-U)</dd></dl>');
    expect(exactFactFindings(d, FACTS)).toEqual([]);
    expect(factFormFindings(d, FACTS)).toEqual([]);
  });

  test('exact-fact fails a different case and a value split across cells', () => {
    const d = doc('<dl><dd>25 september 2025</dd><dd>202403000557</dd><dd>(JM0997416-U)</dd></dl>');
    expect(values(exactFactFindings(d, FACTS))).toEqual(['25 September 2025', '202403000557 (JM0997416-U)']);
  });

  test('fact-form fails ISO, abbreviated and rounded dates and reformatted numbers', () => {
    const d = doc(`<dd>25 September 2025</dd><dd>202403000557 (JM0997416-U)</dd>
      <p>Renewed 2025-09-25, in September 2025, also 25 Sep 2025.</p><p>202,403,000,557 jm0997416-u</p>`);
    expect(values(factFormFindings(d, FACTS))).toEqual(['2025-09-25', 'September 2025', '25 Sep 2025', '202,403,000,557', 'jm0997416-u']);
  });
});

describe('rebuild-entry', () => {
  const changelog = (first) => doc(`<ol>${first}<li><time datetime="2026-10-27">27 October 2026</time><p>Portfolio</p></li></ol>`);

  test('passes an entry dated on the release date that mentions the rebuild', () => {
    const d = changelog('<li><time datetime="2026-12-01">1 December 2026</time><h2>Site rebuilt</h2><p>New identity.</p></li>');
    expect(rebuildEntryFindings(d, '2026-12-01')).toEqual([]);
  });

  test('fails without the rebuild words, on another date, or with a bad release date', () => {
    const noWord = changelog('<li><time datetime="2026-12-01">1 December 2026</time><p>New portfolio page</p></li>');
    const otherDate = changelog('<li><time datetime="2026-11-30">30 November 2026</time><p>Site rebuilt</p></li>');
    expect(rebuildEntryFindings(noWord, '2026-12-01')).toHaveLength(1);
    expect(rebuildEntryFindings(otherDate, '2026-12-01')).toHaveLength(1);
    expect(rebuildEntryFindings(otherDate, '2026-12')[0].message).toMatch(/not a valid YYYY-MM-DD/);
  });

  test('mentionsRebuild matches whole words only', () => {
    expect(mentionsRebuild('Rebuild: new identity')).toBe(true);
    expect(mentionsRebuild('The site rebuilds')).toBe(true);
    expect(mentionsRebuild('A new build')).toBe(false);
  });
});

describe('run', () => {
  let root;
  afterEach(() => {
    if (root) rmSync(root, { recursive: true, force: true });
    root = undefined;
  });

  const write = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  const PAGES = [
    { outPath: 'about.html', group: 'verification' },
    { outPath: 'facts.html', group: 'verification' },
    { outPath: 'changelog.html', group: 'verification' },
    { outPath: 'index.html', group: 'core' },
    { outPath: 'start-here.html', group: 'utility', frozen: true },
  ];
  const setup = ({ facts = true } = {}) => {
    root = mkdtempSync(join(tmpdir(), 'verification-run-'));
    if (facts) {
      write('claims/facts.yaml', 'facts:\n  - id: ssm-renewal-receipt\n    label: SSM renewal receipt\n    value: "25 September 2025"\n    iso_date: "2025-09-25"\n');
    }
    write('claims/sources/rebuild.yaml', 'date: "2026-12-01"\n');
    write('dist/about.html', page('<p>Registered 25 September 2025.</p>'));
    write('dist/facts.html', page('<dl><dt>SSM renewal receipt</dt><dd>25 September 2025</dd></dl>'));
    write(
      'dist/changelog.html',
      page(`<ol><li><time datetime="2026-12-01">1 December 2026</time><p>Site rebuilt.</p></li>
        <li><time datetime="2025-09-25">25 September 2025</time><p>Renewed.</p></li></ol>`),
    );
  };
  const audit = (flags) => {
    const lines = [];
    const result = run({ distDir: join(root, 'dist'), pages: PAGES, repoRoot: root, flags, log: (line) => lines.push(line) });
    return { ...result, log: lines.join('\n') };
  };

  test('without --release-date the rebuild-entry rule is skipped and logged, and other pages are exempt', () => {
    setup();
    const { violations, exempt, log } = audit({});
    expect(violations).toEqual([]);
    expect(log).toMatch(/rebuild-entry skipped/);
    expect(log).toMatch(/rebuild-entry: skipped, release mode only/);
    expect(exempt.map((e) => e.page)).toEqual(['index.html', 'start-here.html']);
  });

  test('in release mode the rebuild entry must exist on the release date', () => {
    setup();
    expect(audit({ 'release-date': '2026-12-01' }).violations).toEqual([]);
    const { violations, log } = audit({ 'release-date': '2026-12-02' });
    expect(violations.map((v) => [v.page, v.rule])).toEqual([['changelog.html', RULES.REBUILD_ENTRY]]);
    expect(log).toMatch(/rebuild-entry 1/);
  });

  test('a date or number in a Source_Record note or document is not sourced; its date field is', () => {
    setup();
    write(
      'claims/sources/build.yaml',
      'claim_ids: [static-build]\ndocument: README.md (lines 44 to 46)\ndate: "2026-09-16"\nconfirmed_by: ""\nnote: The first commit is dated 8 October 2026.\n',
    );
    write('dist/about.html', page('<p>Built 16 September 2026, first commit 8 October 2026, lines 44 to 46.</p>'));
    const found = audit({}).violations.filter((v) => v.rule === RULES.SOURCED);
    expect(found.map((v) => [v.page, v.value])).toEqual([
      ['about.html', '8 October 2026'],
      ['about.html', '44'],
      ['about.html', '46'],
    ]);
  });

  test('a missing facts.yaml and a missing page are violations, never a silent pass', () => {
    setup({ facts: false });
    rmSync(join(root, 'dist/about.html'));
    const rules = audit({}).violations.map((v) => v.rule);
    expect(rules).toContain(RULES.FACT_SET);
    expect(rules).toContain(RULES.MISSING_PAGE);
    expect(rules).not.toContain(RULES.SOURCED);
  });
});
