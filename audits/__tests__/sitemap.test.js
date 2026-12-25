// Unit tests for audits/sitemap.js and the generator in scripts/generate.mjs
// (Requirements 9.5, 9.6, 9.7). The property test is task 5.3.

import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { pages, SITE_ORIGIN } from '../../site.manifest.js';
import { AI_SEARCH_AGENTS, main as generate, renderLlmsTxt, renderRobots, renderSitemap } from '../../scripts/generate.mjs';
import {
  checkRobots,
  compareNoindex,
  compareSitemap,
  findNoindexPages,
  hasNoindexMeta,
  isPathAllowed,
  parseRobots,
  parseSitemap,
  run,
} from '../sitemap.js';

const ORIGIN = SITE_ORIGIN;
const NOINDEX = ['404.html', 'bnm/index.html', 'book/index.html', 'klinik/index.html', 'klinik/privasi/index.html', 'oauth-callback.html', 'start-here.html'];

function sitemapXml(entries) {
  const urls = entries
    .map(({ loc, lastmod }) => `<url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`)
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

const expectedEntries = pages
  .filter((page) => page.inSitemap && page.indexable)
  .map((page) => ({ loc: ORIGIN + page.url, lastmod: page.lastmod }));

function htmlPage(robots) {
  const meta = robots ? `<meta name="robots" content="${robots}">` : '';
  return `<!doctype html><html><head>${meta}<title>t</title></head><body></body></html>`;
}

function htmlByOutPath() {
  return Object.fromEntries(
    pages.map((page) => [page.outPath, htmlPage(page.indexable ? 'index, follow' : 'noindex')]),
  );
}

const messages = (violations) => violations.map((v) => v.message).join('\n');

describe('parseSitemap', () => {
  test('reads loc and lastmod in document order', () => {
    const parsed = parseSitemap(renderSitemap(pages));
    expect(parsed.namespace).toBe('http://www.sitemaps.org/schemas/sitemap/0.9');
    expect(parsed.entries).toEqual(expectedEntries);
  });

  test('returns null when the root is not <urlset>', () => {
    expect(parseSitemap('<sitemapindex></sitemapindex>')).toBeNull();
    expect(parseSitemap('not xml')).toBeNull();
  });
});

describe('compareSitemap', () => {
  test('the generated sitemap matches the manifest', () => {
    expect(compareSitemap(parseSitemap(renderSitemap(pages)), pages)).toEqual([]);
  });

  test('the sitemap URLs use /consulting, the manifest url', () => {
    expect(expectedEntries.map((e) => e.loc)).toContain(`${ORIGIN}/consulting`);
    expect(expectedEntries.map((e) => e.loc)).not.toContain(`${ORIGIN}/consulting.html`);
  });

  test('reports a missing page, a noindex page and an unknown URL', () => {
    const entries = [
      ...expectedEntries.filter((e) => e.loc !== `${ORIGIN}/privacy.html`),
      { loc: `${ORIGIN}/404.html`, lastmod: '2026-10-18' },
      { loc: `${ORIGIN}/book/`, lastmod: '2026-10-18' },
      { loc: `${ORIGIN}/consulting.html`, lastmod: '2026-10-18' },
    ];
    const violations = compareSitemap(parseSitemap(sitemapXml(entries)), pages);
    expect(violations).toHaveLength(4);
    expect(messages(violations)).toMatch(/privacy\.html is missing from the sitemap/);
    expect(messages(violations)).toMatch(/404\.html is a noindex page/);
    expect(messages(violations)).toMatch(/book\/index\.html is a noindex page/);
    expect(violations.find((v) => v.value === `${ORIGIN}/consulting.html`).message).toMatch(/not SITE_ORIGIN plus the url/);
  });

  test('reports a wrong lastmod, a missing lastmod and a duplicate', () => {
    const [home, portfolio, ...rest] = expectedEntries;
    const entries = [{ ...home, lastmod: '2026-01-01' }, { loc: portfolio.loc }, ...rest, rest[0]];
    const violations = compareSitemap(parseSitemap(sitemapXml(entries)), pages);
    expect(violations.map((v) => v.element)).toEqual(['<lastmod>', '<lastmod>', '<loc>']);
    expect(messages(violations)).toMatch(new RegExp(`lastmod 2026-01-01, the manifest says ${home.lastmod}`));
    expect(messages(violations)).toMatch(/no <lastmod>/);
    expect(messages(violations)).toMatch(/listed more than once/);
  });

  test('reports a missing <urlset>, a wrong namespace and a Core_Page kept out of the sitemap', () => {
    expect(compareSitemap(null, pages)[0].element).toBe('<urlset>');

    const wrongNs = parseSitemap(renderSitemap(pages).replace('sitemap/0.9', 'sitemap/0.8'));
    expect(compareSitemap(wrongNs, pages).map((v) => v.element)).toEqual(['<urlset xmlns>']);

    const hidden = pages.map((page) => (page.id === 'about' ? { ...page, inSitemap: false } : page));
    const violations = compareSitemap(parseSitemap(renderSitemap(hidden)), hidden);
    expect(violations).toEqual([
      expect.objectContaining({ page: 'about.html', element: 'inSitemap' }),
    ]);
  });
});

describe('parseRobots and isPathAllowed', () => {
  test('groups consecutive User-agent lines and collects Sitemap lines', () => {
    const robots = parseRobots('User-agent: A\nUser-agent: B\nDisallow: /x # note\n\nUser-agent: *\nAllow: /\nSitemap: https://e/s.xml\n');
    expect(robots.groups).toEqual([
      { agents: ['a', 'b'], rules: [{ type: 'disallow', path: '/x' }] },
      { agents: ['*'], rules: [{ type: 'allow', path: '/' }] },
    ]);
    expect(robots.sitemaps).toEqual(['https://e/s.xml']);
  });

  test('the longest rule wins, Allow wins a tie, and wildcards match', () => {
    const rules = [
      { type: 'allow', path: '/' },
      { type: 'disallow', path: '/book/' },
      { type: 'disallow', path: '/*.pdf$' },
    ];
    expect(isPathAllowed(rules, '/consulting')).toBe(true);
    expect(isPathAllowed(rules, '/book/')).toBe(false);
    expect(isPathAllowed(rules, '/a/file.pdf')).toBe(false);
    expect(isPathAllowed(rules, '/a/file.pdf?x')).toBe(true);
    expect(isPathAllowed([{ type: 'disallow', path: '/x' }, { type: 'allow', path: '/x' }], '/x')).toBe(true);
    expect(isPathAllowed([{ type: 'disallow', path: '' }], '/')).toBe(true);
  });
});

describe('checkRobots', () => {
  test('the generated robots.txt passes', () => {
    expect(checkRobots(renderRobots(pages), pages)).toEqual([]);
  });

  test('reports a missing Disallow: /book/ and a missing Sitemap line', () => {
    const violations = checkRobots('User-agent: *\nAllow: /\n', pages);
    expect(violations.map((v) => v.element)).toEqual(['Disallow', 'Sitemap']);
  });

  test('reports an Allow that reopens /book/ and a missing User-agent: * group', () => {
    expect(checkRobots(`User-agent: *\nDisallow: /book/\nAllow: /book/\nSitemap: ${ORIGIN}/sitemap.xml\n`, pages))
      .toEqual([expect.objectContaining({ element: 'Disallow', value: '/book/' })]);
    expect(checkRobots(`User-agent: Googlebot\nDisallow: /book/\nSitemap: ${ORIGIN}/sitemap.xml\n`, pages).map((v) => v.element))
      .toEqual(['User-agent', 'Disallow']);
  });

  test('reports every indexable page a group blocks', () => {
    const text = `User-agent: *\nDisallow: /book/\n\nUser-agent: Googlebot\nDisallow: /consulting\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;
    expect(checkRobots(text, pages)).toEqual([
      expect.objectContaining({ value: 'User-agent: googlebot /consulting', page: 'robots.txt' }),
    ]);
    const blocked = checkRobots(`User-agent: *\nDisallow: /\nSitemap: ${ORIGIN}/sitemap.xml\n`, pages);
    expect(blocked).toHaveLength(pages.filter((page) => page.indexable).length);
  });

  test('names the AI search crawlers in one allowed group', () => {
    const robots = parseRobots(renderRobots(pages));
    const ai = robots.groups.find((group) => AI_SEARCH_AGENTS.every((agent) => group.agents.includes(agent.toLowerCase())));
    expect(ai).toBeDefined();
    expect(ai.agents).toHaveLength(AI_SEARCH_AGENTS.length);
    expect(ai.rules).toEqual([{ type: 'allow', path: '/' }, { type: 'disallow', path: '/book/' }]);
  });
});

describe('renderLlmsTxt', () => {
  test('lists every indexable page and the booking route, and no noindex page', () => {
    const text = renderLlmsTxt(pages);
    expect(text.startsWith('# Kuisytihar Digital Hub (KDH)\n')).toBe(true);
    for (const page of pages.filter((p) => p.indexable === true)) {
      expect(text).toContain(`${SITE_ORIGIN}${page.url}`);
    }
    for (const page of pages.filter((p) => p.indexable === false)) {
      expect(text).not.toContain(`${SITE_ORIGIN}${page.url}`);
    }
    expect(text).toContain('https://calendar.app.google/xdUFWLS56EgWv47c6');
    expect(text).toContain('akmal@kuisytihar.com');
    expect(text.endsWith('\n')).toBe(true);
  });
});

describe('noindex pages', () => {
  test('hasNoindexMeta reads the robots meta content', () => {
    expect(hasNoindexMeta(htmlPage('noindex, follow'))).toBe(true);
    expect(hasNoindexMeta('<meta name="ROBOTS" content="NONE">')).toBe(true);
    expect(hasNoindexMeta(htmlPage('index, follow'))).toBe(false);
    expect(hasNoindexMeta(htmlPage(null))).toBe(false);
    expect(hasNoindexMeta('<meta name="googlebot" content="noindex">')).toBe(false);
  });

  test('the manifest noindex set matches pages that carry noindex', () => {
    const found = findNoindexPages(htmlByOutPath());
    expect(found).toEqual(NOINDEX);
    expect(compareNoindex(found, pages)).toEqual([]);
  });

  test('reports a noindex page without the tag and an indexable page with it', () => {
    const html = { ...htmlByOutPath(), 'book/index.html': htmlPage('follow'), 'index.html': htmlPage('noindex') };
    const violations = compareNoindex(findNoindexPages(html), pages);
    expect(violations).toEqual([
      expect.objectContaining({ page: 'book/index.html', value: '' }),
      expect.objectContaining({ page: 'index.html', value: 'noindex' }),
    ]);
  });

  test('reports a noindex page that is not in the manifest', () => {
    const violations = compareNoindex([...NOINDEX, 'extra.html'], pages);
    expect(violations).toEqual([expect.objectContaining({ page: 'extra.html' })]);
    expect(violations[0].message).toMatch(/not in site\.manifest\.js/);
  });
});

describe('run and the generator on a temporary directory', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  function writeSite(target) {
    writeFileSync(join(target, 'sitemap.xml'), renderSitemap(pages));
    writeFileSync(join(target, 'robots.txt'), renderRobots(pages));
    for (const [outPath, html] of Object.entries(htmlByOutPath())) {
      mkdirSync(dirname(join(target, outPath)), { recursive: true });
      writeFileSync(join(target, outPath), html);
    }
  }

  test('run passes on a consistent build and reports a missing file', () => {
    dir = mkdtempSync(join(tmpdir(), 'kdh-sitemap-'));
    writeSite(dir);
    expect(run({ distDir: dir })).toEqual({ violations: [], exempt: [] });

    rmSync(join(dir, 'robots.txt'));
    const { violations } = run({ distDir: dir });
    expect(violations).toEqual([expect.objectContaining({ page: 'robots.txt', element: 'file' })]);
  });

  test('generate --check passes when fresh, fails when stale and never writes', () => {
    dir = mkdtempSync(join(tmpdir(), 'kdh-generate-'));
    expect(generate(['--out-dir', dir])).toBe(0);
    expect(readFileSync(join(dir, 'robots.txt'), 'utf8')).toBe(renderRobots(pages));
    expect(generate(['--check', '--out-dir', dir])).toBe(0);

    const staleSitemap = renderSitemap(pages).replace(/<lastmod>[^<]+<\/lastmod>/, '<lastmod>2000-01-01</lastmod>');
    expect(staleSitemap).not.toBe(renderSitemap(pages));
    writeFileSync(join(dir, 'sitemap.xml'), staleSitemap);
    expect(generate(['--check', '--out-dir', dir])).toBe(1);
    expect(readFileSync(join(dir, 'sitemap.xml'), 'utf8')).toBe(staleSitemap);
  });
});
