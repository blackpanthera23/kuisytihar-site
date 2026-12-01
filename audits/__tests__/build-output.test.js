// Unit tests for audits/build-output.js (task 9.5; Requirements 12.5, 13.4,
// 13.5, 13.7, 14.1, 15.7; Property 25). Fixtures are temporary folders.
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { pages } from '../../site.manifest.js';
import {
  assetUrlFindings,
  baseValues,
  CNAME_FALLBACK,
  cnameFindings,
  configBaseFindings,
  emittedSetFindings,
  requiredFileFindings,
  RULES,
  run,
} from '../build-output.js';

const REPO = resolve(import.meta.dirname, '..', '..');
const VITE_CONFIG = readFileSync(join(REPO, 'vite.config.js'), 'utf8');
const OUT_PATHS = pages.map((page) => page.outPath);
const SMALL_PAGES = ['index.html', 'privacy.html', '404.html', 'book/index.html'].map((outPath) => ({ outPath }));
const PAGE_HTML = '<!doctype html><html><head><link rel="stylesheet" href="./assets/main.css"></head><body></body></html>';

const temps = [];
function tempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'build-output-'));
  temps.push(dir);
  return dir;
}
function write(root, rel, content) {
  const path = join(root, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}
afterEach(() => {
  while (temps.length > 0) rmSync(temps.pop(), { recursive: true, force: true });
});

describe('emitted HTML set (Property 25)', () => {
  test('passes when the .html files equal the manifest outPaths', () => {
    const files = new Set([...OUT_PATHS, 'assets/main.js', 'CNAME', 'robots.txt']);
    expect(emittedSetFindings(files, pages)).toEqual({ extra: [], missing: [] });
  });

  test('reports extra and missing files separately, nested paths included', () => {
    const files = new Set([...OUT_PATHS.filter((p) => p !== 'book/index.html'), 'old/index.html', 'variants/a.html']);
    const { extra, missing } = emittedSetFindings(files, pages);
    expect(extra.map((f) => f.page)).toEqual(['old/index.html', 'variants/a.html']);
    expect(missing.map((f) => f.page)).toEqual(['book/index.html']);
  });
});

describe('required files', () => {
  test('passes when privacy.html and 404.html exist', () => {
    expect(requiredFileFindings(new Set(['privacy.html', '404.html', 'index.html']))).toEqual([]);
  });

  test('fails for each missing required file', () => {
    expect(requiredFileFindings(new Set(['index.html'])).map((f) => f.page)).toEqual(['privacy.html', '404.html']);
  });
});

describe('config base', () => {
  test("passes on the real vite.config.js and on base: \"./\"", () => {
    expect(configBaseFindings(VITE_CONFIG)).toEqual([]);
    expect(configBaseFindings('export default { base: "./" };')).toEqual([]);
  });

  test('fails on a different base, a missing base and a missing file', () => {
    expect(configBaseFindings("export default { base: '/' };")[0].value).toBe("'/'");
    expect(configBaseFindings('export default { build: {} };')).toHaveLength(1);
    expect(configBaseFindings(null)[0].message).toMatch(/not found/);
  });

  test("ignores comments and longer names, so a commented base: './' does not pass", () => {
    const text = "// base: './',\n/* base: './' */\nexport default { database: 'x', base: process.env.BASE };";
    expect(baseValues(text)).toEqual(['process.env.BASE']);
    expect(configBaseFindings(text)).toHaveLength(1);
  });
});

describe('asset URLs', () => {
  test('passes on relative asset URLs', () => {
    expect(assetUrlFindings('<script src="./assets/a.js"></script><link href="assets/b.css">', 'x.html')).toEqual([]);
  });

  test('fails on each root-absolute /assets/ URL', () => {
    const html = `<script src="/assets/a.js"></script><link href='/assets/b.css'><img data-src=/assets/c.webp>`;
    expect(assetUrlFindings(html, 'x.html').map((f) => f.value)).toEqual(['/assets/a.js', '/assets/b.css', '/assets/c.webp']);
  });
});

describe('CNAME', () => {
  test('passes when public/CNAME and dist/CNAME equal the reference bytes', () => {
    const bytes = Buffer.from('kuisytihar.com\n');
    expect(cnameFindings({ expected: bytes, worktree: bytes, dist: Buffer.from(bytes) })).toEqual({ source: [], dist: [] });
  });

  test('fails on a byte difference and on a missing file', () => {
    const result = cnameFindings({ expected: 'kuisytihar.com\n', worktree: 'kuisytihar.com', dist: null });
    expect(result.source).toHaveLength(1);
    expect(result.source[0].element).toBe('bytes');
    expect(result.dist[0].message).toMatch(/not found/);
  });
});

describe('run', () => {
  test('passes on a complete build of the real manifest in this repository', () => {
    const dist = tempDir();
    for (const outPath of OUT_PATHS) write(dist, outPath, PAGE_HTML);
    write(dist, 'CNAME', readFileSync(join(REPO, 'public', 'CNAME')));
    const lines = [];
    const result = run({ distDir: dist, pages, log: (line) => lines.push(line) });
    expect(result.violations).toEqual([]);
    expect(result.exempt).toEqual([]);
    expect(lines.at(-1)).toMatch(/build-output per rule: html-extra 0/);
  });

  test('outside a git repository it reports the fallback and counts every rule', () => {
    const root = tempDir();
    write(root, 'vite.config.js', "export default { base: '/' };");
    write(root, 'public/CNAME', 'example.com\n');
    const dist = join(root, 'dist');
    write(dist, 'index.html', '<script src="/assets/a.js"></script>');
    write(dist, 'book/index.html', PAGE_HTML);
    write(dist, 'stray.html', PAGE_HTML);
    const lines = [];
    const { violations, notes } = run({ repoRoot: root, distDir: dist, pages: SMALL_PAGES, log: (line) => lines.push(line) });
    const byRule = (rule) => violations.filter((v) => v.rule === rule).map((v) => v.page);
    expect(byRule(RULES.HTML_EXTRA)).toEqual(['stray.html']);
    expect(byRule(RULES.HTML_MISSING)).toEqual(['404.html', 'privacy.html']);
    expect(byRule(RULES.REQUIRED_FILE)).toEqual(['privacy.html', '404.html']);
    expect(byRule(RULES.CONFIG_BASE)).toEqual(['vite.config.js']);
    expect(byRule(RULES.ASSET_URL)).toEqual(['index.html']);
    expect(byRule(RULES.CNAME_SOURCE)).toEqual(['public/CNAME']);
    expect(byRule(RULES.CNAME_DIST)).toEqual(['CNAME']);
    expect(notes[0]).toMatch(/CNAME fallback used/);
    expect(lines.some((line) => line.includes('WARN') && line.includes('fallback'))).toBe(true);
  });

  test('a matching CNAME on the fallback still passes with a note, never silently', () => {
    const root = tempDir();
    write(root, 'vite.config.js', VITE_CONFIG);
    write(root, 'public/CNAME', CNAME_FALLBACK);
    const dist = join(root, 'dist');
    for (const { outPath } of SMALL_PAGES) write(dist, outPath, PAGE_HTML);
    write(dist, 'CNAME', CNAME_FALLBACK);
    const { violations, notes } = run({ repoRoot: root, distDir: dist, pages: SMALL_PAGES, log: () => {} });
    expect(violations).toEqual([]);
    expect(notes).toHaveLength(1);
  });
});
