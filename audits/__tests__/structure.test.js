// Unit tests for audits/structure.js (Requirements 4.6, 7.4, 7.5, 7.6, 7.7,
// 7.8, 8.4, 11.7). Each rule has a passing and a failing fixture. The
// property tests for Properties 11 and 12 are optional later tasks (7.7, 7.8).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { parseDocument } from '../lib/html.js';
import {
  altReason,
  checkPage,
  countByRule,
  dimensionsReason,
  firstFocusable,
  formatReason,
  headingOrderFindings,
  headings,
  isContentImage,
  isFocusable,
  landmarkFindings,
  langReason,
  lazyReason,
  oneH1Finding,
  RULES,
  rulesForGroup,
  run,
  skipLinkFindings,
  srcsetReason,
  tableNameReason,
  thScopeFindings,
} from '../structure.js';

const SHELL_TOP = '<a class="skip" href="#main">Langkau ke kandungan</a><header><nav><a href="index.html">Utama</a></nav></header>';
const SHELL_BOTTOM = '<footer><a href="privacy.html">Privasi</a></footer>';
const GOOD_IMG = '<img src="img/a.webp" srcset="img/a.webp 1200w, img/b.webp 2400w" width="1200" height="800" loading="lazy" alt="Meja kerja">';

function page(body, lang = 'ms') {
  return `<!doctype html><html lang="${lang}"><head><title>t</title></head><body>${body}</body></html>`;
}
function goodPage(main = '<h1>Tajuk</h1><h2>Bahagian</h2>', lang = 'ms') {
  return page(`${SHELL_TOP}<main id="main">${main}</main>${SHELL_BOTTOM}`, lang);
}
function doc(body) {
  return parseDocument(page(body));
}
function img(attrs) {
  return doc(`<img ${attrs}>`).querySelector('img');
}
function table(html) {
  return doc(html).querySelector('table');
}

describe('landmarks', () => {
  test('passes with header, nav, one main and footer, as elements or roles', () => {
    expect(landmarkFindings(parseDocument(goodPage()))).toEqual([]);
    const roles = doc('<div role="banner"></div><div role="navigation"></div><div role="main"></div><div role="contentinfo"></div>');
    expect(landmarkFindings(roles)).toEqual([]);
  });
  test('fails on a missing landmark and on two mains', () => {
    const missing = landmarkFindings(doc('<header></header><main></main><footer></footer>'));
    expect(missing.map((f) => f.element)).toEqual(['<nav>']);
    const twoMains = landmarkFindings(doc('<header></header><nav></nav><main></main><div role="main"></div><footer></footer>'));
    expect(twoMains).toEqual([{ element: '<main>', value: '2', message: '2 main landmarks; expected exactly one' }]);
  });
});

describe('one-h1 and heading-order', () => {
  test('one h1 passes; none or two fail', () => {
    expect(oneH1Finding(doc('<h1>a</h1><h2>b</h2>'))).toBeNull();
    expect(oneH1Finding(doc('<h2>b</h2>')).value).toBe('0');
    expect(oneH1Finding(doc('<h1>a</h1><h1>b</h1>')).value).toBe('2');
  });
  test('down one level or up any number passes; down two fails', () => {
    expect(headingOrderFindings([1, 2, 3, 2, 3, 4, 2, 1])).toEqual([]);
    expect(headingOrderFindings([2, 3])).toEqual([]);
    const found = headingOrderFindings(headings(doc('<h1>a</h1><h2>b</h2><h4>Langkau</h4>')));
    expect(found).toEqual([{ element: '<h4>', value: 'Langkau', message: 'h2 is followed by h4; a heading may go down only one level' }]);
  });
});

describe('skip-link', () => {
  test('passes when the first focusable element links to an existing #main', () => {
    expect(skipLinkFindings(parseDocument(goodPage()))).toEqual([]);
  });
  test('fails when another control comes first or #main is missing', () => {
    const late = skipLinkFindings(doc('<button>Menu</button><a href="#main">Langkau</a><main id="main"></main>'));
    expect(late).toEqual([{ element: '<button>', value: 'Menu', message: 'the first focusable element is not a skip link to #main' }]);
    const noTarget = skipLinkFindings(doc('<a href="#main">Langkau</a><main></main>'));
    expect(noTarget.map((f) => f.element)).toEqual(['#main']);
    expect(skipLinkFindings(doc('<main id="main"><p>tiada pautan</p></main>'))[0].element).toBe('<a href="#main">');
  });
  test('focusability follows tabindex, disabled and hidden inputs', () => {
    const d = doc('<a>no href</a><input type="hidden"><button disabled>x</button><a href="x.html" tabindex="-1">y</a><div tabindex="0">z</div>');
    expect(firstFocusable(d).localName).toBe('div');
    expect(isFocusable(doc('<summary>s</summary>').querySelector('summary'))).toBe(true);
  });
});

describe('html-lang', () => {
  test('matching primary subtag passes', () => {
    expect(langReason('ms', 'ms')).toBeNull();
    expect(langReason('ms-MY', 'ms')).toBeNull();
    expect(langReason('EN', 'en')).toBeNull();
  });
  test('a missing or different lang fails', () => {
    expect(langReason(null, 'ms')).toMatch(/no lang/);
    expect(langReason('en', 'ms')).toMatch(/expected "ms"/);
  });
});

describe('img-alt and content images', () => {
  test('alt="" counts as alt; a missing alt fails', () => {
    expect(altReason(img('src="a.jpg" alt=""'))).toBeNull();
    expect(altReason(img('src="a.jpg"'))).toMatch(/no alt/);
  });
  test('alt="", role="presentation" and aria-hidden="true" make an image decorative', () => {
    expect(isContentImage(img('src="a.jpg" alt=""'))).toBe(false);
    expect(isContentImage(img('src="a.jpg" alt="x" role="presentation"'))).toBe(false);
    expect(isContentImage(img('src="a.jpg" alt="x" aria-hidden="true"'))).toBe(false);
    expect(isContentImage(img('src="a.jpg" alt="x"'))).toBe(true);
  });
});

describe('img-dimensions, img-format, img-srcset, img-lazy', () => {
  test('a well-formed content image passes every rule', () => {
    const good = doc(GOOD_IMG).querySelector('img');
    expect([dimensionsReason(good), formatReason(good.getAttribute('src')), srcsetReason(good), lazyReason(good)]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
  test('dimensions must be positive integers', () => {
    expect(dimensionsReason(img('width="10" height="0"'))).toMatch(/height/);
    expect(dimensionsReason(img('height="5"'))).toMatch(/width/);
  });
  test('format: webp and avif pass; jpg, png and svg fail', () => {
    expect(formatReason('img/a.AVIF?v=2')).toBeNull();
    expect(formatReason('data:image/webp;base64,AAAA')).toBeNull();
    expect(formatReason('img/a.jpg')).toMatch(/\.jpg/);
    expect(formatReason('logo.svg')).toMatch(/SVG/);
    expect(formatReason('')).toMatch(/no src/);
  });
  test('srcset and lazy can be waived by their markers only', () => {
    expect(srcsetReason(img('src="a.webp" data-single-size'))).toBeNull();
    expect(srcsetReason(img('src="a.webp"'))).toMatch(/srcset/);
    expect(lazyReason(img('src="a.webp" data-above-fold'))).toBeNull();
    expect(lazyReason(img('src="a.webp" loading="eager"'))).toMatch(/lazy/);
  });
});

describe('table-name and th-scope', () => {
  test('caption, aria-label or aria-labelledby names a table', () => {
    expect(tableNameReason(table('<table><caption>Fakta</caption><tr><td>1</td></tr></table>'))).toBeNull();
    expect(tableNameReason(table('<table aria-label="Fakta"><tr><td>1</td></tr></table>'))).toBeNull();
    expect(tableNameReason(table('<h2 id="t">Fakta</h2><table aria-labelledby="t"><tr><td>1</td></tr></table>'))).toBeNull();
  });
  test('an empty caption or no name fails', () => {
    expect(tableNameReason(table('<table><caption> </caption><tr><td>1</td></tr></table>'))).toMatch(/no caption/);
    expect(tableNameReason(table('<table aria-labelledby="none"><tr><td>1</td></tr></table>'))).toMatch(/no caption/);
  });
  test('every th needs a valid scope', () => {
    expect(thScopeFindings(table('<table><tr><th scope="col">A</th><th scope="row">B</th></tr></table>'))).toEqual([]);
    const found = thScopeFindings(table('<table><tr><th>A</th><th scope="cell">B</th></tr></table>'));
    expect(found.map((f) => f.value)).toEqual(['A', 'B']);
  });
});

describe('checkPage', () => {
  test('a well-formed page has no violations', () => {
    const main = `<h1>Fakta</h1>${GOOD_IMG}<img src="img/x.png" alt=""><table><caption>Fakta</caption><tr><th scope="col">A</th></tr></table>`;
    expect(checkPage(goodPage(main, 'en'), { outPath: 'facts.html', lang: 'en', group: 'verification' })).toEqual([]);
  });
  test('violations carry page and rule', () => {
    const violations = checkPage(page('<h1>a</h1><h1>b</h1><img src="a.jpg">', 'en'), { outPath: 'index.html', lang: 'ms', group: 'core' });
    expect(violations.every((v) => v.page === 'index.html')).toBe(true);
    const counts = countByRule(violations);
    expect(counts[RULES.LANDMARKS]).toBe(4);
    expect(counts[RULES.ONE_H1]).toBe(1);
    expect(counts[RULES.SKIP_LINK]).toBe(2);
    expect(counts[RULES.LANG]).toBe(1);
    expect(counts[RULES.IMG_ALT]).toBe(1);
    expect(counts[RULES.IMG_FORMAT]).toBe(1);
  });
  test('utility pages get only the html-lang and img-alt rules', () => {
    expect(rulesForGroup('utility')).toEqual([RULES.LANG, RULES.IMG_ALT]);
    const violations = checkPage(page('<p>Redirecting</p><img src="a.jpg">', 'en'), { outPath: 'book/index.html', lang: 'ms', group: 'utility' });
    expect(violations.map((v) => v.rule).sort()).toEqual([RULES.LANG, RULES.IMG_ALT].sort());
  });
});

describe('run', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });
  function write(outPath, html) {
    const path = join(dir, outPath);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, html);
  }
  test('checks pages, exempts frozen ones, reports missing ones and logs per-rule counts', () => {
    dir = mkdtempSync(join(tmpdir(), 'structure-'));
    write('index.html', goodPage());
    write('book/index.html', page('<a href="https://example.com">Book</a>'));
    write('start-here.html', page('<h3>no structure</h3>'));
    const pages = [
      { outPath: 'index.html', group: 'core', lang: 'ms' },
      { outPath: 'book/index.html', group: 'utility', lang: 'ms' },
      { outPath: 'start-here.html', group: 'utility', lang: 'ms', frozen: true },
      { outPath: 'about.html', group: 'verification', lang: 'en' },
    ];
    const lines = [];
    const result = run({ distDir: dir, pages, log: (line) => lines.push(line) });
    expect(result.violations).toEqual([expect.objectContaining({ page: 'about.html', rule: RULES.MISSING_PAGE })]);
    expect(result.exempt).toEqual([{ page: 'start-here.html', reason: 'frozen, content unchanged per Requirement 13.3' }]);
    expect(lines[0]).toMatch(/structure per rule: landmarks 0, .*missing-page 1/);
    expect(lines[1]).toMatch(/book\/index\.html/);
  });
});
