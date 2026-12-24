// Booking-URL, email and Primary_CTA audit (task 8.4; Requirements 4.1, 4.7,
// 4.9, 13.8, 13.9; design.md "Booking-URL and email consistency
// (audits/booking)", Property 8).
//
// Every rule is an exported pure function, so the optional property test
// (task 8.5) can call it directly. checkDocument() applies them to one parsed
// page. Only run() reads files.
//
// Violation: { page, element, value, message, rule }
//   rule is one of RULES below, so the report can count violations per rule.
//
// Decisions (fixed for this task):
//   - "Exactly once" stays strict: one element with data-cta="primary" per
//     page. If a page design later needs the CTA in a second place, the owner
//     is asked before this is relaxed to "one label and one destination".
//   - A booking reference is any URL whose host is calendar.app.google,
//     calendar.google.com, cal.com or calendly.com (subdomains included), so a
//     stray scheduling link is caught. It is looked for in every attribute
//     value (href included), in text, and in every JSON-LD string (so each
//     potentialAction target is covered). Each must equal BOOKING_URL
//     exactly: no query, no fragment, no other scheme.
//   - An email is any mailto: href and any email-shaped string in visible
//     text or JSON-LD. Each must equal BUSINESS_EMAIL, compared
//     case-insensitively, because email domains are case-insensitive and
//     providers treat the local part that way too. A mailto: query such as
//     ?subject= is ignored; only the addresses before it are compared.
//   - Primary CTA: exactly one element with data-cta="primary", whose visible
//     text (trimmed, whitespace collapsed) equals PRIMARY_CTA_LABEL, and whose
//     href resolves (lib/resolve.js resolveUrl) to consulting.html. On
//     consulting.html itself a "#section" link counts, so the visitor keeps the
//     numbers already typed. The CTA may not skip to BOOKING_URL: since
//     Akmal's request of 2026-12-25 the calendar opens from inside
//     the booking page.
//   - Calendar button: consulting.html has exactly one element with
//     data-cta="booking", a link whose href is BOOKING_URL. No other page may
//     have one (Akmal, 2026-12-25: "dalam tu baru button ke google calendar").
//   - No other call to action: any other element with a data-cta attribute
//     fails, and so does any other link to BOOKING_URL or to consulting.html
//     that is styled or marked as a button (its class contains "button",
//     "btn" or "cta", or its role is "button"). Plain text links to
//     consulting.html in the header and footer pass, because the footer must
//     list every Core_Page (Requirement 4.5). The email link passes.
//   - Scope: Core_Pages (isCorePage) get every rule, 404.html included,
//     because design.md ("404 template") gives it the Primary_CTA
//     (Requirement 4.10). Utility pages that are not frozen (today only the
//     book/ redirect) get the booking-reference rule only, so book/ may
//     reference only BOOKING_URL; they are reported as exempt from the other
//     rules. Frozen pages are exempt and reported.
//
// Choices the spec leaves open, stated here:
//   - Text means every text node outside script, style and template,
//     <title> included, read one node at a time so text from neighbouring
//     elements never fuses into one false address. alt values count as
//     visible text for emails, as in lib/html.js visibleText().
//   - Inline scripts that are not JSON-LD are searched for booking
//     references (book/ redirects through location.replace), not for emails.
//     A JSON-LD block that does not parse is searched as raw text; the
//     metadata audit reports the parse error.
//   - A booking-host match without a scheme and without a path (for example
//     "cal.com" in prose, or "calendar.app.google" naming the service) is not
//     a reference. A scheme-less match with a path, such as link text
//     "calendar.app.google/xdUFWLS56EgWv47c6", is compared as https://...
//     Trailing sentence punctuation is dropped from a match.
//   - The primary CTA's text is visibleText() of the marked element, so an
//     icon glyph inside it is part of the label and fails. The marked
//     element must be the link itself; a wrapper with no href fails.
//   - A CTA href to consulting.html may be relative, extensionless
//     (consulting), carry a fragment, or be an absolute SITE_ORIGIN URL,
//     which 404.html uses. Whether consulting.html exists in dist/ is left
//     to the link audit.
//   - Each wrong booking reference or email is reported once per page, at
//     its first place, with the number of places in the message.
//   - A page listed in the manifest but missing from dist/ gives one
//     missing-page violation.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  BOOKING_URL,
  BUSINESS_EMAIL,
  isCorePage,
  pages as manifestPages,
  PRIMARY_CTA_LABEL,
  SITE_ORIGIN,
} from '../site.manifest.js';
import { normalizeWhitespace, parseDocument, visibleText } from './lib/html.js';
import { resolveUrl } from './lib/resolve.js';

export const RULES = Object.freeze({
  BOOKING_REFERENCE: 'booking-reference', // Requirements 4.1, 13.8, 13.9
  EMAIL: 'email', // Requirements 4.9, 13.8
  PRIMARY_CTA_COUNT: 'primary-cta-count', // Requirements 4.1, 4.10
  PRIMARY_CTA_LABEL: 'primary-cta-label', // Requirement 4.1
  PRIMARY_CTA_DESTINATION: 'primary-cta-destination', // Requirements 4.1, 4.7
  BOOKING_CTA: 'booking-cta', // Akmal, 2026-12-25
  OTHER_CTA: 'other-cta', // Requirement 4.9
  MISSING_PAGE: 'missing-page',
});

export const BOOKING_HOSTS = Object.freeze(['calendar.app.google', 'calendar.google.com', 'cal.com', 'calendly.com']);
export const CONSULTING_PAGE = 'consulting.html';
export const JSONLD_TYPE = 'application/ld+json';
export const BUTTON_CLASS_PARTS = Object.freeze(['button', 'btn', 'cta']);

const SKIP_TEXT = new Set(['script', 'style', 'template']);
const CONSULTING_FILES = new Set([CONSULTING_PAGE]);
const TRAILING_PUNCTUATION = /[.,;:!?)\]}]+$/;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const HOSTS = BOOKING_HOSTS.map(escapeRegex).join('|');
// Optional scheme, optional subdomains, a booking host, then the rest of the
// URL up to whitespace, a quote, an angle bracket, a backslash or a backtick.
const BOOKING_PATTERN = new RegExp(
  `(?<![A-Za-z0-9.@-])((?:https?:)?//)?((?:[A-Za-z0-9-]+\\.)*(?:${HOSTS}))(?![A-Za-z0-9-])([^\\s"'<>\\\\\`]*)`,
  'gi',
);
const EMAIL_PATTERN = /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}(?![A-Za-z0-9-])/g;

function finding(element, value, message) {
  return { element, value, message };
}

// ---------------------------------------------------------------------------
// Collecting strings

function tagOf(node) {
  return (node.localName ?? '').toLowerCase();
}

function jsonLdStrings(value, path, out) {
  if (typeof value === 'string') out.push({ path, text: value });
  else if (Array.isArray(value)) value.forEach((item, i) => jsonLdStrings(item, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) jsonLdStrings(item, path ? `${path}.${key}` : key, out);
  }
  return out;
}

function walkText(node, out) {
  for (const child of node.childNodes ?? []) {
    if (child.nodeType === 3) {
      const text = child.data ?? child.nodeValue ?? '';
      if (text.trim() !== '') out.push({ element: `text in <${tagOf(node)}>`, text, kind: 'text' });
    } else if (child.nodeType === 1 && !SKIP_TEXT.has(tagOf(child))) {
      walkText(child, out);
    }
  }
}

// Every string on a page that can carry a booking reference or an email:
// [{ element, text, kind, name? }]. kind is 'attribute' (name is the
// attribute), 'text', 'json-ld' or 'script'. See the header for what each
// covers.
export function collectStrings(document) {
  const out = [];
  for (const node of document.querySelectorAll('*')) {
    const tag = tagOf(node);
    for (const name of node.getAttributeNames()) {
      out.push({ element: `<${tag} ${name}>`, text: node.getAttribute(name) ?? '', kind: 'attribute', name });
    }
  }
  if (document.documentElement) walkText(document.documentElement, out);
  let block = 0;
  for (const script of document.querySelectorAll('script')) {
    const text = script.textContent ?? '';
    if (normalizeWhitespace(script.getAttribute('type') ?? '').toLowerCase() !== JSONLD_TYPE) {
      if (text.trim() !== '') out.push({ element: '<script>', text, kind: 'script' });
      continue;
    }
    const element = `ld+json[${block}]`;
    block += 1;
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      out.push({ element, text, kind: 'json-ld' });
      continue;
    }
    for (const leaf of jsonLdStrings(parsed, '', [])) {
      out.push({ element: leaf.path ? `${element} ${leaf.path}` : element, text: leaf.text, kind: 'json-ld' });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rule: booking-reference (Property 8)

// The booking references in a string: [{ raw, url }]. url is the reference
// with https: added when it has no scheme; matches that are only a host name
// (no scheme, no path) are skipped.
export function bookingReferences(text) {
  const refs = [];
  for (const match of String(text ?? '').matchAll(BOOKING_PATTERN)) {
    const scheme = match[1] ?? '';
    const path = (match[3] ?? '').replace(TRAILING_PUNCTUATION, '');
    if (scheme === '' && (path === '' || path === '/')) continue;
    const raw = `${scheme}${match[2]}${path}`;
    let url = raw;
    if (scheme === '') url = `https://${raw}`;
    else if (scheme === '//') url = `https:${raw}`;
    refs.push({ raw, url });
  }
  return refs;
}

// Returns a message when a booking reference is not the Booking_URL, or null.
export function bookingReferenceReason(url, bookingUrl = BOOKING_URL) {
  return url === bookingUrl ? null : `booking reference is not the Booking_URL ${bookingUrl}`;
}

// Groups findings by value: one finding per distinct value, at its first place.
function onePerValue(items, keyOf) {
  const groups = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!groups.has(key)) groups.set(key, { first: item, count: 0 });
    groups.get(key).count += 1;
  }
  return [...groups.values()].map(({ first, count }) =>
    count > 1 ? { ...first, message: `${first.message} (${count} places)` } : first,
  );
}

// Findings for every booking reference on the page that is not the Booking_URL.
export function bookingFindings(document, { bookingUrl = BOOKING_URL } = {}) {
  const wrong = [];
  for (const source of collectStrings(document)) {
    for (const ref of bookingReferences(source.text)) {
      const reason = bookingReferenceReason(ref.url, bookingUrl);
      if (reason) wrong.push({ ...finding(source.element, ref.raw, reason), key: ref.url });
    }
  }
  return onePerValue(wrong, (item) => item.key).map(({ key, ...rest }) => rest);
}

// ---------------------------------------------------------------------------
// Rule: email (Property 8)

// The email-shaped strings in a text.
export function emailAddresses(text) {
  return [...String(text ?? '').matchAll(EMAIL_PATTERN)].map((match) => match[0]);
}

// The addresses of a mailto: href, with the query dropped and percent-encoding
// decoded; '' stands for a mailto: with no address. Returns null when the href
// is not a mailto: link.
export function mailtoAddresses(href) {
  const value = String(href ?? '').trim();
  if (!/^mailto:/i.test(value)) return null;
  let list = value.slice('mailto:'.length);
  const query = list.indexOf('?');
  if (query !== -1) list = list.slice(0, query);
  try {
    list = decodeURIComponent(list);
  } catch {
    // keep the encoded text
  }
  return list.split(',').map((address) => address.trim());
}

// Returns a message when an address is not the Business_Email, or null.
export function emailReason(address, email = BUSINESS_EMAIL) {
  if (address === '') return 'mailto: link has no address';
  return address.toLowerCase() === email.toLowerCase() ? null : `email is not the Business_Email ${email}`;
}

// Findings for every mailto: address and every email in visible text or
// JSON-LD that is not the Business_Email.
export function emailFindings(document, { email = BUSINESS_EMAIL } = {}) {
  const wrong = [];
  const add = (element, address) => {
    const reason = emailReason(address, email);
    if (reason) wrong.push(finding(element, address, reason));
  };
  for (const source of collectStrings(document)) {
    if (source.kind === 'attribute' && source.name === 'href') {
      for (const address of mailtoAddresses(source.text) ?? []) add(source.element, address);
    } else if (source.kind === 'text' || source.kind === 'json-ld' || (source.kind === 'attribute' && source.name === 'alt')) {
      for (const address of emailAddresses(source.text)) add(source.element, address);
    }
  }
  return onePerValue(wrong, (item) => item.value.toLowerCase());
}

// ---------------------------------------------------------------------------
// Rules: primary-cta-count, primary-cta-label, primary-cta-destination

function ctaValue(node) {
  return normalizeWhitespace(node.getAttribute('data-cta') ?? '').toLowerCase();
}

// Every element with data-cta="primary", in document order.
export function primaryCtaElements(document) {
  return [...document.querySelectorAll('[data-cta]')].filter((node) => ctaValue(node) === 'primary');
}

// Returns a message unless there is exactly one primary CTA, or null.
export function ctaCountReason(count) {
  if (count === 1) return null;
  if (count === 0) return 'no element with data-cta="primary"; every page needs the Primary_CTA once';
  return `${count} elements with data-cta="primary"; expected exactly one`;
}

// Returns a message when the CTA text is not the Primary_CTA label, or null.
export function ctaLabelReason(text, label = PRIMARY_CTA_LABEL) {
  return normalizeWhitespace(text ?? '') === label ? null : `Primary_CTA label must be "${label}"`;
}

// Where an href leads for this audit: 'booking' for the Booking_URL,
// 'consulting' for a link that resolves to consulting.html, a "#section" link
// on that page included, otherwise null.
export function bookingDestination(href, { outPath = '', siteOrigin = SITE_ORIGIN, bookingUrl = BOOKING_URL } = {}) {
  const value = String(href ?? '').trim();
  if (value === bookingUrl) return 'booking';
  if (/^#./.test(value)) return outPath === CONSULTING_PAGE ? 'consulting' : null;
  const resolved = resolveUrl(value, { fromOutPath: outPath, files: CONSULTING_FILES, siteOrigin });
  return resolved.kind === 'internal' && resolved.target === CONSULTING_PAGE ? 'consulting' : null;
}

// Returns a message when the CTA href does not lead to consulting.html, or
// null. href is null when the element has no href.
export function ctaDestinationReason(href, options = {}) {
  if (href === null || href === undefined) return 'Primary_CTA has no href; put data-cta="primary" on the link itself';
  return bookingDestination(href, options) === 'consulting' ? null : 'Primary_CTA must link to consulting.html, where the calendar button is';
}

export function primaryCtaFindings(document, { outPath = '', siteOrigin = SITE_ORIGIN, bookingUrl = BOOKING_URL, label = PRIMARY_CTA_LABEL } = {}) {
  const elements = primaryCtaElements(document);
  const out = { count: [], label: [], destination: [] };
  const countReason = ctaCountReason(elements.length);
  if (countReason) out.count.push(finding('[data-cta=primary]', String(elements.length), countReason));
  for (const node of elements) {
    const element = `<${tagOf(node)} data-cta=primary>`;
    const text = visibleText(node);
    const labelReason = ctaLabelReason(text, label);
    if (labelReason) out.label.push(finding(element, text, labelReason));
    const href = node.hasAttribute('href') ? node.getAttribute('href') : null;
    const destinationReason = ctaDestinationReason(href, { outPath, siteOrigin, bookingUrl });
    if (destinationReason) out.destination.push(finding(element, href ?? '', destinationReason));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rule: booking-cta

// Findings for the calendar button: once on consulting.html, a link to the
// Booking_URL, and on no other page.
export function bookingCtaFindings(document, { outPath = '', bookingUrl = BOOKING_URL } = {}) {
  const nodes = [...document.querySelectorAll('[data-cta]')].filter((node) => ctaValue(node) === 'booking');
  const expected = outPath === CONSULTING_PAGE ? 1 : 0;
  const out = [];
  if (nodes.length !== expected) {
    const where = expected === 1 ? `${CONSULTING_PAGE} needs exactly one` : `only ${CONSULTING_PAGE} may have one`;
    out.push(finding('[data-cta=booking]', String(nodes.length), `calendar button: ${where}`));
  }
  for (const node of nodes) {
    if (tagOf(node) === 'a' && node.getAttribute('href') === bookingUrl) continue;
    out.push(finding(`<${tagOf(node)} data-cta=booking>`, node.getAttribute('href') ?? '', `calendar button must be a link to ${bookingUrl}`));
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rule: other-cta

// True when an element is styled or marked as a button: its class contains
// button, btn or cta (case-insensitive), or its role is button.
export function isButtonStyled(node) {
  const className = (node.getAttribute('class') ?? '').toLowerCase();
  if (BUTTON_CLASS_PARTS.some((part) => className.includes(part))) return true;
  return normalizeWhitespace(node.getAttribute('role') ?? '').toLowerCase().split(' ').includes('button');
}

// Findings for every call to action other than the Primary_CTA and the
// calendar button: any element whose data-cta is neither, and any button-styled link without
// data-cta that leads to the Booking_URL or consulting.html.
export function otherCtaFindings(document, { outPath = '', siteOrigin = SITE_ORIGIN, bookingUrl = BOOKING_URL } = {}) {
  const out = [];
  for (const node of document.querySelectorAll('[data-cta]')) {
    if (['primary', 'booking'].includes(ctaValue(node))) continue;
    out.push(finding(`<${tagOf(node)} data-cta>`, node.getAttribute('data-cta') ?? '', 'only the Primary_CTA and the calendar button may carry data-cta'));
  }
  for (const node of document.querySelectorAll('a[href]')) {
    if (node.hasAttribute('data-cta') || !isButtonStyled(node)) continue;
    const destination = bookingDestination(node.getAttribute('href'), { outPath, siteOrigin, bookingUrl });
    if (destination === null) continue;
    const where = destination === 'booking' ? 'the Booking_URL' : 'consulting.html';
    out.push(finding('<a class>', visibleText(node) || node.getAttribute('href'), `button-styled link to ${where} competes with the Primary_CTA`));
  }
  return out;
}

// ---------------------------------------------------------------------------
// One page

// Applies the rules to one parsed page and returns its violations.
// options: { outPath, siteOrigin, scope, bookingUrl, email, label }. scope
// 'core' applies every rule; 'booking' applies the booking-reference rule only.
export function checkDocument(document, options = {}) {
  const { outPath = '', scope = 'core' } = options;
  const violations = [];
  const add = (rule, items) => {
    for (const item of items) violations.push({ page: outPath, ...item, rule });
  };
  add(RULES.BOOKING_REFERENCE, bookingFindings(document, options));
  if (scope !== 'core') return violations;
  add(RULES.EMAIL, emailFindings(document, options));
  const cta = primaryCtaFindings(document, options);
  add(RULES.PRIMARY_CTA_COUNT, cta.count);
  add(RULES.PRIMARY_CTA_LABEL, cta.label);
  add(RULES.PRIMARY_CTA_DESTINATION, cta.destination);
  add(RULES.BOOKING_CTA, bookingCtaFindings(document, options));
  add(RULES.OTHER_CTA, otherCtaFindings(document, options));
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
//   log          where the per-rule counts go, default console.log
// files is accepted and unused. Returns { violations, exempt }.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, siteOrigin = SITE_ORIGIN, log = console.log } = context;
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);

  const violations = [];
  const exempt = [];
  for (const page of pages) {
    if (frozenPages.includes(page.outPath)) {
      exempt.push({ page: page.outPath, reason: 'frozen, content unchanged per Requirement 13.3' });
      continue;
    }
    const scope = isCorePage(page) ? 'core' : 'booking';
    if (scope !== 'core') {
      exempt.push({ page: page.outPath, reason: `${page.group} page; booking-reference rule only, no email or CTA rules` });
    }
    const path = join(distDir, page.outPath);
    if (!existsSync(path)) {
      violations.push({ page: page.outPath, element: 'file', value: '', message: `${path} does not exist`, rule: RULES.MISSING_PAGE });
      continue;
    }
    violations.push(...checkPage(readFileSync(path, 'utf8'), { outPath: page.outPath, siteOrigin, scope }));
  }

  const counts = countByRule(violations);
  log(`  booking per rule: ${Object.entries(counts).map(([rule, count]) => `${rule} ${count}`).join(', ')}`);
  return { violations, exempt };
}
