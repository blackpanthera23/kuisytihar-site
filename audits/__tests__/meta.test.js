// Unit tests for audits/meta.js (Requirements 6.5, 9.1, 9.2, 9.3, 9.8, 9.9,
// 9.11). Each rule has a passing and a failing fixture. The property tests
// for Properties 9 and 26 are optional later tasks (8.2, 8.3).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { parseDocument } from '../lib/html.js';
import {
  canonicalFindings,
  checkPage,
  codePointLength,
  countByRule,
  descriptionFindings,
  duplicateFindings,
  duplicateKeys,
  FACTS_MISSING,
  factLeaves,
  factSetFrom,
  faviconFindings,
  headTitles,
  jsonLdBlockFindings,
  loadFactSet,
  openGraphFindings,
  pageUrlSet,
  RULES,
  run,
  themeColorFindings,
  titleFindings,
  twitterCardFindings,
  viewportFindings,
  viewportReason,
} from '../meta.js';

const ORIGIN = 'https://kuisytihar.com';
const PAGE = Object.freeze({
  id: 'home',
  outPath: 'index.html',
  url: '/',
  canonical: `${ORIGIN}/`,
  title: 'Kuisytihar Digital Hub | Laman utama',
  description: 'Penerangan laman utama untuk ujian.',
  group: 'core',
  lang: 'ms',
  frozen: false,
});
const JSONLD = { '@context': 'https://schema.org', '@type': 'Organization', name: 'Kuisytihar Digital Hub', url: `${ORIGIN}/` };
const FACTS = factSetFrom([{ organization: { name: 'Kuisytihar Digital Hub' } }]);

function head({
  title = PAGE.title,
  description = PAGE.description,
  canonical = PAGE.canonical,
  ogUrl = PAGE.canonical,
  viewport = 'width=device-width, initial-scale=1',
  extra = '',
  omit = [],
} = {}) {
  const tags = {
    viewport: `<meta name="viewport" content="${viewport}">`,
    title: `<title>${title}</title>`,
    description: `<meta name="description" content="${description}">`,
    canonical: `<link rel="canonical" href="${canonical}">`,
    'og:title': `<meta property="og:title" content="${title}">`,
    'og:description': `<meta property="og:description" content="${description}">`,
    'og:type': '<meta property="og:type" content="website">',
    'og:url': `<meta property="og:url" content="${ogUrl}">`,
    'og:image': `<meta property="og:image" content="${ORIGIN}/og-image.jpg">`,
    'twitter:card': '<meta name="twitter:card" content="summary_large_image">',
    'theme-color': '<meta name="theme-color" content="#f3eedf">',
    favicon: '<link rel="icon" href="/favicon.svg">',
  };
  return Object.entries(tags).filter(([key]) => !omit.includes(key)).map(([, tag]) => tag).join('') + extra;
}

function html(options = {}, body = '<h1>Tajuk</h1>') {
  return `<!doctype html><html lang="ms"><head>${head(options)}</head><body>${body}</body></html>`;
}

function ld(value) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return `<script type="application/ld+json">${text}</script>`;
}

const doc = (options, body) => parseDocument(html(options, body));
const rules = (violations) => violations.map((v) => v.rule);

describe('title and description', () => {
  test('pass when present, within caps and equal to the manifest', () => {
    expect(titleFindings(doc(), PAGE)).toEqual([]);
    expect(descriptionFindings(doc(), PAGE)).toEqual([]);
  });

  test('an SVG title in the body is not a head title', () => {
    expect(headTitles(doc({}, '<svg><title>Ikon</title></svg>'))).toEqual([PAGE.title]);
  });

  test('fail when over the cap, counted in code points after collapsing whitespace', () => {
    const long = 'é'.repeat(61);
    expect(codePointLength(`  ${'😀'.repeat(60)}  `)).toBe(60);
    expect(titleFindings(doc({ title: long }), { ...PAGE, title: long })[0].message).toMatch(/61 characters, over 60/);
    const desc = 'a'.repeat(161);
    expect(descriptionFindings(doc({ description: desc }), { ...PAGE, description: desc })[0].message).toMatch(/over 160/);
  });

  test('fail when missing, duplicated or different from the manifest', () => {
    expect(titleFindings(doc({ omit: ['title'] }), PAGE)[0].message).toBe('no <title>');
    expect(titleFindings(doc({ extra: '<title>Dua</title>' }), PAGE)[0].message).toMatch(/2 <title> tags/);
    expect(titleFindings(doc({ title: 'Lain' }), PAGE)[0].message).toMatch(/differs from the manifest/);
    expect(descriptionFindings(doc({ omit: ['description'] }), PAGE)[0].message).toBe('no meta description');
  });

  test('uniqueness: shared values fail on every page that shares them', () => {
    expect(duplicateFindings([{ page: 'a.html', value: 'A' }, { page: 'b.html', value: 'B' }], { rule: RULES.TITLE_UNIQUE, element: '<title>' })).toEqual([]);
    const out = duplicateFindings(
      [{ page: 'a.html', value: 'A' }, { page: 'b.html', value: 'A' }, { page: 'c.html', value: 'C' }],
      { rule: RULES.DESCRIPTION_UNIQUE, element: 'meta description' },
    );
    expect(out.map((v) => [v.page, v.rule])).toEqual([['a.html', 'description-unique'], ['b.html', 'description-unique']]);
  });
});

describe('canonical and Open Graph', () => {
  test('pass when canonical and og:url equal the manifest canonical', () => {
    expect(canonicalFindings(doc(), PAGE)).toEqual([]);
    expect(openGraphFindings(doc(), PAGE)).toEqual([]);
  });

  test('canonical fails when missing, duplicated or different', () => {
    expect(canonicalFindings(doc({ omit: ['canonical'] }), PAGE)[0].message).toMatch(/no link\[rel=canonical\]/);
    expect(canonicalFindings(doc({ extra: `<link rel="canonical" href="${ORIGIN}/">` }), PAGE)[0].message).toMatch(/2 link/);
    expect(canonicalFindings(doc({ canonical: `${ORIGIN}/index.html` }), PAGE)[0].value).toBe(`${ORIGIN}/index.html`);
  });

  test('Open Graph fails on a missing tag or a different og:url', () => {
    expect(openGraphFindings(doc({ omit: ['og:type'] }), PAGE).map((f) => f.element)).toEqual(['og:type']);
    expect(openGraphFindings(doc({ ogUrl: `${ORIGIN}/x` }), PAGE)[0].message).toMatch(/og:url is not the manifest canonical/);
  });

  test('twitter:card passes when present and fails when missing', () => {
    expect(twitterCardFindings(doc())).toEqual([]);
    expect(twitterCardFindings(doc({ omit: ['twitter:card'] }))).toHaveLength(1);
  });
});

describe('favicon and theme-color', () => {
  test('a rel containing the icon token passes', () => {
    expect(faviconFindings(doc({ omit: ['favicon'], extra: '<link rel="shortcut icon" href="/f.ico">' }))).toEqual([]);
    expect(themeColorFindings(doc())).toEqual([]);
  });

  test('fail when absent; apple-touch-icon alone is not a favicon', () => {
    expect(faviconFindings(doc({ omit: ['favicon'], extra: '<link rel="apple-touch-icon" href="/a.png">' }))).toHaveLength(1);
    expect(themeColorFindings(doc({ omit: ['theme-color'] }))).toHaveLength(1);
  });
});

describe('viewport', () => {
  test.each([
    'width=device-width, initial-scale=1',
    'initial-scale=1,width=device-width',
    '  width = device-width ,initial-scale= 1 ',
  ])('passes: %s', (content) => {
    expect(viewportReason(content)).toBeNull();
  });

  test.each([
    ['width=device-width, initial-scale=1, maximum-scale=1', /maximum-scale/],
    ['width=device-width, initial-scale=1, user-scalable=no', /user-scalable/],
    ['width=device-width, initial-scale=1, minimum-scale=1', /minimum-scale/],
    ['width=device-width', /exactly/],
    ['width=device-width, initial-scale=1.0', /exactly/],
    ['width=device-width, initial-scale=1, viewport-fit=cover', /exactly/],
    ['width=device-width, width=device-width', /exactly/],
    ['', /exactly/],
  ])('fails: %s', (content, message) => {
    expect(viewportReason(content)).toMatch(message);
  });

  test('a page without a viewport meta, or with two, fails', () => {
    expect(viewportFindings(doc())).toEqual([]);
    expect(viewportFindings(doc({ omit: ['viewport'] }))[0].message).toBe('no meta viewport');
    expect(viewportFindings(doc({ extra: '<meta name="viewport" content="width=device-width">' }))[0].message).toMatch(/2 meta viewport/);
  });
});

describe('JSON-LD parse and round-trip', () => {
  test('a valid block passes', () => {
    const block = jsonLdBlockFindings(JSON.stringify(JSONLD));
    expect(block.ok).toBe(true);
    expect(block.findings).toEqual({ parse: [], roundTrip: [] });
  });

  test('invalid JSON fails the parse rule', () => {
    const block = jsonLdBlockFindings('{"name": "x",}');
    expect(block.ok).toBe(false);
    expect(block.findings.parse[0].message).toMatch(/does not parse/);
  });

  test('duplicate keys fail, at the root, nested and after unescaping', () => {
    expect(duplicateKeys('{"a":1,"b":{"a":2},"c":[{"a":3},{"a":4}]}')).toEqual([]);
    expect(duplicateKeys('{"name":"a","name":"b"}')).toEqual([{ key: 'name', path: '' }]);
    expect(duplicateKeys('{"x":{"k":"\\"k","k":2}}')).toEqual([{ key: 'k', path: 'x' }]);
    expect(duplicateKeys('{"list":[{"a":1,"\\u0061":2}]}')).toEqual([{ key: 'a', path: 'list[0]' }]);
    const block = jsonLdBlockFindings('{"@type":"Thing","name":"a","name":"b"}');
    expect(block.findings.roundTrip[0]).toMatchObject({ value: 'name', message: 'duplicate key "name"' });
  });

  test('values that change when re-serialised fail the round-trip', () => {
    expect(jsonLdBlockFindings('{"n": 1e400}').findings.roundTrip[0].message).toMatch(/re-serialised/);
    expect(jsonLdBlockFindings('{"n": -0}').findings.roundTrip).toHaveLength(1);
  });
});

describe('JSON-LD facts', () => {
  const urls = pageUrlSet([PAGE], ORIGIN);

  test('the exclusion list drops @context, @type, @id and page URLs only', () => {
    const value = {
      '@context': { x: 'y' },
      '@type': ['A', 'B'],
      '@id': 'https://example.com/#org',
      url: `${ORIGIN}/`,
      sameAs: [`${ORIGIN}/`, 'https://threads.net/@x'],
      email: 'akmal@kuisytihar.com',
      count: 30,
      image: `${ORIGIN}/`,
    };
    expect(factLeaves(value, urls)).toEqual([
      { path: 'sameAs[1]', value: 'https://threads.net/@x' },
      { path: 'email', value: 'akmal@kuisytihar.com' },
      { path: 'count', value: '30' },
      { path: 'image', value: `${ORIGIN}/` },
    ]);
  });

  test('passes when every value is in the fact set and fails per missing value', () => {
    expect(checkPage(html({}, ld(JSONLD)), { page: PAGE, factSet: FACTS, pageUrls: urls })).toEqual([]);
    const out = checkPage(html({}, ld({ ...JSONLD, foundingDate: '2023-12-30' })), { page: PAGE, factSet: FACTS, pageUrls: urls });
    expect(out).toEqual([
      expect.objectContaining({ rule: RULES.JSONLD_FACTS, element: 'ld+json[0] foundingDate', value: '2023-12-30' }),
    ]);
  });

  test('a missing claims/facts.yaml fails loudly once per page with JSON-LD', () => {
    const missing = factSetFrom([], [FACTS_MISSING]);
    const withLd = checkPage(html({}, ld(JSONLD) + ld(JSONLD)), { page: PAGE, factSet: missing, pageUrls: urls });
    expect(withLd).toEqual([expect.objectContaining({ rule: RULES.JSONLD_FACTS, message: FACTS_MISSING })]);
    expect(checkPage(html(), { page: PAGE, factSet: missing, pageUrls: urls })).toEqual([]);
  });
});

describe('loadFactSet and run', () => {
  let root;
  afterEach(() => {
    if (root) rmSync(root, { recursive: true, force: true });
    root = undefined;
  });

  function write(path, text) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }

  test('loadFactSet reports a missing facts.yaml and reads facts plus Source_Records', () => {
    root = mkdtempSync(join(tmpdir(), 'meta-claims-'));
    expect(loadFactSet(root).errors).toEqual([FACTS_MISSING]);
    write('claims/facts.yaml', 'founded: 2023-12-30\nname: Kuisytihar Digital Hub\n');
    write('claims/sources/ssm.yaml', 'document: SSM certificate\nclaim_ids: [ssm-number]\ndate: "2024-01-05"\n');
    write('claims/sources/notes.md', 'ignored: yes');
    const set = loadFactSet(root);
    expect(set.errors).toEqual([]);
    expect([...set.values].sort()).toEqual(['2023-12-30', '2024-01-05', 'Kuisytihar Digital Hub']);
    write('claims/sources/bad.yaml', 'a: [');
    expect(loadFactSet(root).errors[0]).toMatch(/claims\/sources\/bad\.yaml does not parse/);
  });

  test('a date or number in a Source_Record note or document is not a source; its date field is', () => {
    root = mkdtempSync(join(tmpdir(), 'meta-free-text-'));
    write('claims/facts.yaml', 'name: Kuisytihar Digital Hub\n');
    write(
      'claims/sources/build.yaml',
      'claim_ids: [static-build]\ndocument: README.md (lines 44 to 46)\ndate: "2026-09-16"\nconfirmed_by: ""\nnote: First commit dated 8 October 2026, 2026-10-08, 44.\n',
    );
    const factSet = loadFactSet(root);
    for (const value of ['2026-10-08', '8 October 2026', '44', 'README.md (lines 44 to 46)', 'static-build']) {
      expect(factSet.values.has(value)).toBe(false);
    }
    const block = { '@context': 'https://schema.org', name: 'Kuisytihar Digital Hub', dateModified: '2026-09-16', dateCreated: '2026-10-08', size: 44 };
    const found = checkPage(html({}, ld(block)), { page: PAGE, factSet, pageUrls: pageUrlSet([PAGE], ORIGIN) });
    expect(found.filter((v) => v.rule === RULES.JSONLD_FACTS).map((v) => v.value)).toEqual(['2026-10-08', '44']);
  });

  test('run checks Core_Pages, exempts frozen and utility pages, and logs per-rule counts', () => {
    root = mkdtempSync(join(tmpdir(), 'meta-run-'));
    write('claims/facts.yaml', 'name: Kuisytihar Digital Hub\n');
    // about.html reuses the home title and description, so it fails the title
    // rule (differs from its manifest title) and both uniqueness rules.
    const other = { ...PAGE, id: 'about', outPath: 'about.html', url: '/about.html', canonical: `${ORIGIN}/about.html`, title: 'Tentang | Kuisytihar Digital Hub' };
    const pages = [
      PAGE,
      other,
      { ...PAGE, id: 'gone', outPath: 'gone.html', url: '/gone.html', canonical: `${ORIGIN}/gone.html` },
      { ...PAGE, id: 'book', outPath: 'book/index.html', group: 'utility' },
      { ...PAGE, id: 'frozen', outPath: 'start-here.html', group: 'utility', frozen: true },
    ];
    write('dist/index.html', html({}, ld(JSONLD)));
    write('dist/about.html', html({ canonical: other.canonical, ogUrl: other.canonical }));
    write('dist/book/index.html', '<html><head></head><body></body></html>');
    const lines = [];
    const result = run({ distDir: join(root, 'dist'), pages, siteOrigin: ORIGIN, repoRoot: root, log: (line) => lines.push(line) });

    expect(rules(result.violations).sort()).toEqual([
      'description-unique', 'description-unique', 'missing-page', 'title', 'title-unique', 'title-unique',
    ]);
    expect(result.violations.find((v) => v.rule === 'title')).toMatchObject({ page: 'about.html' });
    expect(result.exempt.map((e) => e.page)).toEqual(['book/index.html', 'start-here.html']);
    expect(lines[0]).toMatch(/^ {2}meta per rule: title 1, title-unique 2, description 0, description-unique 2/);
    expect(countByRule(result.violations)[RULES.MISSING_PAGE]).toBe(1);
  });
});
