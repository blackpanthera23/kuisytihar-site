// Navigation audit (task 9.2; Requirements 4.4, 4.5, 5.4, 16.2; design.md
// "Build and shared-layout components", Properties 5 and 6).
//
// Every rule is an exported pure function. checkDocument() applies the
// per-page rules to one parsed page, and structureFindings() compares the
// shared header and footer across pages. Only run() reads files.
//
// Violation: { page, element, value, message, rule }
//   rule is one of RULES below, so the report can count violations per rule.
//
// Decisions (fixed for this task):
//   - Templated pages are the manifest pages that are not frozen and are
//     rendered through the partials. No page uses the partials yet (tasks 15
//     to 17 move them over), so templated-ness is read from the built HTML:
//     partials/header.html and partials/footer.html mark their root elements
//     with data-partial="header" and data-partial="footer". A Core_Page
//     without exactly one of each root gets a shared-layout violation ("page
//     does not use the shared header/footer"); it is not skipped.
//   - Header (Requirement 4.4): exactly one logo link, resolving to
//     index.html; at most five nav links; exactly one Primary_CTA
//     (data-cta="primary"). The booking audit checks the CTA's label and
//     destination.
//   - Footer (Requirement 4.5): a link resolving (lib/resolve.js resolveUrl)
//     to every Core_Page except 404.html, a mailto: link for BUSINESS_EMAIL
//     (compared case-insensitively, as the booking audit does) and a link
//     whose href is exactly BOOKING_URL.
//   - aria-current="page" (Requirement 5.4; matches build/partials.js):
//     exactly one link per page carries it. It is the header nav link to the
//     page when the page is inHeaderNav, otherwise the page's footer link. A
//     page in neither (404.html) has none.
//   - Identical structure (Requirement 16.2): a root's signature is its
//     element tree, one line per element with the tag name and the sorted
//     attribute names. Text, comments, attribute values (href included) and
//     the aria-current attribute are dropped, so link targets, language and
//     the current-page mark do not count. Each page whose header or footer
//     signature differs from the most common one is reported.
//   - Scope: Core_Pages (isCorePage) get every rule, 404.html included.
//     Frozen pages and non-Core_Pages (today only the book/ redirect) are
//     exempt and reported.
//
// Choices the spec leaves open, stated here:
//   - The logo link is the one a[href] in the header root that is outside
//     every <nav> and has no data-cta. Any second such link fails the rule.
//     A nav link is an a[href] inside a <nav> in the header, without
//     data-cta. An <a> without href is the structure audit's dead control.
//   - Links resolve against context.files plus every manifest outPath, so a
//     footer link to a page missing from dist/ still counts here; the link
//     audit reports the missing file. Only "internal" results count, so a
//     bare #fragment is not a link to a page.
//   - Header rules run only when the header root is present, footer rules
//     only when the footer root is present, and aria-current only when both
//     are, because the rules are defined on the partials' markup. The
//     shared-layout violation already names the fix.
//   - aria-current is looked for on every element in the document, so a
//     stray mark in the body fails too. Values other than "page" are
//     ignored.
//   - Most common signature: a tie goes to the signature seen first in
//     manifest order. With fewer than two pages carrying a root there is
//     nothing to compare. The message names the first differing line.
//   - A page listed in the manifest but missing from dist/ gives one
//     missing-page violation.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { BOOKING_URL, BUSINESS_EMAIL, isCorePage, pages as manifestPages, SITE_ORIGIN } from '../site.manifest.js';
import { mailtoAddresses } from './booking.js';
import { normalizeWhitespace, parseDocument } from './lib/html.js';
import { listFiles, resolveUrl } from './lib/resolve.js';

export const RULES = Object.freeze({
  SHARED_LAYOUT: 'shared-layout', // Requirement 16.2
  LOGO_LINK: 'logo-link', // Requirement 4.4
  NAV_LINK_COUNT: 'nav-link-count', // Requirement 4.4
  HEADER_CTA: 'header-cta', // Requirement 4.4
  FOOTER_PAGES: 'footer-pages', // Requirement 4.5
  FOOTER_EMAIL: 'footer-email', // Requirement 4.5
  FOOTER_BOOKING: 'footer-booking', // Requirement 4.5
  ARIA_CURRENT: 'aria-current', // Requirement 5.4
  LAYOUT_STRUCTURE: 'layout-structure', // Requirement 16.2
  MISSING_PAGE: 'missing-page',
});

export const PARTS = Object.freeze(['header', 'footer']);
export const MAX_NAV_LINKS = 5;
export const HOME_PAGE = 'index.html';
export const NOT_FOUND_PAGE = '404.html';

function finding(element, value, message) {
  return { element, value, message };
}

function tagOf(node) {
  return (node.localName ?? '').toLowerCase();
}

function attrValue(node, name) {
  return normalizeWhitespace(node.getAttribute(name) ?? '').toLowerCase();
}

function elementChildren(node) {
  return [...(node.childNodes ?? [])].filter((child) => child.nodeType === 1);
}

// ---------------------------------------------------------------------------
// Shared helpers

// The file an href leads to, or null when it is not an internal link.
// options: { outPath, files, siteOrigin }.
export function linkTarget(href, { outPath = '', files = new Set(), siteOrigin = SITE_ORIGIN } = {}) {
  const resolved = resolveUrl(String(href ?? ''), { fromOutPath: outPath, files, siteOrigin });
  return resolved.kind === 'internal' ? resolved.target : null;
}

// The files links resolve against: dist/ plus every manifest page.
export function resolutionFiles(files = new Set(), pages = manifestPages) {
  return new Set([...files, ...pages.map((page) => page.outPath)]);
}

// The Core_Pages the footer must link to: every one except 404.html.
export function footerPages(pages = manifestPages) {
  return pages.filter((page) => isCorePage(page) && page.outPath !== NOT_FOUND_PAGE);
}

// The data-partial roots on a page: { header: Element[], footer: Element[] }.
export function partialRoots(document) {
  const roots = { header: [], footer: [] };
  for (const node of document.querySelectorAll('[data-partial]')) {
    const name = attrValue(node, 'data-partial');
    if (PARTS.includes(name)) roots[name].push(node);
  }
  return roots;
}

function insideNav(node, root) {
  for (let el = node.parentElement; el && el !== root; el = el.parentElement) {
    if (tagOf(el) === 'nav') return true;
  }
  return false;
}

// The header's links, split into { logo, nav }: logo holds the a[href]
// outside every <nav>, nav the a[href] inside one. Links with data-cta are in
// neither.
export function headerLinks(header) {
  const logo = [];
  const nav = [];
  for (const node of header.querySelectorAll('a[href]')) {
    if (node.hasAttribute('data-cta')) continue;
    (insideNav(node, header) ? nav : logo).push(node);
  }
  return { logo, nav };
}

// ---------------------------------------------------------------------------
// Rule: shared-layout

// Returns a message unless a page has exactly one root for the part, or null.
export function sharedLayoutReason(part, count) {
  if (count === 1) return null;
  if (count === 0) return `page does not use the shared ${part} (no element with data-partial="${part}")`;
  return `${count} elements with data-partial="${part}"; expected exactly one shared ${part}`;
}

export function sharedLayoutFindings(roots) {
  const out = [];
  for (const part of PARTS) {
    const reason = sharedLayoutReason(part, roots[part].length);
    if (reason) out.push(finding(`[data-partial=${part}]`, String(roots[part].length), reason));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rules: logo-link, nav-link-count, header-cta (Property 5)

// Returns a message unless there is exactly one logo link, or null.
export function logoCountReason(count) {
  if (count === 1) return null;
  if (count === 0) return 'header has no logo link to index.html outside its nav';
  return `header has ${count} links outside its nav; expected only the logo link to index.html`;
}

export function logoFindings(header, options = {}) {
  const { logo } = headerLinks(header);
  const reason = logoCountReason(logo.length);
  if (reason) return [finding('header', String(logo.length), reason)];
  const href = logo[0].getAttribute('href');
  return linkTarget(href, options) === HOME_PAGE ? [] : [finding('header <a>', href, 'logo link must lead to index.html')];
}

// Returns a message when the header nav has more than max links, or null.
export function navCountReason(count, max = MAX_NAV_LINKS) {
  return count <= max ? null : `header nav has ${count} links, over ${max}`;
}

export function navCountFindings(header) {
  const count = headerLinks(header).nav.length;
  const reason = navCountReason(count);
  return reason ? [finding('header nav', String(count), reason)] : [];
}

// Returns a message unless the header has exactly one Primary_CTA, or null.
export function headerCtaReason(count) {
  if (count === 1) return null;
  if (count === 0) return 'header has no Primary_CTA (data-cta="primary")';
  return `header has ${count} elements with data-cta="primary"; expected one`;
}

export function headerCtaFindings(header) {
  const count = [...header.querySelectorAll('[data-cta]')].filter((node) => attrValue(node, 'data-cta') === 'primary').length;
  const reason = headerCtaReason(count);
  return reason ? [finding('header [data-cta=primary]', String(count), reason)] : [];
}

// ---------------------------------------------------------------------------
// Rules: footer-pages, footer-email, footer-booking (Property 5)

// One finding per Core_Page (except 404.html) that no footer link reaches.
// options: { outPath, files, siteOrigin, pages }.
export function footerPageFindings(footer, { pages = manifestPages, ...options } = {}) {
  const reached = new Set();
  for (const node of footer.querySelectorAll('a[href]')) {
    const target = linkTarget(node.getAttribute('href'), options);
    if (target) reached.add(target);
  }
  return footerPages(pages)
    .filter((page) => !reached.has(page.outPath))
    .map((page) => finding('footer', page.outPath, `footer has no link to the Core_Page ${page.outPath}`));
}

export function footerEmailFindings(footer, { email = BUSINESS_EMAIL } = {}) {
  const wanted = email.toLowerCase();
  const found = [...footer.querySelectorAll('a[href]')].some((node) =>
    (mailtoAddresses(node.getAttribute('href')) ?? []).some((address) => address.toLowerCase() === wanted),
  );
  return found ? [] : [finding('footer', email, `footer has no mailto: link to the Business_Email ${email}`)];
}

export function footerBookingFindings(footer, { bookingUrl = BOOKING_URL } = {}) {
  const found = [...footer.querySelectorAll('a[href]')].some((node) => (node.getAttribute('href') ?? '').trim() === bookingUrl);
  return found ? [] : [finding('footer', bookingUrl, `footer has no link to the Booking_URL ${bookingUrl}`)];
}

// ---------------------------------------------------------------------------
// Rule: aria-current (Property 6)

// Where a page's aria-current="page" belongs: 'header nav', 'footer' or null.
export function currentLinkPlace(page) {
  if (page.inHeaderNav === true) return 'header nav';
  if (page.inFooter === true) return 'footer';
  return null;
}

// Findings unless exactly the page's own header nav link (or, for a page
// outside the header nav, its footer link) carries aria-current="page".
// roots: { header, footer } elements. options: { page, outPath, files,
// siteOrigin }.
export function ariaCurrentFindings(document, roots, { page, ...options }) {
  const marked = [...document.querySelectorAll('[aria-current]')].filter((node) => attrValue(node, 'aria-current') === 'page');
  const place = currentLinkPlace(page);
  const links = place === 'header nav' ? headerLinks(roots.header).nav : place === 'footer' ? [...roots.footer.querySelectorAll('a[href]')] : [];
  const own = new Set(links.filter((node) => linkTarget(node.getAttribute('href'), options) === page.outPath));

  const out = [];
  for (const node of marked) {
    if (own.has(node)) continue;
    const message = place
      ? `aria-current="page" belongs only on this page's ${place} link`
      : 'aria-current="page" on a page that is in neither the header nav nor the footer';
    out.push(finding(`<${tagOf(node)} aria-current>`, node.getAttribute('href') ?? '', message));
  }
  const right = marked.filter((node) => own.has(node));
  if (place && own.size === 0) {
    out.push(finding(place, page.outPath, `no ${place} link to this page to carry aria-current="page"`));
  } else if (place && right.length === 0) {
    out.push(finding(`${place} <a>`, [...own][0].getAttribute('href'), `this page's ${place} link lacks aria-current="page"`));
  } else if (right.length > 1) {
    out.push(finding(place, String(right.length), `${right.length} ${place} links to this page carry aria-current="page"; expected one`));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rule: layout-structure (Property 5, Requirement 16.2)

// The structural signature of a root: one line per element, indented by
// depth, with the tag name and sorted attribute names, aria-current left out.
export function layoutSignature(root) {
  const lines = [];
  const walk = (node, depth) => {
    const names = node
      .getAttributeNames()
      .map((name) => name.toLowerCase())
      .filter((name) => name !== 'aria-current')
      .sort();
    lines.push(`${'  '.repeat(depth)}${tagOf(node)}${names.length > 0 ? `[${names.join(' ')}]` : ''}`);
    for (const child of elementChildren(node)) walk(child, depth + 1);
  };
  walk(root, 0);
  return lines;
}

// The signatures of a page's roots: { header, footer }, each string[] or
// null when the page lacks exactly one root for that part.
export function layoutSignatures(document) {
  const roots = partialRoots(document);
  return Object.fromEntries(PARTS.map((part) => [part, roots[part].length === 1 ? layoutSignature(roots[part][0]) : null]));
}

function firstDifference(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  return i;
}

// Compares signatures across pages. entries: [{ page, part, signature }], in
// manifest order. Returns a layout-structure violation for each page whose
// signature differs from the most common one for its part.
export function structureFindings(entries) {
  const out = [];
  for (const part of PARTS) {
    const list = entries.filter((entry) => entry.part === part);
    if (list.length < 2) continue;
    const counts = new Map();
    for (const entry of list) {
      const key = entry.signature.join('\n');
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    let common = null;
    let best = 0;
    for (const [key, count] of counts) {
      if (count > best) {
        common = key;
        best = count;
      }
    }
    const expected = common.split('\n');
    for (const entry of list) {
      if (entry.signature.join('\n') === common) continue;
      const i = firstDifference(expected, entry.signature);
      const want = expected[i]?.trim() ?? '(nothing)';
      out.push({
        page: entry.page,
        element: `[data-partial=${part}]`,
        value: entry.signature[i]?.trim() ?? '(nothing)',
        message: `${part} structure differs from the one ${best} of ${list.length} pages share; element ${i + 1}: expected ${want}`,
        rule: RULES.LAYOUT_STRUCTURE,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// One page

// Applies the per-page rules to one parsed Core_Page and returns its
// violations. options: { outPath, page, pages, files, siteOrigin, email,
// bookingUrl }. page defaults to the manifest record for outPath.
export function checkDocument(document, options = {}) {
  const { outPath = '', pages = manifestPages, siteOrigin = SITE_ORIGIN } = options;
  const page = options.page ?? pages.find((p) => p.outPath === outPath) ?? { outPath, inHeaderNav: false, inFooter: false };
  const linkOptions = { outPath, files: resolutionFiles(options.files, pages), siteOrigin };
  const violations = [];
  const add = (rule, items) => {
    for (const item of items) violations.push({ page: outPath, ...item, rule });
  };

  const roots = partialRoots(document);
  add(RULES.SHARED_LAYOUT, sharedLayoutFindings(roots));
  const header = roots.header.length === 1 ? roots.header[0] : null;
  const footer = roots.footer.length === 1 ? roots.footer[0] : null;
  if (header) {
    add(RULES.LOGO_LINK, logoFindings(header, linkOptions));
    add(RULES.NAV_LINK_COUNT, navCountFindings(header));
    add(RULES.HEADER_CTA, headerCtaFindings(header));
  }
  if (footer) {
    add(RULES.FOOTER_PAGES, footerPageFindings(footer, { ...linkOptions, pages }));
    add(RULES.FOOTER_EMAIL, footerEmailFindings(footer, options));
    add(RULES.FOOTER_BOOKING, footerBookingFindings(footer, options));
  }
  if (header && footer) add(RULES.ARIA_CURRENT, ariaCurrentFindings(document, { header, footer }, { ...linkOptions, page }));
  return violations;
}

export function checkPage(html, options = {}) {
  return checkDocument(parseDocument(html), options);
}

// Counts violations per rule, every rule listed, in RULES order.
export function countByRule(violations) {
  const counts = Object.fromEntries(Object.values(RULES).map((rule) => [rule, 0]));
  for (const v of violations) if (v.rule in counts) counts[v.rule] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Runner entry point

// Context, passed by the audit runner. Every field has a default so the audit
// also runs on its own:
//   distDir      path to the built site, default "dist"
//   pages        PageRecord[], default the pages in site.manifest.js
//   siteOrigin   default SITE_ORIGIN
//   frozenPages  outPaths of frozen pages, default from pages
//   files        Set of files in dist/, default listFiles(distDir)
//   log          where the per-rule counts go, default console.log
// Returns { violations, exempt }.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, siteOrigin = SITE_ORIGIN, log = console.log } = context;
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);
  const files = context.files ?? (existsSync(distDir) ? listFiles(distDir) : new Set());

  const violations = [];
  const exempt = [];
  const signatures = [];
  for (const page of pages) {
    if (frozenPages.includes(page.outPath)) {
      exempt.push({ page: page.outPath, reason: 'frozen, content unchanged per Requirement 13.3' });
      continue;
    }
    if (!isCorePage(page)) {
      exempt.push({ page: page.outPath, reason: `${page.group} page, not a Core_Page; no shared header or footer required` });
      continue;
    }
    const path = join(distDir, page.outPath);
    if (!existsSync(path)) {
      violations.push({ page: page.outPath, element: 'file', value: '', message: `${path} does not exist`, rule: RULES.MISSING_PAGE });
      continue;
    }
    const document = parseDocument(readFileSync(path, 'utf8'));
    violations.push(...checkDocument(document, { outPath: page.outPath, page, pages, files, siteOrigin }));
    const pageSignatures = layoutSignatures(document);
    for (const part of PARTS) {
      if (pageSignatures[part]) signatures.push({ page: page.outPath, part, signature: pageSignatures[part] });
    }
  }
  violations.push(...structureFindings(signatures));

  const counts = countByRule(violations);
  log(`  nav per rule: ${Object.entries(counts).map(([rule, count]) => `${rule} ${count}`).join(', ')}`);
  return { violations, exempt };
}
