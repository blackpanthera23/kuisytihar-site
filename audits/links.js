// Link audit (task 7.1; Requirements 5.1, 5.2, 5.3, 5.5, 5.6, 5.7, 5.8, 7.9,
// 16.6; design.md "Link checker (audits/links)", Properties 2, 3, 4 and 7).
//
// Every rule is an exported pure function, so the optional property tests can
// call it directly. checkPage() applies them to one page's HTML; only run()
// reads files. URL resolution is lib/resolve.js resolveUrl(); this module adds
// no resolver of its own.
//
// Violation: { page, element, value, message, rule }
//   rule is one of RULES below, so the report can count violations per rule.
//   The runner prints page, element, value and message.
//
// Decisions (fixed for this task):
//   - Attributes checked: a[href], link[href], script[src], img[src],
//     img[srcset], source[src], source[srcset], video[src], video[poster],
//     iframe[src], form[action]. Every srcset candidate is checked on its own.
//     Meta tags are left to the metadata audit (task 8.1).
//   - A fragment target is an element with that id, or an <a> with that name,
//     on the target page. Cross-page fragments (index.html#servis) are checked
//     against the target page in dist/. A bare "#" is a dead control.
//   - Allowed schemes: mailto: and tel:. data: only on <img>. Any other
//     non-http(s) scheme, javascript: included, is flagged.
//   - <button> needs a non-empty data-action, or type="submit" inside a form
//     (an ancestor <form>, or the form its form attribute names).
//     type="button" with aria-controls still needs data-action.
//   - New-tab phrases, case-insensitive: "opens in a new tab", "new tab",
//     "tab baharu", "tab baru".
//   - Generic link names fail after trimming, collapsing whitespace and
//     lowercasing: "click here", "read more", "klik sini", "baca lagi".
//   - Frozen pages are exempt and reported.
//
// Choices the spec leaves open, stated here:
//   - The accessible name follows the accname order: aria-labelledby, then
//     aria-label, then content (visible text plus visually hidden text and
//     image alt, minus aria-hidden and hidden subtrees), then title. So an
//     aria-label replaces the visible text, as it does for a screen reader.
//   - A new-tab link is one whose target is set to anything other than "",
//     _self, _parent or _top.
//   - localhost means a URL whose host is localhost, *.localhost, 127.x.x.x,
//     [::1] or 0.0.0.0. A relative file name that merely contains the word is
//     not flagged.
//   - On 404.html every internal reference, assets included, must be an
//     absolute https://kuisytihar.com URL; in-page fragments (#main) still
//     pass because they work at any depth.
//   - One problem gives one violation: a dead href is not also reported as a
//     broken or badly formed reference.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { pages as manifestPages, SITE_ORIGIN } from '../site.manifest.js';
import { normalizeWhitespace, parseDocument, visibleText } from './lib/html.js';
import { listFiles, resolveUrl } from './lib/resolve.js';

export const RULES = Object.freeze({
  BROKEN: 'broken-reference', // Requirements 5.1, 5.2, 5.7, 5.8
  FORM: 'link-form', // Requirements 5.3, 16.6
  DEAD: 'dead-control', // Requirement 5.6
  NOOPENER: 'noopener', // Requirement 5.5
  NEW_TAB: 'new-tab-name', // Requirement 5.5
  GENERIC: 'generic-name', // Requirement 7.9
});

export const NOT_FOUND_PAGE = '404.html';

// Which attributes hold a reference, per element.
export const REFERENCE_ATTRIBUTES = Object.freeze({
  a: ['href'],
  link: ['href'],
  script: ['src'],
  img: ['src', 'srcset'],
  source: ['src', 'srcset'],
  video: ['src', 'poster'],
  iframe: ['src'],
  form: ['action'],
});

const REFERENCE_SELECTOR = Object.entries(REFERENCE_ATTRIBUTES)
  .flatMap(([tag, attrs]) => attrs.map((attr) => `${tag}[${attr}]`))
  .join(', ');

export const ALLOWED_SCHEMES = Object.freeze(['mailto', 'tel']);
export const NEW_TAB_PHRASES = Object.freeze(['opens in a new tab', 'new tab', 'tab baharu', 'tab baru']);
export const GENERIC_NAMES = Object.freeze(['click here', 'read more', 'klik sini', 'baca lagi']);

const SAME_TAB_TARGETS = new Set(['', '_self', '_parent', '_top']);
const LOOPBACK_HOST = /^(?:localhost|.+\.localhost|127(?:\.\d{1,3}){3}|\[::1\]|0\.0\.0\.0)$/i;

function violation(page, element, value, message, rule) {
  return { page, element, value, message, rule };
}

// ---------------------------------------------------------------------------
// Collecting references and fragment targets

// The URLs in a srcset value, in order, following the HTML candidate parsing
// rules: candidates are split on commas, a URL runs to the next whitespace
// (so a data: URL may contain commas), trailing commas end a candidate, and
// descriptors run to the next comma outside parentheses.
export function parseSrcset(value) {
  const text = String(value ?? '');
  const urls = [];
  let i = 0;
  while (i < text.length) {
    while (i < text.length && (text[i] === ',' || /\s/.test(text[i]))) i += 1;
    if (i >= text.length) break;
    const start = i;
    while (i < text.length && !/\s/.test(text[i])) i += 1;
    let url = text.slice(start, i);
    if (url.endsWith(',')) {
      url = url.replace(/,+$/, '');
    } else {
      let depth = 0;
      while (i < text.length) {
        const char = text[i];
        i += 1;
        if (char === '(') depth += 1;
        else if (char === ')') depth = Math.max(0, depth - 1);
        else if (char === ',' && depth === 0) break;
      }
    }
    if (url !== '') urls.push(url);
  }
  return urls;
}

// Every reference on a page, in document order:
// [{ node, tag, attr, value, element }], one entry per srcset candidate.
export function collectReferences(document) {
  const refs = [];
  for (const node of document.querySelectorAll(REFERENCE_SELECTOR)) {
    const tag = node.localName.toLowerCase();
    for (const attr of REFERENCE_ATTRIBUTES[tag] ?? []) {
      if (!node.hasAttribute(attr)) continue;
      const raw = node.getAttribute(attr) ?? '';
      const values = attr === 'srcset' ? parseSrcset(raw) : [raw];
      for (const value of values) refs.push({ node, tag, attr, value, element: `<${tag} ${attr}>` });
    }
  }
  return refs;
}

// The fragment names a page offers: every id, plus the name of every <a name>.
export function collectAnchorTargets(document) {
  const targets = new Set();
  for (const node of document.querySelectorAll('[id]')) {
    const id = node.getAttribute('id');
    if (id) targets.add(id);
  }
  for (const node of document.querySelectorAll('a[name]')) {
    const name = node.getAttribute('name');
    if (name) targets.add(name);
  }
  return targets;
}

// ---------------------------------------------------------------------------
// Rule: link-form (Property 3)

function isLoopbackUrl(url) {
  try {
    return LOOPBACK_HOST.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

// Returns a message when the way a reference is written breaks the rules, or
// null when it passes. Passing: a relative path, an absolute SITE_ORIGIN URL,
// an in-page fragment, an external URL that is not localhost, mailto:, tel:,
// and data: on <img>. On 404.html an internal reference must be an absolute
// SITE_ORIGIN URL. Empty and malformed values are left to broken-reference.
export function classifyReference(value, { outPath = '', tag = 'a', siteOrigin = SITE_ORIGIN } = {}) {
  const resolved = resolveUrl(value, { fromOutPath: outPath, files: new Set(), siteOrigin });
  switch (resolved.kind) {
    case 'external':
      return isLoopbackUrl(resolved.url) ? 'hard-coded localhost URL' : null;
    case 'scheme':
      if (resolved.scheme === 'javascript') return 'javascript: URL';
      if (ALLOWED_SCHEMES.includes(resolved.scheme)) return null;
      if (resolved.scheme === 'data' && tag === 'img') return null;
      return `the ${resolved.scheme}: scheme is not allowed here; only mailto:, tel: and data: on <img>`;
    case 'internal':
      if (outPath === NOT_FOUND_PAGE) {
        return resolved.absolute === true
          ? null
          : `internal links on 404.html must be absolute ${siteOrigin} URLs, because GitHub Pages serves it at any depth`;
      }
      if (resolved.rootAbsolute && resolved.absolute !== true) {
        return `root-absolute path; use a relative path or an absolute ${siteOrigin} URL`;
      }
      return null;
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Rule: broken-reference (Property 2)

function fragmentMessage(fragment, targets, where) {
  if (targets === null || targets === undefined || targets.has(fragment)) return null;
  return `no element with id "${fragment}" on ${where}`;
}

// Returns a message when a reference does not reach an existing file in
// dist/ (and, for a fragment, an existing id or <a name> on the target page),
// or null when it resolves. targetsFor(outPath) returns the Set of fragment
// names on a built HTML page, or null when that page cannot be read (the
// fragment is then not checked). External URLs and schemes pass.
export function checkReference(value, { outPath = '', files = new Set(), siteOrigin = SITE_ORIGIN, targetsFor = () => null } = {}) {
  const resolved = resolveUrl(value, { fromOutPath: outPath, files, siteOrigin });
  switch (resolved.kind) {
    case 'empty':
      return 'empty reference';
    case 'invalid':
      return resolved.reason === 'escapes-dist' ? 'path climbs above the site root' : `malformed reference (${resolved.reason})`;
    case 'fragment':
      if (resolved.fragment === '') return 'bare "#" has no target';
      return fragmentMessage(resolved.fragment, targetsFor(outPath), 'this page');
    case 'internal':
      if (!resolved.exists) return `no file in dist/ for ${resolved.requested === '' ? 'the site root' : resolved.requested}`;
      if (resolved.fragment && resolved.target.endsWith('.html')) {
        return fragmentMessage(resolved.fragment, targetsFor(resolved.target), resolved.target);
      }
      return null;
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Rule: dead-control (Property 4)

// Returns a message for href="#", an empty href or a javascript: href, or
// null. Tabs and newlines are removed first, as browsers do when parsing.
export function deadHrefReason(href) {
  const value = String(href ?? '').replace(/[\t\n\r]/g, '').trim();
  if (value === '') return 'empty href';
  if (value === '#') return 'href="#" goes nowhere';
  if (/^javascript:/i.test(value)) return 'javascript: link';
  return null;
}

function inForm(button) {
  const formId = (button.getAttribute('form') ?? '').trim();
  if (formId !== '') {
    const owner = button.ownerDocument?.getElementById(formId);
    return owner?.localName === 'form';
  }
  return button.closest('form') !== null;
}

// Returns a message when a <button> has no handler marker, or null. The
// markers are a non-empty data-action, or type="submit" inside a form.
export function buttonReason(button) {
  if ((button.getAttribute('data-action') ?? '').trim() !== '') return null;
  const type = (button.getAttribute('type') ?? '').trim().toLowerCase();
  if (type === 'submit') {
    return inForm(button) ? null : 'type="submit" button outside a form';
  }
  return 'button has no handler marker (data-action, or type="submit" inside a form)';
}

// ---------------------------------------------------------------------------
// Rules: noopener, new-tab-name, generic-name (Property 7)

// The accessible name of an element, in the accname order stated above.
export function accessibleName(element) {
  const document = element.ownerDocument;
  const labelledby = (element.getAttribute('aria-labelledby') ?? '').trim();
  if (labelledby !== '' && document) {
    const text = normalizeWhitespace(
      labelledby
        .split(/\s+/)
        .map((id) => {
          const node = document.getElementById(id);
          return node ? visibleText(node) : '';
        })
        .join(' '),
    );
    if (text !== '') return text;
  }
  const label = normalizeWhitespace(element.getAttribute('aria-label') ?? '');
  if (label !== '') return label;
  const clone = element.cloneNode(true);
  for (const hidden of [...clone.querySelectorAll('[aria-hidden="true"], [hidden]')]) hidden.remove();
  const content = visibleText(clone);
  if (content !== '') return content;
  return normalizeWhitespace(element.getAttribute('title') ?? '');
}

// True when a target attribute value opens a new tab or window.
export function opensNewTab(target) {
  if (target === null || target === undefined) return false;
  return !SAME_TAB_TARGETS.has(String(target).trim().toLowerCase());
}

// True when a rel attribute value has the noopener token.
export function hasNoopener(rel) {
  return String(rel ?? '').toLowerCase().split(/\s+/).includes('noopener');
}

// True when an href points at another origin.
export function isExternalHref(href, { outPath = '', siteOrigin = SITE_ORIGIN } = {}) {
  return resolveUrl(href, { fromOutPath: outPath, files: new Set(), siteOrigin }).kind === 'external';
}

// Returns a message when an external or new-tab link lacks rel="noopener".
export function noopenerReason({ external = false, newTab = false, rel = '' } = {}) {
  if (!external && !newTab) return null;
  if (hasNoopener(rel)) return null;
  return external ? 'external link without rel="noopener"' : 'new-tab link without rel="noopener"';
}

function lowerName(name) {
  return normalizeWhitespace(name ?? '').toLowerCase();
}

// Returns a message when a new-tab link's name does not say it opens a new tab.
export function newTabNameReason(name) {
  const text = lowerName(name);
  if (NEW_TAB_PHRASES.some((phrase) => text.includes(phrase))) return null;
  return 'opens a new tab but its name does not say so ("opens in a new tab" or "tab baharu")';
}

// Returns a message when a link name is only a generic phrase.
export function genericNameReason(name) {
  return GENERIC_NAMES.includes(lowerName(name)) ? 'generic link name; say where the link goes' : null;
}

// ---------------------------------------------------------------------------
// One page

// Applies every rule to one page's HTML and returns its violations.
// targetsFor(outPath) supplies the fragment names of other pages (see
// checkReference); the page's own names come from its HTML.
export function checkPage(html, { outPath, files = new Set(), siteOrigin = SITE_ORIGIN, targetsFor = () => null } = {}) {
  const document = parseDocument(html);
  const ownTargets = collectAnchorTargets(document);
  const lookup = (path) => (path === outPath ? ownTargets : targetsFor(path));
  const violations = [];
  const add = (element, value, message, rule) => violations.push(violation(outPath, element, value, message, rule));

  for (const ref of collectReferences(document)) {
    if (ref.tag === 'a') {
      const dead = deadHrefReason(ref.value);
      if (dead) {
        add(ref.element, ref.value, dead, RULES.DEAD);
        continue;
      }
    }
    const form = classifyReference(ref.value, { outPath, tag: ref.tag, siteOrigin });
    if (form) add(ref.element, ref.value, form, RULES.FORM);
    const broken = checkReference(ref.value, { outPath, files, siteOrigin, targetsFor: lookup });
    if (broken) add(ref.element, ref.value, broken, RULES.BROKEN);
  }

  for (const anchor of document.querySelectorAll('a[href]')) {
    const href = anchor.getAttribute('href') ?? '';
    const name = accessibleName(anchor);
    const newTab = opensNewTab(anchor.getAttribute('target'));
    const external = isExternalHref(href, { outPath, siteOrigin });
    const noopener = noopenerReason({ external, newTab, rel: anchor.getAttribute('rel') });
    if (noopener) add('<a rel>', href, noopener, RULES.NOOPENER);
    if (newTab) {
      const reason = newTabNameReason(name);
      if (reason) add('<a target>', name || href, reason, RULES.NEW_TAB);
    }
    const generic = genericNameReason(name);
    if (generic) add('<a>', name, generic, RULES.GENERIC);
  }

  for (const button of document.querySelectorAll('button')) {
    const reason = buttonReason(button);
    if (reason) add('<button>', accessibleName(button), reason, RULES.DEAD);
  }

  return violations;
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
//   files        Set of dist/ files, default listFiles(distDir)
//   log          where the per-rule counts go, default console.log
// Returns { violations, exempt }. Frozen pages are exempt and reported; links
// into a frozen page are still checked against it.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, siteOrigin = SITE_ORIGIN, log = console.log } = context;
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);
  const files = context.files ?? (existsSync(distDir) ? listFiles(distDir) : new Set());

  const read = (outPath) => {
    const path = join(distDir, outPath);
    return existsSync(path) ? readFileSync(path, 'utf8') : null;
  };
  const targetCache = new Map();
  const targetsFor = (outPath) => {
    if (!targetCache.has(outPath)) {
      const html = files.has(outPath) ? read(outPath) : null;
      targetCache.set(outPath, html === null ? null : collectAnchorTargets(parseDocument(html)));
    }
    return targetCache.get(outPath);
  };

  const violations = [];
  const exempt = [];
  for (const page of pages) {
    if (frozenPages.includes(page.outPath)) {
      exempt.push({ page: page.outPath, reason: 'frozen, content unchanged per Requirement 13.3' });
      continue;
    }
    const html = read(page.outPath);
    if (html === null) {
      violations.push(violation(page.outPath, 'file', '', `${join(distDir, page.outPath)} does not exist`, RULES.BROKEN));
      continue;
    }
    violations.push(...checkPage(html, { outPath: page.outPath, files, siteOrigin, targetsFor }));
  }

  const counts = countByRule(violations);
  log(`  links per rule: ${Object.entries(counts).map(([rule, count]) => `${rule} ${count}`).join(', ')}`);
  return { violations, exempt };
}
