// Page manifest for kuisytihar.com: the single source of truth for which pages
// exist, their language, titles, descriptions, canonical URLs, header and
// footer membership, sitemap inclusion and indexability.
// Spec: .kiro/specs/site-revamp/design.md, "PageRecord (page manifest entry)"
// and "Site constants and build marker".
//
// Readers: the partials step in vite.config.js and build/partials.js
// (task 9.1), the sitemap and
// robots generator (task 5.2) and the audits (tasks 6 to 13).
//
// Blog articles are not listed by hand: each published file in content/blog/
// becomes a record through postRecord() below (build/blog.js reads them).
//
// The galleries /poster and /video are not listed by hand either: each gets a
// record only while its list in content/poster.yaml or content/video.yaml
// holds at least one item (galleryRecords() below; build/gallery.js reads and
// checks the lists). With an empty list the page is not built, linked or
// listed anywhere.

import { BLOG_INDEX_ID, loadPosts } from './build/blog.js';
import { loadGallery, newestDate } from './build/gallery.js';

// Site constants. Change each value here only, in a single release
// (Requirements 4.1, 13.8, 13.9).
export const BOOKING_URL = 'https://calendar.app.google/xdUFWLS56EgWv47c6';
export const BUSINESS_EMAIL = 'akmal@kuisytihar.com';
export const SITE_ORIGIN = 'https://kuisytihar.com';
export const PRIMARY_CTA_LABEL = 'Tempah sesi 30 minit';

// "Lagi" (Akmal, 2026-12-25; acceptance/owner-decisions.md): one header nav
// link that jumps to a block in the shared footer. The block lists the gallery
// pages that exist, then OUTSIDE_SITES. The link takes the fifth and last
// place in the header nav (audits/nav.js MAX_NAV_LINKS). The id has an
// underscore because headingId() in build/blog.js never writes one, so an
// article heading "Lagi" cannot take the same id.
export const MORE_BLOCK = Object.freeze({
  id: 'kaki_lagi',
  navLabel: 'Lagi',
  heading: 'Lagi dari Kuisytihar',
});

// Akmal's other sites on a kuisytihar.com subdomain. `note` is shown in
// brackets after the label, as part of the link text. A site goes here only
// once its address answers.
export const OUTSIDE_SITES = Object.freeze([
  Object.freeze({ label: 'Klinik Kampung', href: 'https://game.kuisytihar.com/', note: 'game' }),
  Object.freeze({ label: 'Minal', href: 'https://minal.kuisytihar.com/', note: 'salasilah keluarga' }),
  Object.freeze({ label: 'Studio', href: 'https://studio.kuisytihar.com/', note: 'untuk kegunaan saya sahaja' }),
]);

// Open Graph image: public/og-ukur.jpg, 1200x630, style Satah Ukur (task 23.5).
// A changed image gets a new file name, because chat apps keep the old one by
// its address. The earlier public/og-image.jpg stays for links already shared.
const OG_IMAGE = `${SITE_ORIGIN}/og-ukur.jpg`;

// The JSON-LD potentialAction shared by the home and consulting pages. Its
// target is BOOKING_URL, so a Booking_URL change reaches every potentialAction
// in the same release (Requirements 13.8, 13.9).
const BOOKING_ACTION = Object.freeze({
  '@type': 'ReserveAction',
  target: Object.freeze({
    '@type': 'EntryPoint',
    urlTemplate: BOOKING_URL,
    inLanguage: 'ms',
    actionPlatform: Object.freeze(['http://schema.org/DesktopWebPlatform', 'http://schema.org/MobileWebPlatform']),
  }),
});

// JSON-LD entity graph (SEO/AEO/GEO pass, 16 Dec 2026).
//
// Every page carries the same Organization and WebSite nodes, linked by @id,
// so search engines and AI answer engines resolve one entity: Kuisytihar
// Digital Hub (KDH), run by Akmal, offering five services. Every string and
// number still has to appear in claims/facts.yaml or a Source_Record `date`
// (meta audit, Requirement 9.9); the names and service titles below live in
// the `structured_data` site constants, copied verbatim from index.html,
// about.html and facts.html.
const ORG_ID = `${SITE_ORIGIN}/#organization`;
const WEBSITE_ID = `${SITE_ORIGIN}/#website`;
const PERSON_ID = `${SITE_ORIGIN}/#akmal`;

// Page URLs of the site that identify the business; the meta audit accepts
// them under url, mainEntityOfPage and sameAs without a fact entry.
const SITE_PAGE_URLS = Object.freeze([`${SITE_ORIGIN}/about.html`, `${SITE_ORIGIN}/facts.html`]);

const ORGANIZATION_NODE = Object.freeze({
  '@type': 'Organization',
  '@id': ORG_ID,
  name: 'Kuisytihar Digital Hub',
  alternateName: 'KDH',
  url: `${SITE_ORIGIN}/`,
  email: BUSINESS_EMAIL,
  foundingDate: '2023-12-30',
  founder: Object.freeze({
    '@type': 'Person',
    '@id': PERSON_ID,
    name: 'Akmal',
    url: `${SITE_ORIGIN}/about.html`,
  }),
  areaServed: Object.freeze({ '@type': 'Country', name: 'Malaysia' }),
  identifier: Object.freeze({
    '@type': 'PropertyValue',
    propertyID: 'SSM certificate',
    value: '202403000557 (JM0997416-U)',
  }),
  sameAs: SITE_PAGE_URLS,
  potentialAction: BOOKING_ACTION,
  hasOfferCatalog: Object.freeze({
    '@type': 'OfferCatalog',
    itemListElement: Object.freeze([
      Object.freeze({ '@type': 'Offer', itemOffered: Object.freeze({ '@type': 'Service', name: 'Iklan berbayar untuk lead' }) }),
      Object.freeze({ '@type': 'Offer', itemOffered: Object.freeze({ '@type': 'Service', name: 'Iklan TikTok' }) }),
      Object.freeze({ '@type': 'Offer', itemOffered: Object.freeze({ '@type': 'Service', name: 'Iklan Shopee' }) }),
      Object.freeze({ '@type': 'Offer', itemOffered: Object.freeze({ '@type': 'Service', name: 'Pengurusan akaun Threads' }) }),
      Object.freeze({ '@type': 'Offer', itemOffered: Object.freeze({ '@type': 'Service', name: 'Audit dan konsultasi pertumbuhan' }) }),
    ]),
  }),
});

const WEBSITE_NODE = Object.freeze({
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  url: `${SITE_ORIGIN}/`,
  name: 'Kuisytihar Digital Hub',
  inLanguage: Object.freeze(['ms', 'en']),
  publisher: Object.freeze({ '@id': ORG_ID }),
});

function webPageNode({ url, lang, type = 'WebPage', extra = {} }) {
  return Object.freeze({
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    inLanguage: lang,
    isPartOf: Object.freeze({ '@id': WEBSITE_ID }),
    about: Object.freeze({ '@id': ORG_ID }),
    ...extra,
  });
}

function graph(...pageNodes) {
  return Object.freeze({
    '@context': 'https://schema.org',
    '@graph': Object.freeze([ORGANIZATION_NODE, WEBSITE_NODE, ...pageNodes]),
  });
}

// Home JSON-LD: Organization, WebSite and WebPage in one @graph.
const HOME_JSONLD = graph(
  webPageNode({ url: `${SITE_ORIGIN}/`, lang: 'ms', extra: { potentialAction: BOOKING_ACTION } }),
);

// Consulting JSON-LD: WebPage with the booking action, in the same graph.
const CONSULTING_JSONLD = graph(
  webPageNode({
    url: `${SITE_ORIGIN}/consulting`,
    lang: 'ms',
    extra: { publisher: Object.freeze({ '@id': ORG_ID }), potentialAction: BOOKING_ACTION },
  }),
);

// About JSON-LD: AboutPage whose mainEntity is the Organization (with founder).
const ABOUT_JSONLD = graph(
  webPageNode({
    url: `${SITE_ORIGIN}/about.html`,
    lang: 'en',
    type: 'AboutPage',
    extra: { mainEntity: Object.freeze({ '@id': ORG_ID }) },
  }),
);

// Facts JSON-LD: WebPage with the Organization as mainEntity.
const FACTS_JSONLD = graph(
  webPageNode({
    url: `${SITE_ORIGIN}/facts.html`,
    lang: 'en',
    extra: { mainEntity: Object.freeze({ '@id': ORG_ID }) },
  }),
);

// Changelog JSON-LD: WebPage with the sourced first-publication date.
const CHANGELOG_JSONLD = graph(
  webPageNode({ url: `${SITE_ORIGIN}/changelog.html`, lang: 'en', extra: { datePublished: '2026-10-08' } }),
);

// Privacy JSON-LD: WebPage with the sourced policy dates.
const PRIVACY_JSONLD = graph(
  webPageNode({
    url: `${SITE_ORIGIN}/privacy.html`,
    lang: 'en',
    extra: { datePublished: '2026-10-13', dateModified: '2026-12-25' },
  }),
);

// Portfolio JSON-LD: CollectionPage of anonymised Meta campaign work.
const PORTFOLIO_JSONLD = graph(
  webPageNode({ url: `${SITE_ORIGIN}/portfolio.html`, lang: 'ms', type: 'CollectionPage' }),
);

// Pages that carry a noindex robots meta tag (Requirement 9.7), by built path.
// They stay out of the sitemap (Requirement 9.5).
export const NOINDEX_PAGES = Object.freeze([
  '404.html',
  'book/index.html',
  'start-here.html',
  'oauth-callback.html',
  'bnm/index.html',
  'klinik/index.html',
  'klinik/privasi/index.html',
]);

// Core_Pages in requirements.md are the "core" group plus the "verification"
// group (about, facts, changelog).
const CORE_GROUPS = ['core', 'verification'];
const GROUPS = ['core', 'verification', 'utility', 'content'];
const LANGS = ['ms', 'en'];

export function isCorePage(page) {
  return CORE_GROUPS.includes(page.group);
}

// Blog index and articles (Akmal, 2026-12-24; acceptance/owner-decisions.md).
const BLOG_URL = '/blog/';

// The blog index and every article. They are not Core_Pages, but the meta and
// styles audits hold them to the same rules (loop week 0, 2026-12-25).
export function isBlogPage(page) {
  return page.id === BLOG_INDEX_ID || Boolean(page.postSlug);
}

function breadcrumbNode(url, items) {
  return Object.freeze({
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: Object.freeze(
      items.map(([name, item], index) => Object.freeze({ '@type': 'ListItem', position: index + 1, name, item })),
    ),
  });
}

const BLOG_CRUMBS = [['Laman utama', `${SITE_ORIGIN}/`], ['Blog', `${SITE_ORIGIN}${BLOG_URL}`]];

const BLOG_JSONLD = graph(
  webPageNode({ url: `${SITE_ORIGIN}${BLOG_URL}`, lang: 'ms', type: 'CollectionPage' }),
  breadcrumbNode(`${SITE_ORIGIN}${BLOG_URL}`, BLOG_CRUMBS),
);

function postJsonld(post, url) {
  return graph(
    webPageNode({ url, lang: 'ms', extra: { breadcrumb: Object.freeze({ '@id': `${url}#breadcrumb` }) } }),
    Object.freeze({
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      headline: post.title,
      description: post.description,
      inLanguage: 'ms',
      datePublished: post.date,
      dateModified: post.updated,
      image: OG_IMAGE,
      author: Object.freeze({ '@id': PERSON_ID }),
      publisher: Object.freeze({ '@id': ORG_ID }),
      mainEntityOfPage: Object.freeze({ '@id': `${url}#webpage` }),
    }),
    breadcrumbNode(url, [...BLOG_CRUMBS, [post.title, url]]),
  );
}

// One PageRecord per article. `postSlug` tells build/partials.js which
// article to render; `published` and `modified` fill the article meta tags.
function postRecord(post) {
  const path = `blog/${post.slug}/index.html`;
  const url = `${BLOG_URL}${post.slug}/`;
  return record({
    id: `blog-${post.slug}`,
    file: path,
    outPath: path,
    url,
    lang: 'ms',
    group: 'content',
    title: post.seoTitle,
    description: post.description,
    jsonld: postJsonld(post, `${SITE_ORIGIN}${url}`),
    inHeaderNav: false,
    inFooter: false,
    indexable: true,
    inSitemap: true,
    lastmod: post.updated,
    ogImage: OG_IMAGE,
    postSlug: post.slug,
    published: post.date,
    modified: post.updated,
  });
}

const POSTS = loadPosts();

// The brand guideline 2.0 (Akmal, 2026-12-31; acceptance/owner-decisions.md).
export const BRANDING_PAGE_ID = 'branding';

// The galleries (Akmal, 2026-12-25; acceptance/owner-decisions.md). Each page
// is a content page like the blog: in the footer, not in the header nav, in
// the sitemap, with the newest item's date as its lastmod.
export const POSTER_PAGE_ID = 'poster';
export const VIDEO_PAGE_ID = 'video';

const GALLERY_PAGES = Object.freeze([
  Object.freeze({
    id: POSTER_PAGE_ID,
    list: 'posters',
    file: 'poster.html',
    url: '/poster',
    navLabel: 'Poster',
    title: 'Galeri poster | Kuisytihar Digital Hub',
    description:
      'Semua poster Kuisytihar dalam satu dinding, disusun ikut siri. Tekan mana-mana poster untuk membuka saiz penuhnya.',
    ogImage: `${SITE_ORIGIN}/og-poster.jpg`, // three posters on the dark wall
  }),
  Object.freeze({
    id: VIDEO_PAGE_ID,
    list: 'videos',
    file: 'video.html',
    url: '/video',
    navLabel: 'Video',
    title: 'Galeri video | Kuisytihar Digital Hub',
    description:
      'Senarai video Kuisytihar di YouTube, disusun daripada yang terbaru. Tekan mana-mana gambar untuk menonton videonya di YouTube.',
  }),
]);

// The PageRecords of the galleries that have content: none for an empty
// list, so the page then does not exist. `posters` and `videos` are the
// checked records from build/gallery.js, newest first.
export function galleryRecords({ posters = [], videos = [] } = {}) {
  const lists = { posters, videos };
  return GALLERY_PAGES.filter((page) => lists[page.list].length > 0).map((page) =>
    record({
      id: page.id,
      file: page.file,
      outPath: page.file,
      url: page.url,
      lang: 'ms',
      group: 'content',
      navLabel: page.navLabel,
      title: page.title,
      description: page.description,
      jsonld: graph(webPageNode({ url: `${SITE_ORIGIN}${page.url}`, lang: 'ms', type: 'CollectionPage' })),
      inHeaderNav: false,
      inFooter: true,
      indexable: true,
      inSitemap: true,
      lastmod: newestDate(lists[page.list]),
      ogImage: page.ogImage ?? OG_IMAGE,
    }),
  );
}

// Builds one PageRecord. `canonical` defaults to SITE_ORIGIN + url.
// `navLabel` is the short link text in the header nav and footer, in the
// page's own language; pages in neither keep null.
function record(fields) {
  return Object.freeze({
    frozen: false,
    canonical: `${SITE_ORIGIN}${fields.url}`,
    navLabel: null,
    jsonld: null,
    ...fields,
  });
}

// One PageRecord per page on `main`. Array order is the order of the header
// nav links and the footer links.
//
// lastmod: date of the last commit that changed the page's source file
// (`git log -1 --format=%cs -- <file>`), refreshed 16 Dec 2026; null for pages
// that are not in the sitemap.
//
// DRAFT titles and descriptions: tasks 15 to 17 finalise them. Frozen pages
// mirror the head they already have, because Requirement 13.3 keeps their
// content unchanged and the partials never render them.
//
// jsonld: rendered by partials/head-meta.html. The home record carries
// HOME_JSONLD (task 15.1), the consulting record CONSULTING_JSONLD (task
// 15.2), the about record ABOUT_JSONLD (task 16.2), the facts record
// FACTS_JSONLD (task 16.3), the changelog record CHANGELOG_JSONLD (task
// 16.4) and the privacy record PRIVACY_JSONLD (task 16.5).
export const pages = Object.freeze([
  record({
    id: 'home',
    file: 'index.html',
    outPath: 'index.html',
    url: '/',
    lang: 'ms',
    group: 'core',
    navLabel: 'Laman utama',
    title: 'Iklan, Threads dan audit untuk SME | Kuisytihar Digital Hub',
    description:
      'Iklan Meta, Google, TikTok dan Shopee, akaun Threads dan audit funnel untuk SME. Anda berurusan terus dengan Akmal. Mula dengan sesi semakan 30 minit.',
    jsonld: HOME_JSONLD,
    inHeaderNav: false, // the logo link already goes to index.html (Requirement 4.4)
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-25',
    ogImage: OG_IMAGE,
  }),
  record({
    id: 'portfolio',
    file: 'portfolio.html',
    outPath: 'portfolio.html',
    url: '/portfolio.html',
    lang: 'ms',
    group: 'core',
    navLabel: 'Portfolio',
    title: 'Contoh kerja iklan Meta | Kuisytihar Digital Hub',
    description:
      'Kerja yang saya jalankan untuk bisnes sebenar, termasuk satu kes laman web klinik: masalah asal, kerja saya dan logik setiap keputusan. Tiada angka keputusan.',
    jsonld: PORTFOLIO_JSONLD,
    inHeaderNav: true,
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-25',
    ogImage: OG_IMAGE,
  }),
  record({
    id: 'consulting',
    file: 'consulting.html',
    outPath: 'consulting.html',
    url: '/consulting',
    lang: 'ms',
    group: 'core',
    navLabel: 'Sesi semakan',
    title: 'Semak funnel anda dalam 30 minit | Kuisytihar Digital Hub',
    description:
      'Sesi 30 minit di Google Meet, Isnin hingga Jumaat, 09:00 hingga 17:00 waktu Malaysia. Apa anda sediakan, apa anda dapat dan apa yang tidak termasuk.',
    jsonld: CONSULTING_JSONLD,
    inHeaderNav: true,
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-25',
    ogImage: OG_IMAGE,
  }),
  record({
    id: 'about',
    file: 'about.html',
    outPath: 'about.html',
    url: '/about.html',
    lang: 'en',
    group: 'verification',
    navLabel: 'About',
    title: 'About Akmal, who runs KDH alone | Kuisytihar Digital Hub',
    description:
      'Kuisytihar Digital Hub is run by one person, Akmal. What the business does, what this site does and does not claim, and the email to contact it.',
    jsonld: ABOUT_JSONLD,
    inHeaderNav: true,
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-25',
    ogImage: OG_IMAGE,
  }),
  record({
    id: 'facts',
    file: 'facts.html',
    outPath: 'facts.html',
    url: '/facts.html',
    lang: 'en',
    group: 'verification',
    navLabel: 'Facts',
    title: 'Company facts and key dates | Kuisytihar Digital Hub',
    description:
      'Kuisytihar Digital Hub in one table: SSM certificate 202403000557 (JM0997416-U), the owner, the registration and renewal dates, the domain and the site build.',
    jsonld: FACTS_JSONLD,
    inHeaderNav: false,
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-25',
    ogImage: OG_IMAGE,
  }),
  record({
    id: 'changelog',
    file: 'changelog.html',
    outPath: 'changelog.html',
    url: '/changelog.html',
    lang: 'en',
    group: 'verification',
    navLabel: 'Changelog',
    title: 'Changelog: what changed and when | Kuisytihar Digital Hub',
    description:
      'Dated changes to the Kuisytihar Digital Hub website, newest first, with the key dates of the business behind it: start, SSM registration and renewal.',
    jsonld: CHANGELOG_JSONLD,
    inHeaderNav: false,
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-25',
    ogImage: OG_IMAGE,
  }),
  record({
    // The article list. Its lastmod is the newest article's date.
    id: BLOG_INDEX_ID,
    file: 'blog/index.html',
    outPath: 'blog/index.html',
    url: BLOG_URL,
    lang: 'ms',
    group: 'content',
    navLabel: 'Blog',
    title: 'Blog marketing untuk owner bisnes | Kuisytihar',
    description:
      'Nota marketing dalam bahasa yang owner bisnes guna hari-hari: follow up lead WhatsApp, kos iklan Facebook dan cara guna Threads. Ada kiraan dan contoh mesej.',
    jsonld: BLOG_JSONLD,
    inHeaderNav: true,
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: POSTS.map((post) => post.updated).sort().at(-1) ?? '2026-12-24',
    ogImage: OG_IMAGE,
  }),
  record({
    // The website check (Akmal, 2026-12-31). Its answers come from the Worker
    // in workers/semak/. A content page: in the footer, not in the header nav.
    id: 'semak',
    file: 'semak.html',
    outPath: 'semak.html',
    url: '/semak',
    lang: 'ms',
    group: 'content',
    navLabel: 'Semak website',
    title: 'Semak website anda, percuma | Kuisytihar',
    description:
      'Masukkan alamat website. Tengok apa yang keluar di Google, page itu muat di phone atau tidak, dan senang atau tidak untuk orang hubungi anda. Tak perlu emel.',
    jsonld: graph(webPageNode({ url: `${SITE_ORIGIN}/semak`, lang: 'ms' })),
    inHeaderNav: false,
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-31',
    ogImage: OG_IMAGE,
  }),
  record({
    // The brand guideline 2.0 (Akmal, 2026-12-31: "bro masukkan ni kat
    // kuisytihar.com/branding"). A content page in its own look, brand 2.0,
    // with its own header and footer; its styles live in branding/. English,
    // like his other main documents, with the Malay samples marked lang="ms".
    id: BRANDING_PAGE_ID,
    file: 'branding.html',
    outPath: 'branding.html',
    url: '/branding',
    lang: 'en',
    group: 'content',
    navLabel: 'Branding',
    title: 'Kuisytihar brand guideline: logo, colour, voice',
    description:
      'How Kuisytihar looks, sounds and counts. Download the logo, copy the colours, and read the rules for type, pictures, words and numbers.',
    jsonld: graph(webPageNode({ url: `${SITE_ORIGIN}/branding`, lang: 'en' })),
    inHeaderNav: false,
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-31',
    ogImage: `${SITE_ORIGIN}/og-branding.jpg`,
  }),
  // /poster and /video, each only while its list has an item.
  ...galleryRecords({ posters: loadGallery('poster'), videos: loadGallery('video') }),
  record({
    // Privacy Policy URL for Meta app review. Keep this exact path
    // (Requirement 12.1).
    id: 'privacy',
    file: 'privacy.html',
    outPath: 'privacy.html',
    url: '/privacy.html',
    lang: 'en',
    group: 'core',
    navLabel: 'Privacy',
    title: 'Meta apps privacy policy | Kuisytihar Digital Hub',
    description:
      'What data the Meta apps built by Kuisytihar Digital Hub collect, why, who it is shared with, how long it is kept, how to request deletion and how to reach KDH.',
    jsonld: PRIVACY_JSONLD,
    inHeaderNav: false,
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-25',
    ogImage: OG_IMAGE,
  }),
  record({
    // Copied from public/ by Vite, so it is not a rollupOptions input.
    id: 'not-found',
    file: 'public/404.html',
    outPath: '404.html',
    url: '/404.html',
    lang: 'ms',
    group: 'core',
    title: 'Halaman tidak dijumpai | Kuisytihar Digital Hub',
    description:
      'Halaman ini tiada di kuisytihar.com. Pergi ke laman utama, atau tempah sesi semakan 30 minit.',
    inHeaderNav: false,
    inFooter: false, // Requirement 4.5 leaves 404 out of the footer
    indexable: false,
    inSitemap: false,
    lastmod: null,
    ogImage: OG_IMAGE,
  }),
  record({
    // The /book/ short link: redirects to BOOKING_URL (Requirement 13.1).
    // Its canonical points at /consulting, as on `main`.
    id: 'book',
    file: 'book/index.html',
    outPath: 'book/index.html',
    url: '/book/',
    canonical: `${SITE_ORIGIN}/consulting`,
    lang: 'ms',
    group: 'utility',
    title: 'Membuka kalendar tempahan | Kuisytihar Digital Hub',
    description: null,
    inHeaderNav: false,
    inFooter: false,
    indexable: false,
    inSitemap: false,
    lastmod: null,
    ogImage: null,
  }),
  record({
    // /bnm: job-application portfolio for BNM (Job ID 759), built from
    // Akmal's brief of 4 Dec 2026 ("just follow whats written", 2026-12-01).
    // noindex, not in nav, footer or sitemap: shared by link only.
    id: 'bnm',
    file: 'bnm/index.html',
    outPath: 'bnm/index.html',
    url: '/bnm/',
    lang: 'en',
    group: 'content',
    title: 'Akmal Haziq Azhar: content portfolio for BNM | Kuisytihar',
    description:
      'Content, video and performance work for regulated brands in Malaysia, with every figure dated and sourced. Prepared for BNM House of Content, Job ID 759.',
    jsonld: null,
    inHeaderNav: false,
    inFooter: false,
    indexable: false,
    inSitemap: false,
    lastmod: null,
    ogImage: OG_IMAGE,
  }),
  record({
    // /klinik: landing page for clinic and dental owners with its own form
    // (Akmal, 2026-12-25). For ads and direct links: noindex, not in nav,
    // footer or sitemap.
    id: 'klinik',
    file: 'klinik/index.html',
    outPath: 'klinik/index.html',
    url: '/klinik/',
    lang: 'ms',
    group: 'content',
    title: 'Semakan funnel percuma untuk klinik & dental | Kuisytihar',
    description:
      'Saya semak iklan, ayat follow-up dan aliran WhatsApp klinik anda, kemudian bagi 3 perkara yang patut dibaiki dulu. Percuma, untuk pemilik klinik dan dental.',
    jsonld: null,
    inHeaderNav: false,
    inFooter: false,
    indexable: false,
    inSitemap: false,
    lastmod: null,
    ogImage: OG_IMAGE,
  }),
  record({
    // The notice for the /klinik form. privacy.html covers the Meta apps.
    id: 'klinik-privasi',
    file: 'klinik/privasi/index.html',
    outPath: 'klinik/privasi/index.html',
    url: '/klinik/privasi/',
    lang: 'ms',
    group: 'content',
    title: 'Notis privasi borang semakan funnel klinik | Kuisytihar',
    description:
      'Maklumat apa yang borang semakan funnel klinik kumpul, untuk apa, siapa yang terlibat, berapa lama disimpan, dan cara meminta salinan atau pemadaman.',
    jsonld: null,
    inHeaderNav: false,
    inFooter: false,
    indexable: false,
    inSitemap: false,
    lastmod: null,
    ogImage: OG_IMAGE,
  }),
  ...POSTS.map(postRecord),
  record({
    // Frozen: content unchanged (Requirement 13.3); task 10.1 asks the owner
    // whether it stays.
    id: 'start-here',
    file: 'start-here.html',
    outPath: 'start-here.html',
    url: '/start-here.html',
    lang: 'ms',
    group: 'utility',
    frozen: true,
    title: 'Start Here: cara sistem kreatif ni berfungsi | Kuisytihar Digital Hub',
    description:
      'Nota operasi brainaline: tiga lapisan, peranan, anatomi prompt, pembina prompt dan senarai semak sebelum deploy. Contoh kaedah sahaja, tiada pelaksanaan.',
    inHeaderNav: false,
    inFooter: false,
    indexable: false,
    inSitemap: false,
    lastmod: null,
    ogImage: null,
  }),
  record({
    // Frozen: Threads OAuth callback, behaviour unchanged (Requirement 13.2).
    // The page has no meta description.
    id: 'oauth-callback',
    file: 'oauth-callback.html',
    outPath: 'oauth-callback.html',
    url: '/oauth-callback.html',
    lang: 'en',
    group: 'utility',
    frozen: true,
    title: 'Threads authorization callback',
    description: null,
    inHeaderNav: false,
    inFooter: false,
    indexable: false,
    inSitemap: false,
    lastmod: null,
    ogImage: null,
  }),
]);

const MAX_HEADER_LINKS = 5;
const MAX_TITLE = 60;
const MAX_DESCRIPTION = 160;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const BOOLEAN_FIELDS = ['frozen', 'inHeaderNav', 'inFooter', 'indexable', 'inSitemap'];
const STRING_FIELDS = ['id', 'file', 'outPath', 'url', 'canonical', 'title'];

function isFilled(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function charLength(value) {
  return [...value].length;
}

function isIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// Reports each repeated value of `field` among `list`.
function findDuplicates(list, field, problems) {
  const seen = new Map();
  for (const page of list) {
    const value = page[field];
    if (!isFilled(value)) continue;
    if (seen.has(value)) {
      problems.push(`duplicate ${field} on ${seen.get(value)} and ${page.id}: "${value}"`);
    } else {
      seen.set(value, page.id);
    }
  }
}

// Throws one Error listing every violation; returns `pages` when valid.
// The error carries the list as `error.violations`.
export function validateManifest(pages) {
  if (!Array.isArray(pages)) {
    throw new TypeError('validateManifest expects an array of PageRecord');
  }

  const problems = [];

  pages.forEach((page, index) => {
    const name = isFilled(page?.id) ? page.id : `pages[${index}]`;
    if (page === null || typeof page !== 'object') {
      problems.push(`${name}: not an object`);
      return;
    }

    for (const field of STRING_FIELDS) {
      if (!isFilled(page[field])) problems.push(`${name}: empty required field ${field}`);
    }
    for (const field of BOOLEAN_FIELDS) {
      if (typeof page[field] !== 'boolean') problems.push(`${name}: ${field} must be true or false`);
    }
    if (!LANGS.includes(page.lang)) problems.push(`${name}: lang must be one of ${LANGS.join(', ')}`);
    if (!GROUPS.includes(page.group)) problems.push(`${name}: group must be one of ${GROUPS.join(', ')}`);
    if (isFilled(page.canonical) && !page.canonical.startsWith(`${SITE_ORIGIN}/`)) {
      problems.push(`${name}: canonical must be an absolute ${SITE_ORIGIN}/ URL`);
    }
    if (page.jsonld !== null && (typeof page.jsonld !== 'object' || Array.isArray(page.jsonld))) {
      problems.push(`${name}: jsonld must be an object or null`);
    }

    // Core_Pages need a description and an Open Graph image (Requirements 9.1, 9.3).
    if (isCorePage(page)) {
      if (!isFilled(page.description)) problems.push(`${name}: empty required field description`);
      if (!isFilled(page.ogImage)) problems.push(`${name}: empty required field ogImage`);
    }

    // lastmod may be null only for a page outside the sitemap (Requirement 9.5).
    if (page.inSitemap === true && !isIsoDate(page.lastmod)) {
      problems.push(`${name}: inSitemap needs lastmod as a YYYY-MM-DD date`);
    } else if (page.lastmod !== null && page.lastmod !== undefined && !isIsoDate(page.lastmod)) {
      problems.push(`${name}: lastmod must be a YYYY-MM-DD date or null`);
    }

    // Footer lists every Core_Page except 404.html (Requirement 4.5).
    if (isCorePage(page) && page.outPath !== '404.html' && page.inFooter !== true) {
      problems.push(`${name}: Core_Page missing from the footer`);
    }

    // Header nav and footer links take their text from navLabel.
    if ((page.inHeaderNav === true || page.inFooter === true) && !isFilled(page.navLabel)) {
      problems.push(`${name}: empty required field navLabel (the page is in the header nav or footer)`);
    }

    // noindex pages stay out of the sitemap and are not indexable, and every
    // other page is indexable (Requirements 9.5, 9.7; design.md invariant).
    const noindex = NOINDEX_PAGES.includes(page.outPath);
    if (noindex && page.inSitemap === true) problems.push(`${name}: noindex page listed in the sitemap`);
    if (noindex && page.indexable === true) problems.push(`${name}: indexable is true on a noindex page`);
    if (!noindex && page.indexable === false) problems.push(`${name}: indexable is false on a page outside NOINDEX_PAGES`);

    // Title and description caps (Requirement 9.1). Frozen pages keep the
    // head they have on `main` (Requirement 13.3), so they are exempt.
    if (page.frozen !== true) {
      if (isFilled(page.title) && charLength(page.title) > MAX_TITLE) {
        problems.push(`${name}: title is ${charLength(page.title)} characters, over ${MAX_TITLE}`);
      }
      if (isFilled(page.description) && charLength(page.description) > MAX_DESCRIPTION) {
        problems.push(`${name}: description is ${charLength(page.description)} characters, over ${MAX_DESCRIPTION}`);
      }
    }
  });

  const headerLinks = pages.filter((page) => page?.inHeaderNav === true);
  if (headerLinks.length > MAX_HEADER_LINKS) {
    problems.push(`header has ${headerLinks.length} nav links, over ${MAX_HEADER_LINKS}: ${headerLinks.map((p) => p.id).join(', ')}`);
  }

  const templated = pages.filter((page) => page && typeof page === 'object' && page.frozen !== true);
  findDuplicates(templated, 'title', problems);
  findDuplicates(templated, 'description', problems);

  if (problems.length > 0) {
    const error = new Error(`site.manifest.js is invalid:\n- ${problems.join('\n- ')}`);
    error.violations = problems;
    throw error;
  }
  return pages;
}
