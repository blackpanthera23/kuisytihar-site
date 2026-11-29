// Structure audit (task 7.6; Requirements 4.6, 7.4, 7.5, 7.6, 7.7, 7.8, 8.4,
// 11.7; design.md Properties 11 and 12).
//
// Every rule is an exported pure function that takes a parsed document (or
// one element) and returns its findings, so the optional property tests
// (tasks 7.7 and 7.8) can call it directly. checkPage() applies them to one
// page's HTML; only run() reads files.
//
// Violation: { page, element, value, message, rule }
//   rule is one of RULES below, so the report can count violations per rule.
//
// Decisions (fixed for this task):
//   - Landmarks: at least one each of header, nav, main and footer, as the
//     element or the equivalent ARIA role (banner, navigation, main,
//     contentinfo), and exactly one main (distinct elements that are <main>
//     or carry role="main").
//   - Headings: exactly one h1. A heading may go down at most one level from
//     the previous heading (h2 then h4 fails); going up any number of levels
//     is fine.
//   - Skip link: the first focusable element in document order (a[href],
//     button, input, select, textarea, summary, or any element with a
//     tabindex that is not negative) is an <a> whose href is "#main", and an
//     element with id="main" exists.
//   - html lang: its primary subtag must equal the manifest lang, so ms-MY
//     passes for ms.
//   - Images: every img has an alt attribute; alt="" counts. An image is a
//     content image unless it has alt="", role="presentation" or
//     aria-hidden="true". Only content images must declare width and height,
//     use a .webp or .avif src, carry srcset unless marked data-single-size,
//     and use loading="lazy" unless marked data-above-fold. Format is judged
//     from the src extension. design.md and requirements.md name only WebP
//     and AVIF, so an .svg content image FAILS.
//   - Tables: a caption with text, an aria-label, or an aria-labelledby that
//     points at text; every th has scope col, row, colgroup or rowgroup.
//   - Frozen pages are exempt and reported.
//   - Utility pages (manifest group "utility"; today only book/index.html,
//     the redirect, because the other two are frozen) get only the html-lang
//     and img-alt rules. The redirect has no header, nav, footer or h1 by
//     design (design.md "Utility pages and short link").
//
// Choices the spec leaves open, stated here:
//   - The first heading on a page is not checked by heading-order (there is
//     no previous heading); one-h1 covers whether an h1 exists.
//   - Focusable: disabled button, input, select and textarea and
//     input type="hidden" are not focusable; a negative tabindex removes an
//     element from the tab order even if it is otherwise focusable; an
//     invalid tabindex is ignored. Positive tabindex order is not modelled.
//   - role="none" counts as role="presentation" (ARIA defines them as
//     synonyms).
//   - width and height must be positive integers.
//   - A data: src passes the format rule when its MIME type is image/webp or
//     image/avif.
//   - srcset is read from the img only; a <picture> <source srcset> does not
//     satisfy it, matching "format is judged from the src".
//   - As in lib/html.js, CSS hiding, the hidden attribute and aria-hidden on
//     ancestors are not resolved: hidden headings and controls still count.
//   - A page listed in the manifest but missing from dist/ gives one
//     missing-page violation.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { pages as manifestPages } from '../site.manifest.js';
import { normalizeWhitespace, parseDocument, visibleText } from './lib/html.js';

export const RULES = Object.freeze({
  LANDMARKS: 'landmarks', // Requirement 7.6
  ONE_H1: 'one-h1', // Requirements 4.6, 7.6
  HEADING_ORDER: 'heading-order', // Requirement 7.6
  SKIP_LINK: 'skip-link', // Requirement 7.4
  LANG: 'html-lang', // Requirement 7.5
  IMG_ALT: 'img-alt', // Requirement 7.7
  IMG_DIMENSIONS: 'img-dimensions', // Requirement 8.4
  IMG_FORMAT: 'img-format', // Requirement 8.4
  IMG_SRCSET: 'img-srcset', // Requirement 8.4
  IMG_LAZY: 'img-lazy', // Requirement 8.4
  TABLE_NAME: 'table-name', // Requirements 7.8, 11.7
  TH_SCOPE: 'th-scope', // Requirements 7.8, 11.7
  MISSING_PAGE: 'missing-page',
});

// The rules each manifest group gets. Any group not listed gets every rule.
export const UTILITY_RULES = Object.freeze([RULES.LANG, RULES.IMG_ALT]);

export function rulesForGroup(group) {
  return group === 'utility' ? [...UTILITY_RULES] : Object.values(RULES).filter((rule) => rule !== RULES.MISSING_PAGE);
}

export const LANDMARKS = Object.freeze([
  { tag: 'header', role: 'banner' },
  { tag: 'nav', role: 'navigation' },
  { tag: 'main', role: 'main' },
  { tag: 'footer', role: 'contentinfo' },
]);

export const SKIP_TARGET = 'main';
export const IMAGE_EXTENSIONS = Object.freeze(['.webp', '.avif']);
export const TH_SCOPES = Object.freeze(['col', 'row', 'colgroup', 'rowgroup']);

const FORM_CONTROLS = new Set(['button', 'input', 'select', 'textarea']);

function finding(element, value, message) {
  return { element, value, message };
}

function tagOf(node) {
  return (node.localName ?? '').toLowerCase();
}

function allElements(root) {
  return [...root.querySelectorAll('*')];
}

function tokens(value) {
  return String(value ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
}

function hasRole(node, role) {
  return tokens(node.getAttribute('role')).includes(role);
}

// ---------------------------------------------------------------------------
// Rule: landmarks (Property 11)

// Distinct elements that are the landmark's element or carry its role.
export function landmarkElements(document, { tag, role }) {
  return allElements(document).filter((node) => tagOf(node) === tag || hasRole(node, role));
}

export function landmarkFindings(document) {
  const out = [];
  for (const landmark of LANDMARKS) {
    const count = landmarkElements(document, landmark).length;
    if (count === 0) {
      out.push(finding(`<${landmark.tag}>`, '0', `no ${landmark.tag} landmark (<${landmark.tag}> or role="${landmark.role}")`));
    } else if (landmark.tag === 'main' && count > 1) {
      out.push(finding('<main>', String(count), `${count} main landmarks; expected exactly one`));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rules: one-h1 and heading-order (Property 11)

// The h1 to h6 elements in document order: [{ node, level, text }].
export function headings(document) {
  return allElements(document)
    .map((node) => ({ node, match: /^h([1-6])$/.exec(tagOf(node)) }))
    .filter(({ match }) => match !== null)
    .map(({ node, match }) => ({ node, level: Number(match[1]), text: visibleText(node) }));
}

export function oneH1Finding(document) {
  const count = headings(document).filter((heading) => heading.level === 1).length;
  return count === 1 ? null : finding('<h1>', String(count), `${count} h1 elements; expected exactly one`);
}

// Findings for every heading that goes down more than one level from the
// heading before it. Takes headings() output or plain level numbers, so it
// can be tested on numbers.
export function headingOrderFindings(list) {
  const items = list.map((item) => (typeof item === 'number' ? { level: item, text: '' } : item));
  const out = [];
  for (let i = 1; i < items.length; i += 1) {
    const previous = items[i - 1].level;
    const { level, text } = items[i];
    if (level > previous + 1) {
      out.push(finding(`<h${level}>`, text, `h${previous} is followed by h${level}; a heading may go down only one level`));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rule: skip-link (Property 11)

function parseTabindex(value) {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return /^[+-]?\d+$/.test(text) ? Number.parseInt(text, 10) : null;
}

// True when an element is in the sequential focus order (see the header).
export function isFocusable(node) {
  const tag = tagOf(node);
  if (FORM_CONTROLS.has(tag) && node.hasAttribute('disabled')) return false;
  if (tag === 'input' && (node.getAttribute('type') ?? '').trim().toLowerCase() === 'hidden') return false;
  const tabindex = parseTabindex(node.getAttribute('tabindex'));
  if (tabindex !== null) return tabindex >= 0;
  if (tag === 'a') return node.hasAttribute('href');
  return FORM_CONTROLS.has(tag) || tag === 'summary';
}

export function firstFocusable(document) {
  return allElements(document).find(isFocusable) ?? null;
}

export function skipLinkFindings(document) {
  const out = [];
  const first = firstFocusable(document);
  const href = first ? (first.getAttribute('href') ?? '').trim() : '';
  if (first === null) {
    out.push(finding('<a href="#main">', '', 'no focusable element; a skip link to #main must come first'));
  } else if (tagOf(first) !== 'a' || href !== `#${SKIP_TARGET}`) {
    const value = tagOf(first) === 'a' ? href : normalizeWhitespace(visibleText(first) || first.getAttribute('aria-label') || '');
    out.push(finding(`<${tagOf(first)}>`, value, 'the first focusable element is not a skip link to #main'));
  }
  if (!document.getElementById(SKIP_TARGET)) {
    out.push(finding('#main', '', 'no element with id="main" for the skip link to reach'));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rule: html-lang (Property 11)

export function primarySubtag(lang) {
  return String(lang ?? '').trim().split('-')[0].toLowerCase();
}

// Returns a message when the html lang does not match the manifest lang.
export function langReason(htmlLang, expected) {
  if (htmlLang === null || htmlLang === undefined || String(htmlLang).trim() === '') {
    return `html has no lang attribute; expected "${expected}"`;
  }
  return primarySubtag(htmlLang) === primarySubtag(expected) ? null : `html lang is "${htmlLang}"; expected "${expected}"`;
}

// ---------------------------------------------------------------------------
// Rules: img-alt, img-dimensions, img-format, img-srcset, img-lazy (Property 12)

export function altReason(img) {
  return img.hasAttribute('alt') ? null : 'img has no alt attribute; use alt="" for a decorative image';
}

export function isContentImage(img) {
  if (img.getAttribute('alt') === '') return false;
  if (hasRole(img, 'presentation') || hasRole(img, 'none')) return false;
  return (img.getAttribute('aria-hidden') ?? '').trim().toLowerCase() !== 'true';
}

function isPositiveInteger(value) {
  return /^\d+$/.test(String(value ?? '').trim()) && Number(String(value).trim()) > 0;
}

export function dimensionsReason(img) {
  const missing = ['width', 'height'].filter((attr) => !isPositiveInteger(img.getAttribute(attr)));
  if (missing.length === 0) return null;
  return `content image lacks a positive integer ${missing.join(' and ')}`;
}

// Returns a message when a src is not WebP or AVIF, or null.
export function formatReason(src) {
  const value = String(src ?? '').trim();
  if (value === '') return 'content image has no src';
  if (/^data:/i.test(value)) {
    return /^data:image\/(?:webp|avif)[;,]/i.test(value) ? null : 'data: image is not WebP or AVIF';
  }
  const path = value.split(/[?#]/)[0];
  const extension = (/\.[a-z0-9]+$/i.exec(path)?.[0] ?? '').toLowerCase();
  if (IMAGE_EXTENSIONS.includes(extension)) return null;
  if (extension === '.svg') return 'SVG content image; the design allows only WebP or AVIF';
  return `content image is ${extension === '' ? 'of unknown format' : extension}; use WebP or AVIF`;
}

export function srcsetReason(img) {
  if (img.hasAttribute('data-single-size')) return null;
  if ((img.getAttribute('srcset') ?? '').trim() !== '') return null;
  return 'content image has no srcset; add one or mark it data-single-size';
}

export function lazyReason(img) {
  if (img.hasAttribute('data-above-fold')) return null;
  if ((img.getAttribute('loading') ?? '').trim().toLowerCase() === 'lazy') return null;
  return 'content image lacks loading="lazy"; add it or mark the image data-above-fold';
}

// Findings per image rule: { [rule]: finding[] }.
export function imageFindings(document) {
  const out = Object.fromEntries(
    [RULES.IMG_ALT, RULES.IMG_DIMENSIONS, RULES.IMG_FORMAT, RULES.IMG_SRCSET, RULES.IMG_LAZY].map((rule) => [rule, []]),
  );
  for (const img of document.querySelectorAll('img')) {
    const src = img.getAttribute('src') ?? '';
    const alt = altReason(img);
    if (alt) out[RULES.IMG_ALT].push(finding('<img>', src, alt));
    if (!isContentImage(img)) continue;
    const checks = [
      [RULES.IMG_DIMENSIONS, dimensionsReason(img)],
      [RULES.IMG_FORMAT, formatReason(src)],
      [RULES.IMG_SRCSET, srcsetReason(img)],
      [RULES.IMG_LAZY, lazyReason(img)],
    ];
    for (const [rule, message] of checks) if (message) out[rule].push(finding('<img>', src, message));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rules: table-name and th-scope (Property 12)

export function tableNameReason(table) {
  const caption = [...table.children].find((child) => tagOf(child) === 'caption');
  if (caption && visibleText(caption) !== '') return null;
  if (normalizeWhitespace(table.getAttribute('aria-label') ?? '') !== '') return null;
  const document = table.ownerDocument;
  const ids = (table.getAttribute('aria-labelledby') ?? '').trim().split(/\s+/).filter(Boolean);
  if (document && ids.length > 0) {
    const text = ids.map((id) => document.getElementById(id)).filter(Boolean).map((node) => visibleText(node)).join(' ');
    if (normalizeWhitespace(text) !== '') return null;
  }
  return 'table has no caption, aria-label or aria-labelledby';
}

// Findings for every th of this table (not of a nested table) without a
// valid scope.
export function thScopeFindings(table) {
  return [...table.querySelectorAll('th')]
    .filter((th) => th.closest('table') === table)
    .filter((th) => !TH_SCOPES.includes((th.getAttribute('scope') ?? '').trim().toLowerCase()))
    .map((th) => finding('<th>', visibleText(th), `th has no scope of ${TH_SCOPES.join(', ')}`));
}

// ---------------------------------------------------------------------------
// One page

// Applies the rules for the page's group to one page's HTML and returns its
// violations. lang is the manifest lang for the page.
export function checkPage(html, { outPath, lang, group } = {}) {
  const document = parseDocument(html);
  const applies = new Set(rulesForGroup(group));
  const violations = [];
  const add = (rule, items) => {
    if (!applies.has(rule)) return;
    for (const item of items) if (item) violations.push({ page: outPath, ...item, rule });
  };

  add(RULES.LANDMARKS, landmarkFindings(document));
  add(RULES.ONE_H1, [oneH1Finding(document)]);
  add(RULES.HEADING_ORDER, headingOrderFindings(headings(document)));
  add(RULES.SKIP_LINK, skipLinkFindings(document));
  const htmlLang = document.documentElement?.getAttribute('lang') ?? null;
  const langMessage = langReason(htmlLang, lang);
  add(RULES.LANG, [langMessage && finding('<html lang>', htmlLang ?? '', langMessage)]);
  for (const [rule, items] of Object.entries(imageFindings(document))) add(rule, items);
  for (const table of document.querySelectorAll('table')) {
    const name = tableNameReason(table);
    add(RULES.TABLE_NAME, [name && finding('<table>', '', name)]);
    add(RULES.TH_SCOPE, thScopeFindings(table));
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
//   frozenPages  outPaths of frozen pages, default from pages
//   log          where the per-rule counts go, default console.log
// siteOrigin and files are accepted and unused. Returns { violations, exempt }.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, log = console.log } = context;
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);

  const violations = [];
  const exempt = [];
  const limited = [];
  for (const page of pages) {
    if (frozenPages.includes(page.outPath)) {
      exempt.push({ page: page.outPath, reason: 'frozen, content unchanged per Requirement 13.3' });
      continue;
    }
    const path = join(distDir, page.outPath);
    if (!existsSync(path)) {
      violations.push({ page: page.outPath, element: 'file', value: '', message: `${path} does not exist`, rule: RULES.MISSING_PAGE });
      continue;
    }
    if (page.group === 'utility') limited.push(page.outPath);
    violations.push(...checkPage(readFileSync(path, 'utf8'), { outPath: page.outPath, lang: page.lang, group: page.group }));
  }

  const counts = countByRule(violations);
  log(`  structure per rule: ${Object.entries(counts).map(([rule, count]) => `${rule} ${count}`).join(', ')}`);
  if (limited.length > 0) log(`  utility pages, ${UTILITY_RULES.join(' and ')} only: ${limited.join(', ')}`);
  return { violations, exempt };
}
