// Generates public/sitemap.xml and public/robots.txt from site.manifest.js
// (Requirements 9.5, 9.6; design.md "Sitemap and robots consistency").
//
//   npm run generate                  write the files that changed
//   npm run generate -- --check       exit 1 if a file is stale or missing; never writes
//   npm run generate -- --out-dir <dir>
//                                     use <dir> instead of public/ (temp copies, tests)
//
// The output is byte-stable: entries follow the manifest order, lines end in
// LF and each file ends with one newline, so --check is deterministic.
// Exit codes: 0 up to date or written, 1 stale (--check), 2 bad arguments or
// an invalid manifest.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pages as manifestPages, SITE_ORIGIN, validateManifest } from '../site.manifest.js';

const ROOT = resolve(import.meta.dirname, '..');
const SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const USAGE = 'usage: node scripts/generate.mjs [--check] [--out-dir <dir>]';

const XML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (char) => XML_ESCAPES[char]);
}

// Lists every page that is indexable and in the sitemap, in manifest order,
// with the manifest's lastmod. Never invents a date: a listed page without
// lastmod throws.
export function renderSitemap(pages, origin = SITE_ORIGIN) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<urlset xmlns="${SITEMAP_NS}">`,
  ];
  for (const page of pages) {
    if (page.inSitemap !== true || page.indexable !== true) continue;
    if (typeof page.lastmod !== 'string' || page.lastmod === '') {
      throw new Error(`${page.id}: inSitemap is true but lastmod is empty`);
    }
    lines.push(
      '  <url>',
      `    <loc>${escapeXml(origin + page.url)}</loc>`,
      `    <lastmod>${escapeXml(page.lastmod)}</lastmod>`,
      '  </url>',
    );
  }
  lines.push('</urlset>');
  return `${lines.join('\n')}\n`;
}

// Allows crawling, disallows the /book/ short link (the manifest's "book"
// page, Requirements 9.6 and 13.1) and names the sitemap.
export function renderRobots(pages, origin = SITE_ORIGIN) {
  const book = pages.find((page) => page.id === 'book');
  if (!book || typeof book.url !== 'string' || book.url === '') {
    throw new Error('site.manifest.js has no "book" page with a url; robots.txt needs it for Disallow');
  }
  const lines = [
    'User-agent: *',
    'Allow: /',
    '',
    `# ${book.url} is a short link that redirects to Google Calendar.`,
    `Disallow: ${book.url}`,
    '',
    `Sitemap: ${origin}/sitemap.xml`,
  ];
  return `${lines.join('\n')}\n`;
}

export function renderAll(pages, origin = SITE_ORIGIN) {
  return [
    { name: 'sitemap.xml', content: renderSitemap(pages, origin) },
    { name: 'robots.txt', content: renderRobots(pages, origin) },
  ];
}

function parseArgs(argv) {
  const options = { check: false, outDir: join(ROOT, 'public') };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') {
      options.check = true;
    } else if (arg === '--out-dir') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) throw new Error('--out-dir needs a directory');
      options.outDir = resolve(value);
      i += 1;
    } else if (arg.startsWith('--out-dir=')) {
      const value = arg.slice('--out-dir='.length);
      if (!value) throw new Error('--out-dir needs a directory');
      options.outDir = resolve(value);
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  return options;
}

// 1-based number of the first line that differs, for the --check report.
function firstDifferentLine(current, expected) {
  const a = current.split('\n');
  const b = expected.split('\n');
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    if (a[i] !== b[i]) return i + 1;
  }
  return 1;
}

function display(path) {
  const rel = relative(process.cwd(), path);
  return rel && !rel.startsWith('..') ? rel : path;
}

// Returns the exit code instead of exiting, so tests can call it.
export function main(argv = process.argv.slice(2), { pages = manifestPages, origin = SITE_ORIGIN } = {}) {
  let options;
  let files;
  try {
    options = parseArgs(argv);
    validateManifest(pages);
    files = renderAll(pages, origin);
  } catch (error) {
    console.error(`generate: ${error.message}`);
    if (!options) console.error(USAGE);
    return 2;
  }

  let stale = 0;
  for (const file of files) {
    const path = join(options.outDir, file.name);
    const expected = Buffer.from(file.content, 'utf8');
    const current = existsSync(path) ? readFileSync(path) : null;
    if (current !== null && current.equals(expected)) {
      console.log(`up to date  ${display(path)}`);
      continue;
    }
    if (options.check) {
      stale += 1;
      const where = current === null
        ? 'missing'
        : `differs from line ${firstDifferentLine(current.toString('utf8'), file.content)}`;
      console.error(`stale       ${display(path)} (${where})`);
      continue;
    }
    writeFileSync(path, expected);
    console.log(`wrote       ${display(path)}`);
  }

  if (stale > 0) {
    console.error(`generate --check: ${stale} file(s) out of date with site.manifest.js. Run npm run generate and commit the result.`);
    return 1;
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main();
}
