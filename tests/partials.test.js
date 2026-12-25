// Partials step (task 9.1): renders a fixture page through build/partials.js
// with real manifest records and the real partials/ files.
import { describe, expect, test } from 'vitest';
import { parseHTML } from 'linkedom';
import {
  BOOKING_URL,
  BUSINESS_EMAIL,
  PRIMARY_CTA_LABEL,
  SITE_ORIGIN,
  pages,
  validateManifest,
} from '../site.manifest.js';
import { hrefFor, loadPartials, pageContext, partialsPlugin, renderPage } from '../build/partials.js';

// A page as tasks 15 to 17 will write it: its own body, shared head, header
// and footer.
const FIXTURE = `<!doctype html>
<html lang="{{page.lang}}">
<head>
  {{> head-meta }}
</head>
<body>
  {{> header }}
  <main id="main">
    <h1>Ujian</h1>
  </main>
  {{> footer }}
</body>
</html>
`;

const partials = loadPartials();
const byId = (id) => pages.find((page) => page.id === id);
const render = (id) => renderPage(FIXTURE, pageContext(byId(id), pages), partials);
const parse = (html) => parseHTML(html).document;
const hrefs = (nodes) => [...nodes].map((node) => node.getAttribute('href'));

describe('renderPage with a manifest record', () => {
  test('portfolio gets the head, header, nav, primary CTA and footer, with no token left', () => {
    const html = render('portfolio');
    expect(html).not.toMatch(/\{\{|\}\}/);
    const document = parse(html);

    expect(document.documentElement.getAttribute('lang')).toBe('ms');
    expect(document.querySelector('title').textContent).toBe(byId('portfolio').title);
    expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe(`${SITE_ORIGIN}/portfolio.html`);
    expect(document.querySelector('meta[property="og:url"]').getAttribute('content')).toBe(`${SITE_ORIGIN}/portfolio.html`);
    expect(document.querySelector('meta[name="robots"]')).toBeNull();

    for (const landmark of ['header', 'nav', 'main', 'footer']) {
      expect(document.querySelector(landmark), landmark).not.toBeNull();
    }
    // The markers audits/nav.js uses to find the shared header and footer.
    expect(document.querySelectorAll('[data-partial]')).toHaveLength(2);
    expect(document.querySelector('[data-partial="header"]')).toBe(document.querySelector('header'));
    expect(document.querySelector('[data-partial="footer"]')).toBe(document.querySelector('footer'));
    expect(document.querySelector('a[href], button').getAttribute('href')).toBe('#main');
    expect(document.querySelector('header a.wordmark').getAttribute('href')).toBe('index.html');
    expect(document.querySelector('button')).toBeNull();

    const navHrefs = hrefs(document.querySelectorAll('header nav ul a'));
    expect(navHrefs).toEqual(pages.filter((page) => page.inHeaderNav).map((page) => page.outPath));
    expect(navHrefs.length).toBeLessThanOrEqual(5);

    const current = document.querySelectorAll('[aria-current]');
    expect(current).toHaveLength(1);
    expect(current[0].getAttribute('aria-current')).toBe('page');
    expect(current[0].getAttribute('href')).toBe('portfolio.html');
    expect(current[0].closest('header nav')).not.toBeNull();

    const ctas = document.querySelectorAll('[data-cta]');
    expect(ctas).toHaveLength(1);
    expect(ctas[0].getAttribute('data-cta')).toBe('primary');
    expect(ctas[0].textContent.trim()).toBe(PRIMARY_CTA_LABEL);
    // Through the booking page, not straight to the calendar (Akmal, 2026-12-25).
    expect(ctas[0].getAttribute('href')).toBe('consulting.html');
    expect(ctas[0].hasAttribute('rel')).toBe(false);
    // Outside the collapsible nav so the mobile menu never hides it (Requirement 4.2).
    expect(ctas[0].closest('header')).not.toBeNull();
    expect(ctas[0].closest('nav')).toBeNull();
    expect(ctas[0].hasAttribute('data-first-view')).toBe(true);

    const footerHrefs = hrefs(document.querySelectorAll('footer ul a'));
    expect(footerHrefs).toEqual(pages.filter((page) => page.inFooter).map((page) => page.outPath));
    expect(document.querySelector(`footer a[href="mailto:${BUSINESS_EMAIL}"]`).textContent).toBe(BUSINESS_EMAIL);
    expect(document.querySelector(`footer a[href="${BOOKING_URL}"]`).getAttribute('rel')).toContain('noopener');
  });

  test('the Satah Ukur header and footer hold the same links, and the CTA is an in-page link on consulting', () => {
    const fixture = FIXTURE.replace('{{> header }}', '{{> ukur-header }}').replace('{{> footer }}', '{{> ukur-footer }}');
    const ukur = (id) => parse(renderPage(fixture, pageContext(byId(id), pages), partials));
    const lama = parse(render('portfolio'));
    const baru = ukur('portfolio');
    for (const pilih of ['header nav ul a', 'footer ul a']) {
      expect(hrefs(baru.querySelectorAll(pilih))).toEqual(hrefs(lama.querySelectorAll(pilih)));
    }
    const cta = (document) => document.querySelector('[data-cta="primary"]').getAttribute('href');
    expect(cta(baru)).toBe('consulting.html');
    expect(cta(ukur('consulting'))).toBe('#tempah');
    expect(baru.querySelector('.tagline').textContent).toBe('Diukur, bukan diagak.');
  });

  test('a page outside the header nav marks its footer link, once', () => {
    const document = parse(render('facts'));
    const current = document.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0].getAttribute('href')).toBe('facts.html');
    expect(current[0].closest('footer')).not.toBeNull();
  });

  test('an English page gets English labels and locale', () => {
    const document = parse(render('about'));
    expect(document.documentElement.getAttribute('lang')).toBe('en');
    expect(document.querySelector('a.skip-link').textContent).toBe('Skip to content');
    expect(document.querySelector('meta[property="og:locale"]').getAttribute('content')).toBe('en_MY');
  });

  test('internal links are relative on every templated page', () => {
    for (const page of pages.filter((p) => !p.frozen && p.outPath !== '404.html')) {
      for (const href of hrefs(parse(render(page.id)).querySelectorAll('a[href]'))) {
        if (/^(https:|mailto:|#)/.test(href)) continue;
        expect(href, `${page.id}: ${href}`).not.toMatch(/^\/|^[a-z]+:/i);
      }
    }
    expect(hrefFor(byId('book'), byId('portfolio'))).toBe('../portfolio.html');
    expect(hrefFor(byId('not-found'), byId('portfolio'))).toBe(`${SITE_ORIGIN}/portfolio.html`);
  });

  test('a variable missing from the context throws', () => {
    expect(() => renderPage('<p>{{page.missing}}</p>', pageContext(byId('home'), pages), partials)).toThrow();
  });
});

describe('partialsPlugin', () => {
  const plugin = partialsPlugin(pages);
  plugin.configResolved({ root: process.cwd() });
  const transform = (html, path) => plugin.transformIndexHtml.handler(html, { path, filename: path });

  test('renders exactly what renderPage renders', async () => {
    expect(plugin.transformIndexHtml.order).toBe('pre');
    expect(await transform(FIXTURE, '/portfolio.html')).toBe(render('portfolio'));
  });

  test('leaves frozen and unknown pages untouched', async () => {
    const source = '<p>{{> header }}</p>';
    expect(await transform(source, '/start-here.html')).toBe(source);
    expect(await transform(source, '/oauth-callback.html')).toBe(source);
    expect(await transform(source, '/variants/a-papan-tanda.html')).toBe(source);
  });

  test('a render error names the page', async () => {
    await expect(transform('<p>{{page.missing}}</p>', '/about.html')).rejects.toThrow('partials: /about.html');
  });
});

describe('validateManifest navLabel', () => {
  test('the manifest passes', () => {
    expect(validateManifest(pages)).toBe(pages);
  });

  test('a footer page without navLabel fails', () => {
    const broken = pages.map((page) => (page.id === 'facts' ? { ...page, navLabel: null } : page));
    expect(() => validateManifest(broken)).toThrow('facts: empty required field navLabel');
  });
});
