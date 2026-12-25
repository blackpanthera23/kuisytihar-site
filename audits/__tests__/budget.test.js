// Unit tests for audits/budget.js and audits/lib/weight.js (Requirement 8.3,
// task 18.6): the budget sums over a fixture dist/.
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { BUDGETS, budgetFindings, RULES, run } from '../budget.js';
import { parseDocument } from '../lib/html.js';
import { listFiles } from '../lib/resolve.js';
import { assetReferences, cssJsWeight, distReader, imageWeight, pageImages, srcsetCandidates } from '../lib/weight.js';

let dist;
beforeEach(() => {
  dist = mkdtempSync(join(tmpdir(), 'budget-'));
});
afterEach(() => rmSync(dist, { recursive: true, force: true }));

function write(path, content) {
  mkdirSync(dirname(join(dist, path)), { recursive: true });
  writeFileSync(join(dist, path), content);
}
const options = (outPath = 'index.html') => ({ outPath, files: listFiles(dist), read: distReader(dist) });
const page = (body, head = '') => parseDocument(`<!doctype html><html><head>${head}</head><body>${body}</body></html>`);
const gzip = (text) => gzipSync(Buffer.from(text)).length;

describe('srcsetCandidates', () => {
  test('reads widths, densities and bare URLs', () => {
    expect(srcsetCandidates('a.webp 720w, b.webp 1200w')).toEqual([{ url: 'a.webp', size: 720 }, { url: 'b.webp', size: 1200 }]);
    expect(srcsetCandidates('a.webp, b.webp 2x')).toEqual([{ url: 'a.webp', size: 1 }, { url: 'b.webp', size: 2 }]);
    expect(srcsetCandidates('a.webp 1x,b.webp 1.5x')).toEqual([{ url: 'a.webp', size: 1 }, { url: 'b.webp', size: 1.5 }]);
    expect(srcsetCandidates(null)).toEqual([]);
  });
});

describe('CSS and JavaScript', () => {
  test('finds static imports, dynamic imports and CSS @import', () => {
    expect(assetReferences('a.js', 'import"./b.js";import{c}from"../c.js";import("./d.js");fetch("https://x.test/e.js")')).toEqual(['./b.js', '../c.js', './d.js']);
    expect(assetReferences('a.css', '@import url("./b.css");@import "c.css" layer(x);')).toEqual(['./b.css', 'c.css']);
  });

  test('sums every file once, follows imports and counts inline code but not JSON-LD', () => {
    write('assets/a.js', 'import"./b.js";import("./lazy.js")');
    write('assets/b.js', 'export const b = 1');
    write('assets/lazy.js', 'import"./b.js"');
    write('assets/a.css', '.a{color:red}');
    const document = page(
      '<script>inline()</script>',
      '<link rel="stylesheet" href="../assets/a.css"><link rel="modulepreload" href="../assets/b.js"><script type="module" src="../assets/a.js"></script>' +
        '<style>.b{}</style><script type="application/ld+json">{"a":1}</script><link rel="icon" href="../favicon.svg">',
    );
    const weight = cssJsWeight(document, options('blog/index.html'));
    expect(weight.items.map((item) => item.path).sort()).toEqual(['<script>[2]', '<style>[0]', 'assets/a.css', 'assets/a.js', 'assets/b.js', 'assets/lazy.js']);
    expect(weight.missing).toEqual([]);
    expect(weight.bytes).toBe(weight.items.reduce((sum, item) => sum + item.bytes, 0));
    expect(weight.items.find((item) => item.path === 'assets/a.css')).toEqual({ path: 'assets/a.css', bytes: 13, gzip: gzip('.a{color:red}') });
  });

  test('a file that is absent or on another origin is reported, not counted as zero', () => {
    const document = page('', '<script src="gone.js"></script><link rel="stylesheet" href="https://cdn.example.com/x.css">');
    expect(cssJsWeight(document, options()).missing.sort()).toEqual(['gone.js', 'https://cdn.example.com/x.css']);
  });
});

describe('images', () => {
  const firstView = (body, head) => pageImages(page(body, head)).map((image) => image.firstView);

  test.each([
    ['an image without loading="lazy"', '<img src="a.webp">', true],
    ['a lazy image further down', '<section><img src="a.webp" loading="lazy"></section>', false],
    ['a marked image', '<img src="a.webp" loading="lazy" data-above-fold>', true],
    ['a high-priority image', '<img src="a.webp" loading="lazy" fetchpriority="high">', true],
    ['a lazy image in the first-view section', '<section data-first-view><img src="a.webp" loading="lazy"></section>', true],
    ['a lazy image in a hidden part of it', '<section data-first-view><div hidden><img src="a.webp" loading="lazy"></div></section>', false],
    ['an eager image in a hidden part of it', '<section data-first-view><div hidden><img src="a.webp"></div></section>', true],
    ['a video poster', '<video poster="a.webp"></video>', true],
    ['a lazy image in the first section of main, unmarked', '<main><section><h2>x</h2><img src="a.webp" loading="lazy"></section></main>', true],
    ['a lazy image in the second section of main', '<main><section></section><section><img src="a.webp" loading="lazy"></section></main>', false],
    ['a lazy image between an article lead and its first h2', '<main><article><header><h1>x</h1></header><p>y</p><img src="a.webp" loading="lazy"><h2>z</h2></article></main>', true],
    ['a lazy image after the first h2 of an article', '<main><article><h1>x</h1><h2>z</h2><img src="a.webp" loading="lazy"><section></section></article></main>', false],
    ['a hidden lazy image at the top of main', '<main><div hidden><img src="a.webp" loading="lazy"></div></main>', false],
  ])('%s', (_, body, expected) => {
    expect(firstView(body)).toEqual([expected]);
  });

  test('a preloaded image counts', () => {
    expect(firstView('', '<link rel="preload" as="image" href="a.webp">')).toEqual([true]);
  });

  test('smallest and largest go by width; the first view takes the heaviest file, once', () => {
    write('s.webp', Buffer.alloc(10));
    write('m.webp', Buffer.alloc(50));
    write('l.webp', Buffer.alloc(30));
    write('p.avif', Buffer.alloc(80));
    const img = '<img src="m.webp" srcset="s.webp 1w, m.webp 2w, l.webp 3w">';
    expect(imageWeight(page(img + img), options())).toMatchObject({ count: 2, smallest: 10, largest: 30, firstView: 50, missing: [] });
    const picture = `<picture><source srcset="p.avif 4w">${img}</picture>`;
    expect(imageWeight(page(picture), options())).toMatchObject({ smallest: 10, largest: 80, firstView: 80 });
    expect(imageWeight(page('<img src="gone.webp">'), options())).toMatchObject({ firstView: 0, missing: ['gone.webp'] });
  });
});

describe('a plain src next to a srcset', () => {
  const urls = (body, head) => pageImages(page(body, head)).map((image) => image.candidates.map(({ url, size }) => `${url} ${size}`));

  test.each([
    ['counts when the srcset has only higher densities', '<img src="big.webp" srcset="small.webp 2x">', ['small.webp 2', 'big.webp 1']],
    ['counts when only a <source> has a srcset', '<picture><source srcset="s.avif 720w"><img src="big.webp"></picture>', ['big.webp 1', 's.avif 720']],
    ['does not count next to a 1x entry', '<img src="big.webp" srcset="a.webp, b.webp 2x">', ['a.webp 1', 'b.webp 2']],
    ['does not count next to widths', '<img src="big.webp" srcset="a.webp 1w, b.webp 2w">', ['a.webp 1', 'b.webp 2']],
  ])('%s', (_, body, expected) => {
    expect(urls(body)).toEqual([expected]);
  });

  test('the href of an image preload follows the same rule', () => {
    expect(urls('', '<link rel="preload" as="image" href="big.webp" imagesrcset="small.webp 2x">')).toEqual([['small.webp 2', 'big.webp 1']]);
    expect(urls('', '<link rel="preload" as="image" href="big.webp" imagesrcset="small.webp 720w">')).toEqual([['small.webp 720']]);
  });

  test('its bytes reach the first view and the smallest size', () => {
    write('big.webp', Buffer.alloc(900));
    write('small.webp', Buffer.alloc(10));
    expect(imageWeight(page('<img src="big.webp" srcset="small.webp 2x">'), options())).toMatchObject({ smallest: 900, largest: 10, firstView: 900 });
  });
});

describe('budgets', () => {
  const weights = (gzipBytes, firstViewBytes) => ({
    cssJs: { gzip: gzipBytes, items: [{ path: 'a.js', gzip: gzipBytes }], missing: [] },
    images: { firstView: firstViewBytes, firstViewItems: [{ path: 'a.webp', bytes: firstViewBytes }], missing: [] },
  });

  test('are the numbers of Requirement 8.3', () => {
    expect(BUDGETS).toEqual({ cssJsGzip: 150_000, firstViewImages: 400_000 });
  });

  test('pass at the limit and fail one byte over', () => {
    expect(budgetFindings(weights(150_000, 400_000))).toEqual([]);
    const out = budgetFindings(weights(150_001, 400_001));
    expect(out.map((v) => [v.rule, v.value])).toEqual([[RULES.CSS_JS, 150_001], [RULES.FIRST_VIEW_IMAGES, 400_001]]);
    expect(out[0].message).toMatch(/a\.js/);
  });

  test('a heavy lazy image at the top fails a page marked only in the header', () => {
    write('big.webp', Buffer.alloc(900_000));
    write('index.html', '<html><body><header><a data-first-view>CTA</a></header><main><h1>x</h1><img src="big.webp" loading="lazy"></main></body></html>');
    const { violations } = run({ distDir: dist, pages: [{ outPath: 'index.html' }], log: () => {} });
    expect(violations.map((v) => [v.rule, v.value])).toEqual([[RULES.FIRST_VIEW_IMAGES, 900_000]]);
  });

  test('run reports heavy, unmeasurable and missing pages and logs the numbers', () => {
    write('index.html', '<html><head><script src="big.js"></script></head><body><img src="big.webp"></body></html>');
    write('big.js', randomBytes(160_000));
    write('big.webp', Buffer.alloc(400_001));
    write('blog/index.html', '<html><head></head><body><img src="gone.webp"></body></html>');
    const lines = [];
    const pages = ['index.html', 'blog/index.html', 'about.html'].map((outPath) => ({ outPath }));
    const { violations, exempt } = run({ distDir: dist, pages, log: (line) => lines.push(line) });
    expect(violations.map((v) => `${v.page} ${v.rule}`)).toEqual([
      'index.html css-js', 'index.html first-view-images', 'blog/index.html unmeasured', 'about.html missing-page',
    ]);
    expect(exempt).toEqual([]);
    expect(lines[0]).toMatch(/^ {2}index\.html: CSS\+JS 160\.\d KB gzip, first-viewport images 400\.0 KB$/);
  });
});
