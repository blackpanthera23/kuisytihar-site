// Unit tests for audits/booking.js (Requirements 4.1, 4.7, 4.9, 13.8, 13.9).
// Each rule has a passing and a failing fixture. The property test for
// Property 8 is the optional task 8.5.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import {
  bookingDestination,
  bookingReferences,
  checkPage,
  countByRule,
  emailAddresses,
  isButtonStyled,
  mailtoAddresses,
  RULES,
  run,
} from '../booking.js';
import { parseDocument } from '../lib/html.js';
import { BOOKING_URL, BUSINESS_EMAIL, PRIMARY_CTA_LABEL } from '../../site.manifest.js';

const ORIGIN = 'https://kuisytihar.com';
const CTA = `<a class="button" data-cta="primary" href="consulting.html">${PRIMARY_CTA_LABEL}</a>`;
const CALENDAR = `<a class="button" data-cta="booking" href="${BOOKING_URL}">Pilih masa di Google Calendar</a>`;
const MAIL = `<a href="mailto:${BUSINESS_EMAIL}?subject=Sesi">${BUSINESS_EMAIL}</a>`;

function page(body, head = '') {
  return `<!doctype html><html lang="ms"><head><title>t</title>${head}</head><body>${body}</body></html>`;
}
function ldJson(value) {
  return `<script type="application/ld+json">${JSON.stringify(value)}</script>`;
}
function rulesOf(html, options = {}) {
  return checkPage(html, { outPath: 'index.html', siteOrigin: ORIGIN, ...options }).map((v) => v.rule);
}

describe('a page that follows every rule', () => {
  test('gives no violations', () => {
    const potentialAction = { '@type': 'ReserveAction', target: BOOKING_URL };
    const body = `<header>${CTA}<a href="consulting.html">Konsultasi</a></header>
      <p>Kalendar: calendar.app.google/xdUFWLS56EgWv47c6. Emel ${BUSINESS_EMAIL.toUpperCase()}.</p>
      <footer><a href="${BOOKING_URL}">Kalendar tempahan</a>${MAIL}</footer>`;
    expect(rulesOf(page(body, ldJson({ '@type': 'Organization', email: BUSINESS_EMAIL, potentialAction })))).toEqual([]);
  });
});

describe('booking-reference', () => {
  test('finds scheduling links with or without a scheme, and skips a bare host name', () => {
    expect(bookingReferences('see https://calendly.com/akmal/30min, or cal.com.').map((r) => r.url)).toEqual([
      'https://calendly.com/akmal/30min',
    ]);
    expect(bookingReferences('calendar.app.google/abc).').map((r) => r.url)).toEqual(['https://calendar.app.google/abc']);
    expect(bookingReferences('local.com/x and user@cal.com')).toEqual([]);
  });

  test('passes the Booking_URL in an href, text and a JSON-LD potentialAction', () => {
    const html = page(`${CTA}<p>${BOOKING_URL}</p>`, ldJson({ potentialAction: { target: { urlTemplate: BOOKING_URL } } }));
    expect(rulesOf(html)).not.toContain(RULES.BOOKING_REFERENCE);
  });

  test('fails a query, a stale ID, another scheduler and a stale JSON-LD target, once per value', () => {
    const stale = 'https://calendar.app.google/OLD';
    const body = `${CTA}<a href="${BOOKING_URL}?gv=true">a</a><a href="${stale}">${stale}</a><a href="https://cal.com/akmal">b</a>`;
    const html = page(body, ldJson({ potentialAction: { target: 'https://calendar.app.google/OLDER' } }));
    const found = checkPage(html, { outPath: 'index.html', siteOrigin: ORIGIN }).filter((v) => v.rule === RULES.BOOKING_REFERENCE);
    expect(found.map((v) => v.value)).toEqual([`${BOOKING_URL}?gv=true`, stale, 'https://cal.com/akmal', 'https://calendar.app.google/OLDER']);
    expect(found[1].message).toMatch(/\(2 places\)/);
    expect(found[3].element).toBe('ld+json[0] potentialAction.target');
  });

  test('checks the meta refresh and location.replace on the book/ redirect, and only that rule', () => {
    const ok = page(`<a href="${BOOKING_URL}">x</a><script>location.replace('${BOOKING_URL}')</script>`, `<meta http-equiv="refresh" content="0; url=${BOOKING_URL}">`);
    expect(rulesOf(ok, { outPath: 'book/index.html', scope: 'booking' })).toEqual([]);
    const bad = page(`<script>location.replace('https://calendar.app.google/OLD')</script>`, '<meta http-equiv="refresh" content="0; url=https://calendar.app.google/OLD">');
    expect(rulesOf(bad, { outPath: 'book/index.html', scope: 'booking' })).toEqual([RULES.BOOKING_REFERENCE]);
  });
});

describe('email', () => {
  test('reads mailto addresses without the query and finds emails in text', () => {
    expect(mailtoAddresses('mailto:A@b.com,c@d.com?subject=x')).toEqual(['A@b.com', 'c@d.com']);
    expect(mailtoAddresses('https://x.com')).toBeNull();
    expect(emailAddresses('Emel akmal@kuisytihar.com. Atau ops@kdh.my')).toEqual(['akmal@kuisytihar.com', 'ops@kdh.my']);
  });

  test('passes the Business_Email in any case, with a mailto query', () => {
    expect(rulesOf(page(`${CTA}${MAIL}<p>Akmal@KuisyTihar.com</p>`))).not.toContain(RULES.EMAIL);
  });

  test('fails another address in a mailto, in text and in JSON-LD, and an empty mailto', () => {
    const html = page(`${CTA}<a href="mailto:hello@kuisytihar.com">x</a><p>info@kdh.my</p><a href="mailto:?subject=x">y</a>`, ldJson({ email: 'akmal@gmail.com' }));
    const found = checkPage(html, { outPath: 'index.html', siteOrigin: ORIGIN }).filter((v) => v.rule === RULES.EMAIL);
    expect(found.map((v) => v.value)).toEqual(['hello@kuisytihar.com', '', 'info@kdh.my', 'akmal@gmail.com']);
  });
});

describe('primary-cta-count', () => {
  test('passes exactly one data-cta="primary"', () => {
    expect(rulesOf(page(CTA))).not.toContain(RULES.PRIMARY_CTA_COUNT);
  });

  test('fails none and two', () => {
    expect(rulesOf(page('<p>x</p>'))).toEqual([RULES.PRIMARY_CTA_COUNT]);
    expect(rulesOf(page(`${CTA}${CTA}`))).toEqual([RULES.PRIMARY_CTA_COUNT]);
  });
});

describe('primary-cta-label', () => {
  test('passes the label with extra whitespace', () => {
    expect(rulesOf(page(`<a data-cta="primary" href="consulting.html">\n  Tempah   sesi 30 minit </a>`))).toEqual([]);
  });

  test('fails other wording and an added glyph', () => {
    expect(rulesOf(page(`<a data-cta="primary" href="consulting.html">Hubungi saya</a>`))).toEqual([RULES.PRIMARY_CTA_LABEL]);
    expect(rulesOf(page(`<a data-cta="primary" href="consulting.html">${PRIMARY_CTA_LABEL} <span aria-hidden="true">→</span></a>`))).toEqual([
      RULES.PRIMARY_CTA_LABEL,
    ]);
  });
});

describe('primary-cta-destination', () => {
  test('resolves relative, extensionless, fragment and absolute links to consulting.html', () => {
    const at = (href, outPath = 'index.html') => bookingDestination(href, { outPath, siteOrigin: ORIGIN });
    expect(at(BOOKING_URL)).toBe('booking');
    expect(at('consulting.html')).toBe('consulting');
    expect(at('consulting#tempah')).toBe('consulting');
    expect(at('../consulting.html', 'book/index.html')).toBe('consulting');
    expect(at(`${ORIGIN}/consulting.html`, '404.html')).toBe('consulting');
    expect(at('consulting/')).toBeNull();
    expect(at('portfolio.html')).toBeNull();
    expect(at('#tempah', 'consulting.html')).toBe('consulting');
    expect(at('#tempah')).toBeNull();
  });

  test('passes a link to consulting.html', () => {
    expect(rulesOf(page(`<a data-cta="primary" href="consulting.html">${PRIMARY_CTA_LABEL}</a>`))).toEqual([]);
  });

  test('fails a link straight to the calendar', () => {
    expect(rulesOf(page(`<a data-cta="primary" href="${BOOKING_URL}">${PRIMARY_CTA_LABEL}</a>`))).toEqual([RULES.PRIMARY_CTA_DESTINATION]);
  });

  test('fails another page, the book/ short link and a wrapper with no href', () => {
    expect(rulesOf(page(`<a data-cta="primary" href="portfolio.html">${PRIMARY_CTA_LABEL}</a>`))).toEqual([RULES.PRIMARY_CTA_DESTINATION]);
    expect(rulesOf(page(`<a data-cta="primary" href="book/">${PRIMARY_CTA_LABEL}</a>`))).toEqual([RULES.PRIMARY_CTA_DESTINATION]);
    expect(rulesOf(page(`<div data-cta="primary"><a href="${BOOKING_URL}">${PRIMARY_CTA_LABEL}</a></div>`))).toEqual([
      RULES.PRIMARY_CTA_DESTINATION,
    ]);
  });
});

describe('booking-cta', () => {
  const session = { outPath: 'consulting.html' };

  test('passes one calendar button on consulting.html, and none elsewhere', () => {
    expect(rulesOf(page(`${CTA}${CALENDAR}`), session)).toEqual([]);
    expect(rulesOf(page(CTA))).toEqual([]);
  });

  test('fails none or two on consulting.html, one on another page, and a wrong target', () => {
    expect(rulesOf(page(CTA), session)).toEqual([RULES.BOOKING_CTA]);
    expect(rulesOf(page(`${CTA}${CALENDAR}${CALENDAR}`), session)).toEqual([RULES.BOOKING_CTA]);
    expect(rulesOf(page(`${CTA}${CALENDAR}`))).toEqual([RULES.BOOKING_CTA]);
    expect(rulesOf(page(`${CTA}<a data-cta="booking" href="book/">x</a>`), session)).toEqual([RULES.BOOKING_CTA]);
  });
});

describe('other-cta', () => {
  test('detects button styling by class or role', () => {
    const node = (attrs) => parseDocument(page(`<a ${attrs} href="x">x</a>`)).querySelector('a');
    expect(isButtonStyled(node('class="nav-CTA"'))).toBe(true);
    expect(isButtonStyled(node('class="btn-ghost"'))).toBe(true);
    expect(isButtonStyled(node('role="button"'))).toBe(true);
    expect(isButtonStyled(node('class="nav-link"'))).toBe(false);
  });

  test('passes plain nav and footer links, a plain booking link and a button-styled email link', () => {
    const body = `${CTA}<nav><a class="nav-link" href="consulting.html">Konsultasi</a></nav>
      <footer><a href="${BOOKING_URL}">Kalendar</a><a class="button" href="mailto:${BUSINESS_EMAIL}">Emel</a><a class="btn" href="portfolio.html">Portfolio</a></footer>`;
    expect(rulesOf(page(body))).toEqual([]);
  });

  test('fails a second data-cta and button-styled links to the Booking_URL or consulting.html', () => {
    const body = `${CTA}<a data-cta="secondary" href="portfolio.html">Lihat</a>
      <a class="btn" href="${BOOKING_URL}">Buka kalendar</a><a role="button" href="consulting.html">Konsultasi</a>`;
    const found = checkPage(page(body), { outPath: 'index.html', siteOrigin: ORIGIN }).filter((v) => v.rule === RULES.OTHER_CTA);
    expect(found.map((v) => v.value)).toEqual(['secondary', 'Buka kalendar', 'Konsultasi']);
  });
});

describe('run', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  function write(path, html) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), html);
  }

  test('scopes rules by page group, reports exempt pages and counts per rule', () => {
    dir = mkdtempSync(join(tmpdir(), 'booking-'));
    write('index.html', page(`${CTA}${MAIL}`));
    write('404.html', page(`<a href="${ORIGIN}/">Utama</a>`));
    write('book/index.html', page(`<a href="${BOOKING_URL}">Kalendar</a>`));
    write('frozen.html', page('<a href="https://cal.com/x">x</a>'));
    const pages = [
      { outPath: 'index.html', group: 'core', frozen: false },
      { outPath: '404.html', group: 'core', frozen: false },
      { outPath: 'consulting.html', group: 'core', frozen: false },
      { outPath: 'book/index.html', group: 'utility', frozen: false },
      { outPath: 'frozen.html', group: 'utility', frozen: true },
    ];
    const lines = [];
    const result = run({ distDir: dir, pages, siteOrigin: ORIGIN, log: (line) => lines.push(line) });
    expect(result.violations.map((v) => `${v.page} ${v.rule}`)).toEqual(['404.html primary-cta-count', 'consulting.html missing-page']);
    expect(result.exempt.map((e) => e.page)).toEqual(['book/index.html', 'frozen.html']);
    expect(countByRule(result.violations)).toMatchObject({ [RULES.PRIMARY_CTA_COUNT]: 1, [RULES.MISSING_PAGE]: 1, [RULES.EMAIL]: 0 });
    expect(lines[0]).toMatch(/^ {2}booking per rule: booking-reference 0, email 0, primary-cta-count 1/);
  });
});
