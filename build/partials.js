// Partials step for the multi-page Vite build (task 9.1; Requirements 4.4,
// 4.5, 5.4, 6.10, 16.2; design.md "Technology approach and build-tool
// decision" and "Build and shared-layout components").
//
// Mechanism: vite-plugin-handlebars (the design's primary choice). Its
// peerDependencies accept Vite 5 to 8, so the first-party fallback plugin is
// not needed. The plugin renders each page with Handlebars, the partials in
// partials/ and the context from pageContext() below.
//
// renderPage() is the pure form of that render: the same Handlebars version,
// the same compile options, the same partials and the same context. Tests
// call it directly and check it matches the plugin's output.
//
// Decisions:
//   - Frozen pages (start-here.html, oauth-callback.html) and pages missing
//     from the manifest (only reachable in `vite dev`, e.g. variants/) pass
//     through untouched.
//   - strict compile mode: a variable missing from the context throws, and
//     the error names the page, so it fails the build instead of rendering
//     an empty string.
//   - Partial links are relative to the page's built path. 404.html is the
//     documented exception (design.md "Error Handling"): GitHub Pages serves
//     it at any depth, so its links are absolute SITE_ORIGIN URLs.
//   - aria-current="page" goes on the header nav link to the current page;
//     when the page is not in the header nav, on its footer link instead.
//     Either way each page marks its own link once.

import { readdirSync, readFileSync } from 'node:fs';
import { join, parse, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import Handlebars from 'handlebars';
import handlebars from 'vite-plugin-handlebars';
import {
  BOOKING_URL,
  BUSINESS_EMAIL,
  MORE_BLOCK,
  OUTSIDE_SITES,
  BRANDING_PAGE_ID,
  POSTER_PAGE_ID,
  PRIMARY_CTA_LABEL,
  SITE_ORIGIN,
  VIDEO_PAGE_ID,
  pages as manifestPages,
} from '../site.manifest.js';
import { articleContext, BLOG_INDEX_ID, blogIndexContext, loadPosts } from './blog.js';
import { brandingContext } from './branding.js';
import { GALLERIES, galleryContext, loadGallery } from './gallery.js';
import { loadPortfolio, portfolioContext } from './portfolio.js';

// The page whose context also carries `portfolio` (task 13.1).
export const PORTFOLIO_PAGE_ID = 'portfolio';

// No trailing slash: the plugin names a partial by its path relative to this
// directory, and a trailing slash makes it use the full path instead.
export const PARTIALS_DIR = fileURLToPath(new URL('../partials', import.meta.url));

// Shared by the plugin and renderPage(), so both render the same way.
export const COMPILE_OPTIONS = { strict: true };

// Interface strings for the partials, by page language.
export const LABELS = Object.freeze({
  ms: Object.freeze({
    skipLink: 'Terus ke kandungan',
    homeLink: 'Kuisytihar, kembali ke laman utama',
    nav: 'Navigasi utama',
    bookingLink: 'Kalendar tempahan',
    footerAsk: 'Iklan anda,',
    footerAskBlock: 'rasa-rasa okay?',
  }),
  en: Object.freeze({
    skipLink: 'Skip to content',
    homeLink: 'Kuisytihar, back to home',
    nav: 'Main navigation',
    bookingLink: 'Booking calendar',
    footerAsk: 'Your ads:',
    footerAskBlock: 'measured or guessed?',
  }),
});

// The booking page, and the section on it that opens the calendar. Every
// Primary_CTA leads to the page; on the page itself it leads to the section
// (Akmal, 2026-12-25: the Google Calendar button sits inside the booking page).
export const SESSION_PAGE_ID = 'consulting';
export const SESSION_CALENDAR_ANCHOR = '#tempah';

// The articles the home page links to, in this order (Akmal, 2026-12-28). The
// title and the reader come from the article itself; an unknown slug or a
// draft fails the build.
export const HOME_PAGE_ID = 'home';
export const HOME_ARTICLES = Object.freeze([
  'kos-lead-facebook-ads-malaysia',
  'lead-whatsapp-senyap-lepas-tanya-harga',
  'cara-guna-threads-untuk-bisnes',
]);

const OG_LOCALES = Object.freeze({ ms: 'ms_MY', en: 'en_MY' });

// The href from one page to another, as the partials write it.
export function hrefFor(from, to) {
  if (from.outPath === '404.html') return `${SITE_ORIGIN}${to.url}`;
  return posix.relative(posix.dirname(from.outPath), to.outPath);
}

// The href for a "page:<id>" or "blog:<slug>" link in an article, with an
// optional "#anchor". An unknown target throws, so a dead link fails the build.
export function resolveContentLink(from, href, pages = manifestPages) {
  const [, kind, name, anchor = ''] = /^(page|blog):([a-z0-9-]+)(#.+)?$/.exec(href) ?? [];
  const id = kind === 'blog' ? `blog-${name}` : name;
  const target = pages.find((p) => p.id === id);
  if (!target) throw new Error(`${from.id}: link "${href}" points to no page in site.manifest.js`);
  return `${hrefFor(from, target)}${anchor}`;
}

// The blog index gets `blog`, an article page gets `artikel`; both are read
// from content/blog/ on every render, so `vite dev` shows an edit on reload.
// The home page gets `homeArticles`.
function blogContext(page, pages) {
  const hrefToPost = (post) => resolveContentLink(page, `blog:${post.slug}`, pages);
  if (page.id === BLOG_INDEX_ID) return { blog: blogIndexContext({ hrefToPost }) };
  if (page.id === HOME_PAGE_ID) {
    const posts = loadPosts();
    return {
      homeArticles: HOME_ARTICLES.map((slug) => {
        const href = hrefToPost({ slug });
        const { title, untuk } = posts.find((post) => post.slug === slug);
        return { href, title, untuk };
      }),
    };
  }
  if (!page.postSlug) return {};
  const resolveLink = (href) => resolveContentLink(page, href, pages);
  return {
    artikel: {
      ...articleContext(page.postSlug, { hrefToPost, resolveLink }),
      links: {
        blog: resolveLink('page:blog'),
        about: resolveLink('page:about'),
        session: resolveLink('page:consulting'),
        kira: resolveLink('page:consulting#kira'),
      },
    },
  };
}

// The gallery pages get `poster` or `video`, named after the page id, read
// from content/ on every render. The image paths are relative to the page.
function galleryPageContext(page) {
  if (!Object.hasOwn(GALLERIES, page.id)) return {};
  const prefix = hrefFor(page, { outPath: 'index.html', url: '/' }).replace(/index\.html$/, '');
  return { [page.id]: galleryContext(page.id, loadGallery(page.id), { prefix }) };
}

// The brand guideline gets `brand`: its pictures, files and tables.
function brandingPageContext(page) {
  return page.id === BRANDING_PAGE_ID ? { brand: brandingContext() } : {};
}

// The "Lagi" block in the footer and the header link to it: the brand
// guideline and the gallery pages that are in the manifest, then the outside
// sites. These links never carry
// aria-current; the page's own link in the main footer list does.
function moreContext(page, pages) {
  const own = [BRANDING_PAGE_ID, POSTER_PAGE_ID, VIDEO_PAGE_ID]
    .map((id) => pages.find((p) => p.id === id))
    .filter(Boolean)
    .map((target) => ({ href: hrefFor(page, target), label: target.navLabel, note: null, outside: false }));
  return {
    ...MORE_BLOCK,
    links: [...own, ...OUTSIDE_SITES.map((site) => ({ ...site, outside: true }))],
  };
}

// JSON-LD text that is safe inside <script>: indented, so no "}}" pair
// appears, and "<" escaped, so "</script>" cannot close the element.
function jsonForScript(value) {
  return JSON.stringify(value, null, 2).replace(/</g, '\\u003c');
}

// The Handlebars context for one page, built from its manifest record. The
// portfolio page also gets `portfolio`, built from content/portfolio.yaml by
// build/portfolio.js; other pages do not, so strict mode fails any other page
// that reads it.
export function pageContext(page, pages = manifestPages) {
  const labels = LABELS[page.lang];
  if (!labels) throw new Error(`partials: ${page.id}: no labels for lang "${page.lang}"`);
  const home = { outPath: 'index.html', url: '/' };
  const session = pages.find((p) => p.id === SESSION_PAGE_ID) ?? manifestPages.find((p) => p.id === SESSION_PAGE_ID);
  const link = (target, current) => ({ href: hrefFor(page, target), label: target.navLabel, current });

  return {
    page: {
      id: page.id,
      lang: page.lang,
      title: page.title,
      description: page.description ?? null,
      canonical: page.canonical,
      ogImage: page.ogImage ?? null,
      ogLocale: OG_LOCALES[page.lang],
      indexable: page.indexable,
      ogType: page.postSlug ? 'article' : 'website',
      published: page.published ?? null,
      modified: page.modified ?? null,
      jsonld: page.jsonld ? jsonForScript(page.jsonld) : null,
    },
    site: {
      origin: SITE_ORIGIN,
      bookingUrl: BOOKING_URL,
      businessEmail: BUSINESS_EMAIL,
      primaryCtaLabel: PRIMARY_CTA_LABEL,
      primaryCtaHref: page.id === SESSION_PAGE_ID ? SESSION_CALENDAR_ANCHOR : hrefFor(page, session),
    },
    labels,
    homeHref: hrefFor(page, home),
    faviconHref: hrefFor(page, { outPath: 'favicon.svg', url: '/favicon.svg' }),
    nav: pages.filter((p) => p.inHeaderNav).map((p) => link(p, p.id === page.id)),
    footer: pages
      .filter((p) => p.inFooter)
      .map((p) => link(p, p.id === page.id && page.inHeaderNav !== true)),
    lagi: moreContext(page, pages),
    ...(page.id === PORTFOLIO_PAGE_ID ? { portfolio: portfolioContext(loadPortfolio()) } : {}),
    ...blogContext(page, pages),
    ...galleryPageContext(page),
    ...brandingPageContext(page),
  };
}

// Reads partials/*.html into { name: source }, named as the plugin names them.
export function loadPartials(dir = PARTIALS_DIR) {
  const partials = {};
  for (const name of readdirSync(dir)) {
    const { name: partialName, ext } = parse(name);
    if (ext === '.html') partials[partialName] = readFileSync(join(dir, name), 'utf8');
  }
  return partials;
}

// Pure render: page source + context + partials -> HTML.
export function renderPage(html, context, partials) {
  const hbs = Handlebars.create();
  hbs.registerPartial(partials);
  return hbs.compile(html, COMPILE_OPTIONS)(context);
}

// The manifest record for a Vite page path ("/book/index.html"), or null.
export function pageForPath(pagePath, pages = manifestPages) {
  let path = String(pagePath).split(/[?#]/)[0].replace(/^\/+/, '');
  if (path === '' || path.endsWith('/')) path += 'index.html';
  return pages.find((p) => [p.outPath, p.file].some((f) => f === path || f === `${path}.html`)) ?? null;
}

// vite-plugin-handlebars, wrapped so frozen and unknown pages are skipped and
// a render error names its page.
export function partialsPlugin(pages = manifestPages, partialDirectory = PARTIALS_DIR) {
  const plugin = handlebars({
    partialDirectory,
    compileOptions: COMPILE_OPTIONS,
    context: (pagePath) => pageContext(pageForPath(pagePath, pages), pages),
  });
  const render = plugin.transformIndexHtml.handler;

  return {
    ...plugin,
    name: 'kdh-partials',
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        const page = pageForPath(ctx.path, pages);
        if (page === null || page.frozen) return html;
        try {
          return await render(html, ctx);
        } catch (error) {
          throw new Error(`partials: ${ctx.path}: ${error.message}`, { cause: error });
        }
      },
    },
  };
}
