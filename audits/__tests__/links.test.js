// Unit tests for audits/links.js (Requirements 5.1, 5.2, 5.3, 5.5, 5.6, 5.7,
// 5.8, 7.9, 16.6). Each rule has a passing and a failing fixture. The
// property tests for Properties 2, 3, 4 and 7 are optional later tasks.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { parseDocument } from '../lib/html.js';
import {
  accessibleName,
  buttonReason,
  checkPage,
  checkReference,
  classifyReference,
  collectAnchorTargets,
  collectReferences,
  countByRule,
  deadHrefReason,
  genericNameReason,
  newTabNameReason,
  noopenerReason,
  opensNewTab,
  parseSrcset,
  RULES,
  run,
} from '../links.js';

const ORIGIN = 'https://kuisytihar.com';
const FILES = new Set(['index.html', 'consulting.html', 'book/index.html', 'img/a.webp', 'img/b.webp', '404.html']);
const TARGETS = { 'index.html': new Set(['servis', 'main']), 'consulting.html': new Set(['main']) };
const targetsFor = (outPath) => TARGETS[outPath] ?? null;

function page(body) {
  return `<!doctype html><html lang="ms"><head><title>t</title></head><body>${body}</body></html>`;
}

function first(html, selector) {
  return parseDocument(page(html)).querySelector(selector);
}

function rulesOf(violations) {
  return violations.map((v) => v.rule);
}

describe('parseSrcset', () => {
  test('splits candidates and drops descriptors', () => {
    expect(parseSrcset('img/a.webp 1200w, img/b.webp 2400w')).toEqual(['img/a.webp', 'img/b.webp']);
  });

  test('keeps commas inside a data: URL and handles trailing commas', () => {
    expect(parseSrcset('data:image/png;base64,AAAA 1x,img/b.webp,')).toEqual(['data:image/png;base64,AAAA', 'img/b.webp']);
  });

  test('returns nothing for an empty value', () => {
    expect(parseSrcset('  ,  ')).toEqual([]);
  });
});

describe('collectReferences and collectAnchorTargets', () => {
  test('returns one reference per srcset candidate and per checked attribute', () => {
    const document = parseDocument(page('<img src="img/a.webp" srcset="img/a.webp 1x, img/b.webp 2x" alt=""><meta content="/x">'));
    expect(collectReferences(document).map((r) => `${r.element} ${r.value}`)).toEqual([
      '<img src> img/a.webp',
      '<img srcset> img/a.webp',
      '<img srcset> img/b.webp',
    ]);
  });

  test('ids and <a name> are fragment targets', () => {
    const document = parseDocument(page('<section id="servis"></section><a name="lama"></a>'));
    expect([...collectAnchorTargets(document)].sort()).toEqual(['lama', 'servis']);
  });
});

describe('broken-reference', () => {
  const options = { outPath: 'index.html', files: FILES, siteOrigin: ORIGIN, targetsFor };

  test('passes existing files, directories, absolute site URLs and known fragments', () => {
    for (const value of ['consulting.html', 'book/', 'consulting', `${ORIGIN}/consulting`, '#servis', 'index.html#servis']) {
      expect(checkReference(value, options), value).toBeNull();
    }
  });

  test('flags a missing file and a missing in-page id', () => {
    expect(checkReference('portfolio.html', options)).toMatch(/no file in dist/);
    expect(checkReference('#tiada', options)).toMatch(/no element with id "tiada" on this page/);
  });

  test('checks a cross-page fragment against the target page', () => {
    const fromConsulting = { ...options, outPath: 'consulting.html' };
    expect(checkReference('index.html#servis', fromConsulting)).toBeNull();
    expect(checkReference('index.html#harga', fromConsulting)).toMatch(/no element with id "harga" on index.html/);
  });

  test('flags an empty src and a path above the site root', () => {
    expect(checkReference('', options)).toBe('empty reference');
    expect(checkReference('../x.html', options)).toMatch(/above the site root/);
  });
});

describe('link-form', () => {
  test('passes relative paths, absolute site URLs, externals and allowed schemes', () => {
    for (const value of ['consulting.html', '../index.html', `${ORIGIN}/`, 'https://example.com/', '#main', 'mailto:a@b.c', 'tel:+60123']) {
      expect(classifyReference(value, { outPath: 'book/index.html' }), value).toBeNull();
    }
    expect(classifyReference('data:image/png;base64,AAAA', { tag: 'img' })).toBeNull();
  });

  test('flags root-absolute, localhost and javascript: values', () => {
    expect(classifyReference('/portfolio.html', { outPath: 'index.html' })).toMatch(/root-absolute/);
    expect(classifyReference('http://localhost:5173/', { outPath: 'index.html' })).toMatch(/localhost/);
    expect(classifyReference('javascript:void(0)', { outPath: 'index.html', tag: 'iframe' })).toBe('javascript: URL');
  });

  test('flags data: outside <img> and other schemes', () => {
    expect(classifyReference('data:text/html,x', { tag: 'iframe' })).toMatch(/data: scheme is not allowed/);
    expect(classifyReference('ftp://x.test/f', { tag: 'a' })).toMatch(/ftp: scheme is not allowed/);
  });

  test('on 404.html internal links must be absolute site URLs', () => {
    const on404 = { outPath: '404.html' };
    expect(classifyReference(`${ORIGIN}/`, on404)).toBeNull();
    expect(classifyReference(`${ORIGIN}/consulting`, on404)).toBeNull();
    expect(classifyReference('#main', on404)).toBeNull();
    expect(classifyReference('index.html', on404)).toMatch(/must be absolute/);
    expect(classifyReference('/', on404)).toMatch(/must be absolute/);
  });
});

describe('dead-control', () => {
  test('flags href="#", an empty href and javascript: links', () => {
    expect(deadHrefReason('#')).toMatch(/goes nowhere/);
    expect(deadHrefReason('  ')).toBe('empty href');
    expect(deadHrefReason('java\tscript:alert(1)')).toBe('javascript: link');
    expect(deadHrefReason('#main')).toBeNull();
  });

  test('a button passes with data-action or type="submit" inside a form', () => {
    expect(buttonReason(first('<button type="button" data-action="menu">Menu</button>', 'button'))).toBeNull();
    expect(buttonReason(first('<form><button type="submit">Hantar</button></form>', 'button'))).toBeNull();
    expect(buttonReason(first('<form id="f"></form><button type="submit" form="f">Hantar</button>', 'button'))).toBeNull();
  });

  test('a button fails without a marker, including aria-controls alone', () => {
    expect(buttonReason(first('<button type="button" aria-controls="nav">Menu</button>', 'button'))).toMatch(/no handler marker/);
    expect(buttonReason(first('<button type="submit">Hantar</button>', 'button'))).toMatch(/outside a form/);
    expect(buttonReason(first('<form><button>Hantar</button></form>', 'button'))).toMatch(/no handler marker/);
  });
});

describe('noopener, new-tab-name and generic-name', () => {
  test('external and new-tab links need noopener', () => {
    expect(noopenerReason({ external: true, rel: 'noopener noreferrer' })).toBeNull();
    expect(noopenerReason({ external: false, newTab: false })).toBeNull();
    expect(noopenerReason({ external: true, rel: 'noreferrer' })).toMatch(/external link/);
    expect(noopenerReason({ newTab: true, rel: '' })).toMatch(/new-tab link/);
  });

  test('opensNewTab treats only named and _blank targets as new tabs', () => {
    expect(opensNewTab('_blank')).toBe(true);
    expect(opensNewTab('_self')).toBe(false);
    expect(opensNewTab(null)).toBe(false);
  });

  test('a new-tab name must say so, in English or BM', () => {
    expect(newTabNameReason('Tempah sesi (opens in a new tab)')).toBeNull();
    expect(newTabNameReason('Kalendar, buka di Tab Baharu')).toBeNull();
    expect(newTabNameReason('Kalendar tab baru')).toBeNull();
    expect(newTabNameReason('Tempah sesi')).toMatch(/does not say so/);
  });

  test('generic names fail after trimming and lowercasing', () => {
    expect(genericNameReason('  Click   HERE ')).toMatch(/generic/);
    expect(genericNameReason('Klik sini')).toMatch(/generic/);
    expect(genericNameReason('Baca lagi tentang servis')).toBeNull();
  });

  test('accessible name uses aria-label, visually hidden text and skips aria-hidden', () => {
    expect(accessibleName(first('<a href="x" aria-label="Kalendar (tab baharu)">Kalendar</a>', 'a'))).toBe('Kalendar (tab baharu)');
    expect(accessibleName(first('<a href="x">Kalendar <span class="sr-only">(opens in a new tab)</span><span aria-hidden="true">↗</span></a>', 'a'))).toBe(
      'Kalendar (opens in a new tab)',
    );
    expect(accessibleName(first('<a href="x"><img src="a.webp" alt="Laman utama"></a>', 'a'))).toBe('Laman utama');
  });
});

describe('checkPage', () => {
  const options = { outPath: 'index.html', files: FILES, siteOrigin: ORIGIN, targetsFor };

  test('a clean page has no violations', () => {
    const html = page(
      '<main id="main"><a href="#main">Langkau</a><a href="consulting.html">Sesi semakan</a>' +
        '<a href="https://calendar.app.google/x" target="_blank" rel="noopener">Tempah sesi (tab baharu)</a>' +
        '<img src="img/a.webp" srcset="img/a.webp 1200w, img/b.webp 2400w" alt="">' +
        '<button type="button" data-action="menu">Menu</button></main>',
    );
    expect(checkPage(html, options)).toEqual([]);
  });

  test('reports one violation per problem with its rule', () => {
    const html = page(
      '<a href="#">Menu</a><a href="/consulting.html">Sesi</a><img srcset="img/a.webp 1x, img/tiada.webp 2x" alt="">' +
        '<a href="https://example.com" target="_blank">Read more</a><button>Menu</button>',
    );
    expect(rulesOf(checkPage(html, options)).sort()).toEqual(
      [RULES.DEAD, RULES.FORM, RULES.BROKEN, RULES.NOOPENER, RULES.NEW_TAB, RULES.GENERIC, RULES.DEAD].sort(),
    );
  });

  test('countByRule lists every rule', () => {
    expect(countByRule([{ rule: RULES.DEAD }, { rule: RULES.DEAD }])).toEqual({
      'broken-reference': 0,
      'link-form': 0,
      'dead-control': 2,
      noopener: 0,
      'new-tab-name': 0,
      'generic-name': 0,
    });
  });
});

describe('run', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  function write(path, html) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), html);
  }

  test('checks cross-page fragments in dist/ and reports frozen pages as exempt', () => {
    dir = mkdtempSync(join(tmpdir(), 'links-'));
    write('index.html', page('<section id="servis"></section><a href="frozen.html">Nota</a>'));
    write('consulting.html', page('<a href="index.html#servis">Servis</a><a href="index.html#tiada">Lain</a>'));
    write('frozen.html', page('<a href="#">x</a>'));
    const pages = [
      { outPath: 'index.html', frozen: false },
      { outPath: 'consulting.html', frozen: false },
      { outPath: 'frozen.html', frozen: true },
    ];
    const result = run({ distDir: dir, pages, siteOrigin: ORIGIN, log: () => {} });
    expect(result.violations.map((v) => `${v.page} ${v.rule} ${v.value}`)).toEqual(['consulting.html broken-reference index.html#tiada']);
    expect(result.exempt).toEqual([{ page: 'frozen.html', reason: 'frozen, content unchanged per Requirement 13.3' }]);
  });
});
