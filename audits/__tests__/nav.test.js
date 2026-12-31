// Unit tests for audits/nav.js (Requirements 4.4, 4.5, 5.4, 16.2).
// Passing fixtures are pages rendered through the real partials with real
// manifest records (build/partials.js); each failing fixture changes one
// thing in such a page.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import {
  checkDocument,
  countByRule,
  footerPages,
  layoutSignature,
  layoutSignatures,
  RULES,
  run,
  structureFindings,
} from '../nav.js';
import { parseDocument } from '../lib/html.js';
import { loadPartials, pageContext, renderPage } from '../../build/partials.js';
import { BOOKING_URL, BUSINESS_EMAIL, isCorePage, pages, SITE_ORIGIN } from '../../site.manifest.js';

const FIXTURE = `<!doctype html>
<html lang="{{page.lang}}">
<head>{{> head-meta }}</head>
<body>
  {{> header }}
  <main id="main"><h1>Ujian</h1></main>
  {{> footer }}
</body>
</html>
`;

const partials = loadPartials();
const FILES = new Set(pages.map((page) => page.outPath));
const CORE = pages.filter(isCorePage);
const byId = (id) => pages.find((page) => page.id === id);
const rendered = (id) => renderPage(FIXTURE, pageContext(byId(id), pages), partials);
const doc = (id = 'portfolio') => parseDocument(rendered(id));
const check = (document, id = 'portfolio') =>
  checkDocument(document, { outPath: byId(id).outPath, page: byId(id), pages, files: FILES, siteOrigin: SITE_ORIGIN });
const rulesOf = (document, id) => check(document, id).map((v) => v.rule);
const header = (document) => document.querySelector('[data-partial="header"]');
const footer = (document) => document.querySelector('[data-partial="footer"]');
const navList = (document) => header(document).querySelector('nav ul');

function addLink(parent, href, text = 'x') {
  const a = parent.ownerDocument.createElement('a');
  a.setAttribute('href', href);
  a.textContent = text;
  parent.appendChild(a);
  return a;
}

describe('pages rendered through the real partials', () => {
  test.each(CORE.map((page) => page.id))('%s passes every rule', (id) => {
    expect(check(doc(id), id)).toEqual([]);
  });

  test('the footer must reach every Core_Page except 404.html', () => {
    expect(footerPages(pages).map((page) => page.outPath)).toEqual(
      CORE.filter((page) => page.outPath !== '404.html').map((page) => page.outPath),
    );
  });
});

describe('shared-layout', () => {
  test('an old page without the partial markers fails once per part and gets no other rule', () => {
    const old = parseDocument('<html><body><header><a href="index.html">K</a></header><footer>f</footer></body></html>');
    const violations = check(old);
    expect(violations.map((v) => v.rule)).toEqual([RULES.SHARED_LAYOUT, RULES.SHARED_LAYOUT]);
    expect(violations[0].message).toContain('page does not use the shared header');
    expect(violations[1].message).toContain('page does not use the shared footer');
  });

  test('a second header root fails', () => {
    const document = doc();
    document.body.appendChild(header(document).cloneNode(true));
    expect(rulesOf(document)).toContain(RULES.SHARED_LAYOUT);
  });
});

describe('header rules', () => {
  test('a missing logo link fails', () => {
    const document = doc();
    header(document).querySelector('a.wordmark').remove();
    expect(rulesOf(document)).toEqual([RULES.LOGO_LINK]);
  });

  test('a logo link to another page fails', () => {
    const document = doc();
    header(document).querySelector('a.wordmark').setAttribute('href', 'about.html');
    expect(rulesOf(document)).toEqual([RULES.LOGO_LINK]);
  });

  test('a second link outside the nav fails', () => {
    const document = doc();
    addLink(header(document), 'facts.html');
    expect(rulesOf(document)).toEqual([RULES.LOGO_LINK]);
  });

  test('six nav links fail and five pass', () => {
    const document = doc();
    const list = navList(document);
    const count = list.querySelectorAll('a').length;
    for (let i = count; i < 5; i += 1) addLink(list, 'facts.html');
    expect(rulesOf(document)).toEqual([]);
    addLink(list, 'changelog.html');
    const violations = check(document);
    expect(violations.map((v) => v.rule)).toEqual([RULES.NAV_LINK_COUNT]);
    expect(violations[0].value).toBe('6');
  });

  test('no Primary_CTA or two fail', () => {
    const none = doc();
    header(none).querySelector('[data-cta="primary"]').remove();
    expect(rulesOf(none)).toEqual([RULES.HEADER_CTA]);

    const two = doc();
    const cta = header(two).querySelector('[data-cta="primary"]');
    cta.parentNode.appendChild(cta.cloneNode(true));
    expect(rulesOf(two)).toEqual([RULES.HEADER_CTA]);
  });
});

describe('footer rules', () => {
  test('a missing Core_Page link fails with that page as the value', () => {
    const document = doc();
    footer(document).querySelector('a[href="facts.html"]').remove();
    const violations = check(document);
    expect(violations.map((v) => v.rule)).toEqual([RULES.FOOTER_PAGES]);
    expect(violations[0].value).toBe('facts.html');
  });

  test('an extensionless or absolute footer link still counts', () => {
    const document = doc();
    footer(document).querySelector('a[href="consulting.html"]').setAttribute('href', 'consulting');
    footer(document).querySelector('a[href="facts.html"]').setAttribute('href', `${SITE_ORIGIN}/facts.html`);
    expect(rulesOf(document)).toEqual([]);
  });

  test('the email link must be the Business_Email, in any case', () => {
    const upper = doc();
    footer(upper).querySelector('a[href^="mailto:"]').setAttribute('href', `mailto:${BUSINESS_EMAIL.toUpperCase()}`);
    expect(rulesOf(upper)).toEqual([]);

    const wrong = doc();
    footer(wrong).querySelector('a[href^="mailto:"]').setAttribute('href', 'mailto:someone@example.com');
    expect(rulesOf(wrong)).toEqual([RULES.FOOTER_EMAIL]);
  });

  test('the booking link must be exactly the Booking_URL', () => {
    const document = doc();
    footer(document).querySelector(`a[href="${BOOKING_URL}"]`).setAttribute('href', `${BOOKING_URL}?utm=footer`);
    expect(rulesOf(document)).toEqual([RULES.FOOTER_BOOKING]);
  });
});

describe('aria-current', () => {
  test('a header nav page whose own link lacks the mark fails', () => {
    const document = doc('portfolio');
    header(document).querySelector('[aria-current]').removeAttribute('aria-current');
    expect(rulesOf(document, 'portfolio')).toEqual([RULES.ARIA_CURRENT]);
  });

  test('the mark on the footer link of a header nav page fails', () => {
    const document = doc('portfolio');
    header(document).querySelector('[aria-current]').removeAttribute('aria-current');
    footer(document).querySelector('a[href="portfolio.html"]').setAttribute('aria-current', 'page');
    const messages = check(document, 'portfolio').map((v) => v.message);
    expect(messages).toHaveLength(2);
    expect(messages[0]).toContain("belongs only on this page's header nav link");
  });

  test('a second mark anywhere on the page fails', () => {
    const document = doc('facts');
    footer(document).querySelector('a[href="about.html"]').setAttribute('aria-current', 'page');
    expect(rulesOf(document, 'facts')).toEqual([RULES.ARIA_CURRENT]);
  });

  test('two links to the page that both carry the mark fail', () => {
    const document = doc('portfolio');
    // The nav is full at five links, so the second link takes another's place.
    navList(document).querySelector('a[href="about.html"]').remove();
    addLink(navList(document), 'portfolio.html').setAttribute('aria-current', 'page');
    const violations = check(document, 'portfolio');
    expect(violations.map((v) => v.rule)).toEqual([RULES.ARIA_CURRENT]);
    expect(violations[0].message).toContain('2 header nav links');
  });

  test('404.html carries no mark', () => {
    const document = doc('not-found');
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(0);
    footer(document).querySelector('a').setAttribute('aria-current', 'page');
    const violations = check(document, 'not-found');
    expect(violations.map((v) => v.rule)).toEqual([RULES.ARIA_CURRENT]);
    expect(violations[0].message).toContain('neither the header nav nor the footer');
  });
});

describe('layout-structure', () => {
  test('text, href values and aria-current do not change the signature', () => {
    const a = layoutSignatures(doc('portfolio'));
    const b = layoutSignatures(doc('about'));
    const c = layoutSignatures(doc('not-found'));
    expect(a.header).toEqual(b.header);
    expect(a.footer).toEqual(b.footer);
    expect(a.footer).toEqual(c.footer);
    expect(a.header[0]).toBe('header[class data-partial]');
  });

  test('the page that differs from the most common signature is reported', () => {
    const odd = doc('facts');
    const extra = odd.createElement('span');
    footer(odd).querySelector('ul').appendChild(extra);
    const entries = [
      { page: 'index.html', part: 'footer', signature: layoutSignatures(doc('home')).footer },
      { page: 'facts.html', part: 'footer', signature: layoutSignature(footer(odd)) },
      { page: 'about.html', part: 'footer', signature: layoutSignatures(doc('about')).footer },
    ];
    const violations = structureFindings(entries);
    expect(violations).toHaveLength(1);
    expect(violations[0]).toMatchObject({ page: 'facts.html', rule: RULES.LAYOUT_STRUCTURE, value: 'span' });
    expect(violations[0].message).toContain('2 of 3 pages');
  });

  test('one page alone has nothing to compare', () => {
    expect(structureFindings([{ page: 'index.html', part: 'header', signature: ['header'] }])).toEqual([]);
  });
});

describe('run', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  function writeSite(overrides = {}) {
    dir = mkdtempSync(join(tmpdir(), 'nav-audit-'));
    for (const page of CORE) {
      const html = page.id in overrides ? overrides[page.id] : rendered(page.id);
      if (html === null) continue;
      const path = join(dir, page.outPath);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, html);
    }
    return dir;
  }

  test('a site built from the partials passes; frozen pages and book/ are exempt', () => {
    const lines = [];
    const { violations, exempt } = run({ distDir: writeSite(), pages, siteOrigin: SITE_ORIGIN, log: (line) => lines.push(line) });
    expect(violations).toEqual([]);
    // The blog index and the articles are content pages; tests/blog.test.js
    // runs these same rules on them.
    const blog = pages.filter((page) => page.id === 'blog' || page.postSlug).map((page) => page.outPath);
    const frozen = ['bnm/index.html', 'book/index.html', 'klinik/index.html', 'klinik/privasi/index.html', 'oauth-callback.html', 'start-here.html'];
    // /poster and /video are content pages too, and are in the manifest only
    // while their lists have an item (tests/gallery.test.js).
    const galleries = pages.filter((page) => page.id === 'poster' || page.id === 'video').map((page) => page.outPath);
    // /semak is a content page with the shared header and footer. /branding is
    // one in its own look, with its own header and footer (tests/branding.test.js).
    expect(exempt.map((entry) => entry.page).sort()).toEqual([...frozen, 'branding.html', 'semak.html', ...blog, ...galleries].sort());
    expect(lines[0]).toContain('nav per rule: shared-layout 0');
  });

  test('an old page, a changed footer and a missing page are reported', () => {
    const facts = rendered('facts').replace('<ul class="footer-links">', '<ul class="footer-links" data-extra="1">');
    const distDir = writeSite({ home: '<html><body><h1>Lama</h1></body></html>', facts, privacy: null });
    const { violations } = run({ distDir, pages, siteOrigin: SITE_ORIGIN, log: () => {} });
    const counts = countByRule(violations);
    expect(counts[RULES.SHARED_LAYOUT]).toBe(2);
    expect(counts[RULES.MISSING_PAGE]).toBe(1);
    expect(counts[RULES.LAYOUT_STRUCTURE]).toBe(1);
    expect(violations.find((v) => v.rule === RULES.LAYOUT_STRUCTURE).page).toBe('facts.html');
    expect(violations.filter((v) => v.rule === RULES.SHARED_LAYOUT).every((v) => v.page === 'index.html')).toBe(true);
    expect(violations).toHaveLength(4);
  });
});
