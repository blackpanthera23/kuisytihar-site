// Page manifest for kuisytihar.com: the single source of truth for which pages
// exist, their language, titles, descriptions, canonical URLs, header and
// footer membership, sitemap inclusion and indexability.
// Spec: .kiro/specs/site-revamp/design.md, "PageRecord (page manifest entry)"
// and "Site constants and build marker".
//
// Readers: the partials step in vite.config.js and build/partials.js
// (task 9.1), the sitemap and
// robots generator (task 5.2) and the audits (tasks 6 to 13).

// Site constants. Change each value here only, in a single release
// (Requirements 4.1, 13.8, 13.9).
export const BOOKING_URL = 'https://calendar.app.google/xdUFWLS56EgWv47c6';
export const BUSINESS_EMAIL = 'akmal@kuisytihar.com';
export const SITE_ORIGIN = 'https://kuisytihar.com';
export const PRIMARY_CTA_LABEL = 'Tempah sesi 30 minit';

// Interim Open Graph image: public/og-image.jpg, 1200x630 (Open Decision 7 in
// design.md). Task 23.5 replaces it with an on-identity image.
const INTERIM_OG_IMAGE = `${SITE_ORIGIN}/og-image.jpg`;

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

// Home JSON-LD (task 15.1): the Organization and ReserveAction types the home
// page had on `main`, holding only values the meta audit can source from
// claims/facts.yaml (Requirement 9.9). The values main had without a source
// (name, alternateName, foundingDate, address, founder, knowsAbout, the
// action and reservation names) are left out until a fact backs them.
// propertyID is the fact's label in claims/facts.yaml.
const HOME_JSONLD = Object.freeze({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  url: `${SITE_ORIGIN}/`,
  email: BUSINESS_EMAIL,
  identifier: {
    '@type': 'PropertyValue',
    propertyID: 'SSM certificate',
    value: '202403000557 (JM0997416-U)',
  },
  potentialAction: BOOKING_ACTION,
  sameAs: [`${SITE_ORIGIN}/about.html`, `${SITE_ORIGIN}/facts.html`],
});

// Consulting JSON-LD (task 15.2): the WebPage, Organization and ReserveAction
// types the page had on `main`, holding only values the meta audit can source
// (Requirement 9.9). Left out until a fact backs them: the page name and
// description, dateModified, the publisher name and the action name.
const CONSULTING_JSONLD = Object.freeze({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  url: `${SITE_ORIGIN}/consulting`,
  inLanguage: 'ms',
  publisher: Object.freeze({
    '@type': 'Organization',
    url: `${SITE_ORIGIN}/`,
  }),
  potentialAction: BOOKING_ACTION,
});

// About JSON-LD (task 16.2): the AboutPage, Organization and PropertyValue
// types the page had on `main`, holding only values the meta audit can source
// (Requirements 9.8, 9.9). foundingDate is the `date` of
// claims/sources/business-start.yaml, carried over from the old about page
// and unconfirmed until task 17.3. Left out until a fact in
// claims/facts.yaml backs them: the page name, datePublished and
// dateModified, the organization name and alternateName, knowsAbout, the
// PostalAddress (Kedah, MY) and the founder Person (the owner's name). A
// Source_Record sources only its `date` field, so those strings cannot be
// sourced there.
const ABOUT_JSONLD = Object.freeze({
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  url: `${SITE_ORIGIN}/about.html`,
  inLanguage: 'en',
  mainEntity: Object.freeze({
    '@type': 'Organization',
    url: `${SITE_ORIGIN}/`,
    email: BUSINESS_EMAIL,
    foundingDate: '2023-12-30',
    identifier: Object.freeze({
      '@type': 'PropertyValue',
      propertyID: 'SSM certificate',
      value: '202403000557 (JM0997416-U)',
    }),
  }),
});

// Facts JSON-LD (task 16.3): the WebPage, Organization and PropertyValue
// types the page had on `main`, in one block with the Organization as the
// page's mainEntity, holding only values the meta audit can source
// (Requirements 9.8, 9.9). foundingDate is the `date` of
// claims/sources/business-start.yaml, unconfirmed until task 17.3. Left out
// until a fact in claims/facts.yaml backs them: the page name, datePublished
// and dateModified, the organization name, alternateName and legalName,
// knowsAbout, the PostalAddress (Kedah, MY) and the founder Person (the
// owner's name), so main's PostalAddress and Person types go too. propertyID
// is the fact's label in claims/facts.yaml.
const FACTS_JSONLD = Object.freeze({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  url: `${SITE_ORIGIN}/facts.html`,
  inLanguage: 'en',
  mainEntity: Object.freeze({
    '@type': 'Organization',
    url: `${SITE_ORIGIN}/`,
    email: BUSINESS_EMAIL,
    foundingDate: '2023-12-30',
    identifier: Object.freeze({
      '@type': 'PropertyValue',
      propertyID: 'SSM certificate',
      value: '202403000557 (JM0997416-U)',
    }),
  }),
});

// Changelog JSON-LD (task 16.4): the WebPage and Organization types the page
// had on `main`, holding only values the meta audit can source
// (Requirements 9.8, 9.9). datePublished is the `date` of
// claims/sources/changelog-2026-10-08.yaml (commit 1ef9d99, which first added
// the page), unconfirmed until task 17.3. Left out: the page name and
// description and the publisher name, which no fact in claims/facts.yaml
// backs, and dateModified. main's dateModified (2026-10-18) is older than
// main's last change to the page (b2ec0dd, 2026-10-27), and the rebuilt
// page's own date is its release date, which task 28.1 sets.
const CHANGELOG_JSONLD = Object.freeze({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  url: `${SITE_ORIGIN}/changelog.html`,
  inLanguage: 'en',
  datePublished: '2026-10-08',
  publisher: Object.freeze({
    '@type': 'Organization',
    url: `${SITE_ORIGIN}/`,
  }),
});

// Privacy JSON-LD (task 16.5): the WebPage, Organization and PropertyValue
// types the page had on `main`, holding only values the meta audit can source
// (Requirements 9.8, 9.9). datePublished and dateModified are the `date` of
// claims/sources/privacy-page.yaml, the "last updated" date the policy states
// (13 October 2026), unconfirmed until task 17.3. propertyID is the fact's
// label in claims/facts.yaml (main had "SSM Business Registration Number").
// Left out until a fact in claims/facts.yaml backs them: the page name and
// description, the publisher name and alternateName, and the PostalAddress
// (Kedah, MY), so main's PostalAddress type goes too.
const PRIVACY_JSONLD = Object.freeze({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  url: `${SITE_ORIGIN}/privacy.html`,
  inLanguage: 'en',
  datePublished: '2026-10-13',
  dateModified: '2026-10-13',
  publisher: Object.freeze({
    '@type': 'Organization',
    url: `${SITE_ORIGIN}/`,
    email: BUSINESS_EMAIL,
    identifier: Object.freeze({
      '@type': 'PropertyValue',
      propertyID: 'SSM certificate',
      value: '202403000557 (JM0997416-U)',
    }),
  }),
});

// Pages that carry a noindex robots meta tag (Requirement 9.7), by built path.
// They stay out of the sitemap (Requirement 9.5).
export const NOINDEX_PAGES = Object.freeze([
  '404.html',
  'book/index.html',
  'start-here.html',
  'oauth-callback.html',
  'bnm/index.html',
]);

// Core_Pages in requirements.md are the "core" group plus the "verification"
// group (about, facts, changelog).
const CORE_GROUPS = ['core', 'verification'];
const GROUPS = ['core', 'verification', 'utility', 'content'];
const LANGS = ['ms', 'en'];

export function isCorePage(page) {
  return CORE_GROUPS.includes(page.group);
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
      'Saya Akmal. Saya jalankan Kuisytihar Digital Hub seorang diri: iklan berbayar, akaun Threads dan audit funnel untuk SME. Mula dengan sesi semakan 30 minit.',
    jsonld: HOME_JSONLD,
    inHeaderNav: false, // the logo link already goes to index.html (Requirement 4.4)
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-01',
    ogImage: INTERIM_OG_IMAGE,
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
    // No JSON-LD: portfolio.html on main had none (task 16.1).
    inHeaderNav: true,
    inFooter: true,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-12-01',
    ogImage: INTERIM_OG_IMAGE,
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
    lastmod: '2026-12-01',
    ogImage: INTERIM_OG_IMAGE,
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
    lastmod: '2026-12-04',
    ogImage: INTERIM_OG_IMAGE,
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
    lastmod: '2026-12-04',
    ogImage: INTERIM_OG_IMAGE,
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
    lastmod: '2026-12-01',
    ogImage: INTERIM_OG_IMAGE,
  }),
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
    lastmod: '2026-11-30',
    ogImage: INTERIM_OG_IMAGE,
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
    ogImage: INTERIM_OG_IMAGE,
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
    ogImage: INTERIM_OG_IMAGE,
  }),
  record({
    // Frozen: the YouTube Hype guide merged into main on 2026-11-29 (3a1eabe).
    // Akmal: "everything go" (2026-12-01), so it ships as it is; moving it
    // onto the partials is task 24.2. Indexable and in the sitemap, as on main.
    id: 'youtube-hype',
    file: 'blog/youtube-hype/index.html',
    outPath: 'blog/youtube-hype/index.html',
    url: '/blog/youtube-hype/',
    lang: 'ms',
    group: 'utility',
    frozen: true,
    title: 'YouTube Hype: Panduan untuk Brand Malaysia | Kuisytihar',
    description: null,
    inHeaderNav: false,
    inFooter: false,
    indexable: true,
    inSitemap: true,
    lastmod: '2026-11-29',
    ogImage: null,
  }),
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
