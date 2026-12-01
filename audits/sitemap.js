// Sitemap, robots and noindex audit (Requirements 9.5, 9.6, 9.7; design.md
// "Sitemap and robots consistency (audits/sitemap)" and Property 10).
//
// The exported check functions are pure: they take strings and manifest
// records and return violations, with no file I/O. Only run() reads files.
//
// Violation: { page, element, value, message }
//   page     the file the problem is in: "sitemap.xml", "robots.txt" or a
//            built path such as "book/index.html"
//   element  what was checked, for example "<loc>", "Disallow" or
//            '<meta name="robots">'
//   value    the offending value, or "" when something is missing
//   message  one sentence for the report

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DOMParser, parseHTML } from 'linkedom';
import { isCorePage, pages as manifestPages, SITE_ORIGIN } from '../site.manifest.js';

export const SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';

// Requirement 9.6 names this path, so the audit checks it as a literal rather
// than reading it from the manifest the generator uses.
export const REQUIRED_DISALLOW = '/book/';

const ROBOTS_META = '<meta name="robots">';

function violation(page, element, value, message) {
  return { page, element, value, message };
}

export function sitemapUrl(origin = SITE_ORIGIN) {
  return `${origin}/sitemap.xml`;
}

// ---------------------------------------------------------------------------
// Sitemap

function childElements(element, name) {
  return [...element.children].filter((child) => child.localName === name);
}

function childText(element, name) {
  const [child] = childElements(element, name);
  const text = child?.textContent.trim();
  return text ? text : null;
}

// Parses a sitemap into { namespace, entries: [{ loc, lastmod }] }, in
// document order. Returns null when the root element is not <urlset>.
// loc and lastmod are trimmed strings, or null when absent or empty.
export function parseSitemap(xml) {
  const document = new DOMParser().parseFromString(String(xml), 'text/xml');
  const root = document.documentElement;
  if (!root || root.localName !== 'urlset') return null;
  return {
    namespace: root.getAttribute('xmlns'),
    entries: childElements(root, 'url').map((url) => ({
      loc: childText(url, 'loc'),
      lastmod: childText(url, 'lastmod'),
    })),
  };
}

// Compares a parsed sitemap with the manifest: it must list exactly the pages
// with indexable and inSitemap true, once each, with the manifest lastmod, and
// no noindex page (404.html, book/, start-here.html, oauth-callback.html).
// Also reports an indexable Core_Page that the manifest keeps out of the
// sitemap, because Requirement 9.5 lists every indexable Core_Page.
export function compareSitemap(sitemap, pages, origin = SITE_ORIGIN) {
  const file = 'sitemap.xml';
  if (sitemap === null || typeof sitemap !== 'object') {
    return [violation(file, '<urlset>', '', 'sitemap.xml has no <urlset> root element')];
  }

  const violations = [];
  if (sitemap.namespace !== SITEMAP_NS) {
    violations.push(violation(file, '<urlset xmlns>', sitemap.namespace ?? '', `sitemap namespace must be ${SITEMAP_NS}`));
  }

  const pageByLoc = new Map(pages.map((page) => [origin + page.url, page]));
  const seen = new Set();
  for (const entry of sitemap.entries) {
    if (!entry.loc) {
      violations.push(violation(file, '<loc>', '', 'a <url> entry has no <loc>'));
      continue;
    }
    if (seen.has(entry.loc)) {
      violations.push(violation(file, '<loc>', entry.loc, 'URL is listed more than once'));
      continue;
    }
    seen.add(entry.loc);

    const page = pageByLoc.get(entry.loc);
    if (!page) {
      violations.push(violation(file, '<loc>', entry.loc, 'URL is not SITE_ORIGIN plus the url of a page in site.manifest.js'));
      continue;
    }
    if (page.indexable !== true) {
      violations.push(violation(file, '<loc>', entry.loc, `${page.outPath} is a noindex page and must not be in the sitemap`));
      continue;
    }
    if (page.inSitemap !== true) {
      violations.push(violation(file, '<loc>', entry.loc, `${page.outPath} has inSitemap false in site.manifest.js`));
      continue;
    }
    if (!entry.lastmod) {
      violations.push(violation(file, '<lastmod>', entry.loc, 'URL has no <lastmod>'));
    } else if (entry.lastmod !== page.lastmod) {
      violations.push(violation(file, '<lastmod>', entry.lastmod, `${entry.loc} has lastmod ${entry.lastmod}, the manifest says ${page.lastmod}`));
    }
  }

  for (const page of pages) {
    const loc = origin + page.url;
    if (page.indexable === true && page.inSitemap === true && !seen.has(loc)) {
      violations.push(violation(file, '<loc>', loc, `${page.outPath} is missing from the sitemap`));
    }
    if (isCorePage(page) && page.indexable === true && page.inSitemap !== true) {
      violations.push(violation(page.outPath, 'inSitemap', 'false', 'indexable Core_Page is kept out of the sitemap in site.manifest.js'));
    }
  }
  return violations;
}

// ---------------------------------------------------------------------------
// robots.txt

// Parses robots.txt into { groups: [{ agents, rules }], sitemaps } (RFC 9309).
// Consecutive User-agent lines share one group; agents are lower-cased; each
// rule is { type: 'allow' | 'disallow', path }. Comments and unknown fields
// are ignored, and so are rules that come before any User-agent line.
export function parseRobots(text) {
  const groups = [];
  const sitemaps = [];
  let current = null;
  let lastWasAgent = false;

  for (const raw of String(text).split(/\r\n|\r|\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();

    if (key === 'user-agent') {
      if (!lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === 'sitemap') {
      sitemaps.push(value);
    } else if (key === 'allow' || key === 'disallow') {
      lastWasAgent = false;
      if (current) current.rules.push({ type: key, path: value });
    }
  }
  return { groups, sitemaps };
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// RFC 9309 2.2.3: "*" matches any characters and a final "$" anchors the end.
function ruleMatches(pattern, path) {
  const anchored = pattern.endsWith('$');
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const source = body.split('*').map(escapeRegex).join('.*');
  return new RegExp(`^${source}${anchored ? '$' : ''}`).test(path);
}

// The longest matching rule wins and Allow wins a tie (RFC 9309 2.2.2). An
// empty path matches nothing, so "Disallow:" allows everything.
export function isPathAllowed(rules, path) {
  let best = null;
  for (const rule of rules) {
    if (rule.path === '' || !ruleMatches(rule.path, path)) continue;
    const longer = !best || rule.path.length > best.path.length;
    const tieToAllow = best && rule.path.length === best.path.length && rule.type === 'allow';
    if (longer || tieToAllow) best = rule;
  }
  return !best || best.type === 'allow';
}

// Checks robots.txt against Requirement 9.6 and the manifest: a
// "User-agent: *" group that blocks /book/, a Sitemap line with the sitemap
// URL, and no group that blocks an indexable page. Groups naming the same
// agent are merged, as crawlers do (RFC 9309 2.2.1).
export function checkRobots(text, pages, origin = SITE_ORIGIN) {
  const file = 'robots.txt';
  const robots = parseRobots(text);
  const violations = [];

  const rulesFor = (agent) =>
    robots.groups.filter((group) => group.agents.includes(agent)).flatMap((group) => group.rules);

  if (!robots.groups.some((group) => group.agents.includes('*'))) {
    violations.push(violation(file, 'User-agent', '*', 'robots.txt has no "User-agent: *" group'));
  }
  if (isPathAllowed(rulesFor('*'), REQUIRED_DISALLOW)) {
    violations.push(violation(file, 'Disallow', REQUIRED_DISALLOW, `robots.txt does not disallow ${REQUIRED_DISALLOW} for User-agent: *`));
  }
  if (!robots.sitemaps.includes(sitemapUrl(origin))) {
    violations.push(violation(file, 'Sitemap', sitemapUrl(origin), 'robots.txt does not reference the sitemap URL'));
  }

  const agents = [...new Set(robots.groups.flatMap((group) => group.agents))];
  for (const agent of agents) {
    const rules = rulesFor(agent);
    for (const page of pages) {
      if (page.indexable === true && !isPathAllowed(rules, page.url)) {
        violations.push(violation(file, 'Disallow', `User-agent: ${agent} ${page.url}`, `robots.txt blocks the indexable page ${page.outPath}`));
      }
    }
  }
  return violations;
}

// ---------------------------------------------------------------------------
// noindex pages

// True when the HTML has <meta name="robots"> whose content includes
// "noindex" or "none" (both case-insensitive).
export function hasNoindexMeta(html) {
  const { document } = parseHTML(String(html));
  return [...document.querySelectorAll('meta[name]')].some((meta) => {
    if (meta.getAttribute('name').trim().toLowerCase() !== 'robots') return false;
    const tokens = (meta.getAttribute('content') ?? '').toLowerCase().split(',').map((token) => token.trim());
    return tokens.includes('noindex') || tokens.includes('none');
  });
}

// Takes { [outPath]: html } and returns the sorted outPaths whose HTML has a
// noindex robots meta tag.
export function findNoindexPages(htmlByOutPath) {
  return Object.keys(htmlByOutPath)
    .filter((outPath) => hasNoindexMeta(htmlByOutPath[outPath]))
    .sort();
}

// The set of noindex pages must equal the manifest's pages with indexable
// false (Requirement 9.7).
export function compareNoindex(noindexOutPaths, pages) {
  const actual = new Set(noindexOutPaths);
  const manifestNoindex = new Set(pages.filter((page) => page.indexable === false).map((page) => page.outPath));
  const known = new Set(pages.map((page) => page.outPath));
  const violations = [];

  for (const outPath of manifestNoindex) {
    if (!actual.has(outPath)) {
      violations.push(violation(outPath, ROBOTS_META, '', 'page is not indexable in site.manifest.js but its HTML has no noindex robots meta tag'));
    }
  }
  for (const outPath of [...actual].sort()) {
    if (manifestNoindex.has(outPath)) continue;
    const message = known.has(outPath)
      ? 'HTML has a noindex robots meta tag but site.manifest.js marks the page indexable'
      : 'HTML has a noindex robots meta tag and the page is not in site.manifest.js';
    violations.push(violation(outPath, ROBOTS_META, 'noindex', message));
  }
  return violations;
}

// ---------------------------------------------------------------------------
// Runner entry point

// Context, passed by the audit runner (task 6.1). Every field has a default so
// the audit also runs on its own:
//   distDir     path to the built site, default "dist"
//   pages       PageRecord[], default the pages in site.manifest.js
//   siteOrigin  default SITE_ORIGIN
// Returns { violations, exempt }. This audit exempts no page: frozen pages
// must carry noindex too (Requirement 9.7), and reading them changes nothing.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, siteOrigin = SITE_ORIGIN } = context;
  const read = (outPath) => {
    const path = join(distDir, outPath);
    return existsSync(path) ? readFileSync(path, 'utf8') : null;
  };
  const violations = [];

  const sitemapXml = read('sitemap.xml');
  if (sitemapXml === null) {
    violations.push(violation('sitemap.xml', 'file', '', `${join(distDir, 'sitemap.xml')} does not exist`));
  } else {
    violations.push(...compareSitemap(parseSitemap(sitemapXml), pages, siteOrigin));
  }

  const robotsText = read('robots.txt');
  if (robotsText === null) {
    violations.push(violation('robots.txt', 'file', '', `${join(distDir, 'robots.txt')} does not exist`));
  } else {
    violations.push(...checkRobots(robotsText, pages, siteOrigin));
  }

  // A missing page is reported once here and left out of the noindex check.
  const htmlByOutPath = {};
  for (const page of pages) {
    const html = read(page.outPath);
    if (html === null) {
      violations.push(violation(page.outPath, 'file', '', `${join(distDir, page.outPath)} does not exist`));
    } else {
      htmlByOutPath[page.outPath] = html;
    }
  }
  const built = pages.filter((page) => Object.hasOwn(htmlByOutPath, page.outPath));
  violations.push(...compareNoindex(findNoindexPages(htmlByOutPath), built));

  return { violations, exempt: [] };
}
