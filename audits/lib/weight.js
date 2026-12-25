// Page weight, measured from the built files in dist/ (loop week 0).
// audits/budget.js judges these numbers and scripts/loop-snapshot.mjs records
// them, so the gate and the weekly record always measure the same way.
//
// No browser is involved. The functions read markup facts from a parsed page
// and byte counts through read(path), which returns a Buffer or null.
//
// CSS and JavaScript of a page:
//   - link[rel=stylesheet], link[rel=modulepreload], preload links for a style
//     or script, script[src], and inline <style> and <script>. JSON-LD and
//     other data blocks are not JavaScript and do not count.
//   - Every relative .js or .css file those files name, followed all the way
//     down. That includes a dynamic import(), which only some visits load, so
//     the total is the most the page can load, never less.
//   - Each file counts once per page. gzip is zlib at its default level.
//     Fonts and CSS background images are not CSS or JavaScript and are not
//     counted anywhere here.
//
// First-viewport images. Without a browser the fold is not known, so the
// markup decides. An image counts when any of these holds:
//   1. it does not say loading="lazy", so the browser fetches it at once
//      wherever it sits;
//   2. it carries data-above-fold or fetchpriority="high";
//   3. it sits inside a data-first-view element and neither it nor a parent
//      has the hidden attribute. A lazy image in a hidden element is not
//      fetched until a script shows it, such as the later puzzle pictures in
//      the home hero;
//   4. it sits at the top of <main> and is not hidden in the same way. The top
//      runs to the end of the first <section>, or to the first <h2> when that
//      comes before any section, as in a blog article. No marker is needed, so
//      a page that forgets data-first-view is still measured.
// A link[rel=preload][as=image], a video poster and an SVG <image> are fetched
// at once too, so they always count.
// The heaviest candidate counts, so the result covers 390 and 1280 CSS pixels
// at any screen density: the real download is the same or smaller.
//
// Two limits. A lazy image below that top part counts as 0 even if a tall
// screen shows it at once; mark it data-above-fold. A CSS background image, in
// a stylesheet or a style attribute, is never seen here.

import { gzipSync } from 'node:zlib';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { SITE_ORIGIN } from '../../site.manifest.js';
import { resolveUrl } from './resolve.js';

const JS_TYPES = new Set(['', 'module', 'text/javascript', 'application/javascript']);
const JS_REFERENCE = /["'`](\.{1,2}\/[^"'`\s]+\.(?:m?js|css))["'`]/g;
const CSS_IMPORT = /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/gi;

// A cached read(path) over distDir.
export function distReader(distDir) {
  const cache = new Map();
  return (path) => {
    if (!cache.has(path)) {
      const full = join(distDir, path);
      cache.set(path, existsSync(full) ? readFileSync(full) : null);
    }
    return cache.get(path);
  };
}

const attr = (node, name) => (node.getAttribute(name) ?? '').trim();
const lower = (node, name) => attr(node, name).toLowerCase();

// The relative files one built .js or .css file names.
export function assetReferences(path, text) {
  const pattern = path.endsWith('.css') ? CSS_IMPORT : JS_REFERENCE;
  return [...String(text).matchAll(pattern)].map((match) => match[1]);
}

// Total CSS and JavaScript of one page:
// { bytes, gzip, items: [{ path, bytes, gzip }], missing: [reference] }.
// missing lists references that could not be measured: no such file in dist/,
// or a file on another origin.
export function cssJsWeight(document, { outPath, files, read, siteOrigin = SITE_ORIGIN }) {
  const items = [];
  const missing = [];
  const seen = new Set();
  const measure = (path, buffer) => items.push({ path, bytes: buffer.length, gzip: gzipSync(buffer).length });

  const visit = (ref, fromOutPath) => {
    const { kind, target } = resolveUrl(ref, { fromOutPath, files, siteOrigin });
    if (kind === 'scheme' || kind === 'empty') return; // data: and the like: already inside the file
    const buffer = kind === 'internal' && target ? read(target) : null;
    if (!buffer) {
      missing.push(ref);
      return;
    }
    if (seen.has(target)) return;
    seen.add(target);
    measure(target, buffer);
    for (const next of assetReferences(target, buffer.toString('utf8'))) visit(next, target);
  };

  for (const link of document.querySelectorAll('link[href]')) {
    const rel = lower(link, 'rel').split(/\s+/);
    const preload = rel.includes('preload') && ['style', 'script'].includes(lower(link, 'as'));
    if (rel.includes('stylesheet') || rel.includes('modulepreload') || preload) visit(attr(link, 'href'), outPath);
  }
  [...document.querySelectorAll('script')].forEach((script, i) => {
    if (!JS_TYPES.has(lower(script, 'type'))) return;
    if (script.hasAttribute('src')) visit(attr(script, 'src'), outPath);
    else measure(`<script>[${i}]`, Buffer.from(script.textContent ?? ''));
  });
  [...document.querySelectorAll('style')].forEach((style, i) => measure(`<style>[${i}]`, Buffer.from(style.textContent ?? '')));

  const sum = (key) => items.reduce((total, item) => total + item[key], 0);
  return { bytes: sum('bytes'), gzip: sum('gzip'), items, missing };
}

function parseSrcset(value) {
  const out = [];
  for (const match of String(value ?? '').matchAll(/([^\s,]\S*[^\s,]|[^\s,])(?:\s+([\d.]+)([wx]))?\s*(?:,|$)/g)) {
    out.push({ url: match[1], size: match[2] === undefined ? 1 : Number(match[2]), unit: match[3] ?? 'x' });
  }
  return out;
}

// The candidates of a srcset: [{ url, size }]. size is the width or density
// number, 1 when there is none.
export function srcsetCandidates(value) {
  return parseSrcset(value).map(({ url, size }) => ({ url, size }));
}

// The candidates of one element: its srcset, plus its plain URL as a 1x
// candidate when the srcset has no width and no 1x entry. That is the HTML
// standard's rule for img src and for the href of an image preload.
function ownCandidates(node, urlName, srcsetName) {
  const parsed = parseSrcset(node.getAttribute(srcsetName));
  const url = attr(node, urlName);
  if (url !== '' && !parsed.some(({ size, unit }) => unit === 'w' || size === 1)) parsed.push({ url, size: 1 });
  return parsed.map((item) => ({ url: item.url, size: item.size }));
}

// The images at the top of <main>: rule 4 in the header comment.
function topImages(document) {
  const out = new Set();
  for (const node of document.querySelector('main')?.querySelectorAll('section, h2, img') ?? []) {
    if (node.localName === 'img') {
      out.add(node);
      continue;
    }
    if (node.localName === 'section') for (const img of node.querySelectorAll('img')) out.add(img);
    break;
  }
  return out;
}

// Every image a page can load: [{ element, firstView, candidates }].
export function pageImages(document) {
  const out = [];
  const top = topImages(document);
  for (const img of document.querySelectorAll('img')) {
    const sources = img.parentNode?.localName === 'picture' ? [...img.parentNode.querySelectorAll('source')] : [];
    const candidates = [...ownCandidates(img, 'src', 'srcset'), ...sources.flatMap((node) => srcsetCandidates(node.getAttribute('srcset')))];
    if (candidates.length === 0) continue;
    const eager = lower(img, 'loading') !== 'lazy';
    const marked = img.hasAttribute('data-above-fold') || lower(img, 'fetchpriority') === 'high';
    const inFirstView = (top.has(img) || Boolean(img.closest('[data-first-view]'))) && !img.closest('[hidden]');
    out.push({ element: `<img src="${attr(img, 'src')}">`, firstView: eager || marked || inFirstView, candidates });
  }
  const single = (node, name) => {
    const url = attr(node, name);
    if (url !== '') out.push({ element: `<${node.localName} ${name}="${url}">`, firstView: true, candidates: [{ url, size: 1 }] });
  };
  for (const link of document.querySelectorAll('link[rel~="preload"][as="image"]')) {
    const candidates = ownCandidates(link, 'href', 'imagesrcset');
    if (candidates.length > 0) out.push({ element: '<link rel=preload as=image>', firstView: true, candidates });
  }
  for (const video of document.querySelectorAll('video[poster]')) single(video, 'poster');
  for (const image of document.querySelectorAll('image[href]')) single(image, 'href');
  return out;
}

// Image bytes of one page:
//   smallest, largest  every image at its smallest and largest candidate, by
//                      width or density (a plain src is 1, so it ranks below
//                      the widths of a <source> in the same <picture>)
//   firstView          the first-viewport images at their heaviest candidate
//   count, firstViewItems: [{ path, bytes }], missing: [reference]
// A file used twice counts once in each total.
export function imageWeight(document, { outPath, files, read, siteOrigin = SITE_ORIGIN }) {
  const missing = new Set();
  const smallest = new Map();
  const largest = new Map();
  const firstView = new Map();
  const images = pageImages(document);
  for (const image of images) {
    const measured = [];
    for (const { url, size } of image.candidates) {
      const { kind, target } = resolveUrl(url, { fromOutPath: outPath, files, siteOrigin });
      if (kind === 'scheme') continue; // data: is counted in the HTML
      const buffer = kind === 'internal' && target ? read(target) : null;
      if (buffer) measured.push({ path: target, size, bytes: buffer.length });
      else missing.add(url);
    }
    if (measured.length === 0) continue;
    const pick = (better) => measured.reduce((a, b) => (better(b, a) ? b : a));
    const small = pick((a, b) => a.size < b.size);
    const large = pick((a, b) => a.size > b.size);
    smallest.set(small.path, small.bytes);
    largest.set(large.path, large.bytes);
    if (image.firstView) {
      const heavy = pick((a, b) => a.bytes > b.bytes);
      firstView.set(heavy.path, heavy.bytes);
    }
  }
  const sum = (map) => [...map.values()].reduce((total, bytes) => total + bytes, 0);
  return {
    count: images.length,
    smallest: sum(smallest),
    largest: sum(largest),
    firstView: sum(firstView),
    firstViewItems: [...firstView].map(([path, bytes]) => ({ path, bytes })),
    missing: [...missing],
  };
}
