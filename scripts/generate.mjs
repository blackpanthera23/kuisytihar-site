// Generates public/sitemap.xml, public/robots.txt and public/llms.txt from
// site.manifest.js (Requirements 9.5, 9.6; design.md "Sitemap and robots
// consistency"), and public/404.html from the shared partials (task 17.1;
// Requirements 4.10, 9.7, 13.7, 16.2; see renderNotFound() below). It also
// writes the page files of the blog, blog/index.html and
// blog/<slug>/index.html (see renderBlogPages() below).
//
//   npm run generate                  write the files that changed
//   npm run generate -- --check       exit 1 if a file is stale or missing; never writes
//   npm run generate -- --out-dir <dir>
//                                     use <dir> instead of public/ and, for the
//                                     blog pages, the repository root (tests)
//
// The output is byte-stable: entries follow the manifest order, lines end in
// LF and each file ends with one newline, so --check is deterministic.
// Exit codes: 0 up to date or written, 1 stale (--check), 2 bad arguments or
// an invalid manifest.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BOOKING_URL, BUSINESS_EMAIL, pages as manifestPages, SITE_ORIGIN, validateManifest } from '../site.manifest.js';
import { BLOG_INDEX_ID } from '../build/blog.js';
import { hrefFor, loadPartials, pageContext, renderPage } from '../build/partials.js';

const ROOT = resolve(import.meta.dirname, '..');
const SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const USAGE = 'usage: node scripts/generate.mjs [--check] [--out-dir <dir>]';

const XML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (char) => XML_ESCAPES[char]);
}

// Lists every page that is indexable and in the sitemap, in manifest order,
// with the manifest's lastmod. Never invents a date: a listed page without
// lastmod throws.
export function renderSitemap(pages, origin = SITE_ORIGIN) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<urlset xmlns="${SITEMAP_NS}">`,
  ];
  for (const page of pages) {
    if (page.inSitemap !== true || page.indexable !== true) continue;
    if (typeof page.lastmod !== 'string' || page.lastmod === '') {
      throw new Error(`${page.id}: inSitemap is true but lastmod is empty`);
    }
    lines.push(
      '  <url>',
      `    <loc>${escapeXml(origin + page.url)}</loc>`,
      `    <lastmod>${escapeXml(page.lastmod)}</lastmod>`,
      '  </url>',
    );
  }
  lines.push('</urlset>');
  return `${lines.join('\n')}\n`;
}

// AI search and answer-engine crawlers. Naming them explicitly lets the site
// be read and cited by AI search (AEO/GEO) while every indexable page stays
// allowed. RFC 9309: consecutive User-agent lines share the rules that follow.
export const AI_SEARCH_AGENTS = Object.freeze([
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'Google-Extended',
  'Applebot-Extended',
]);

// Allows crawling, disallows the /book/ short link (the manifest's "book"
// page, Requirements 9.6 and 13.1), names the AI search crawlers and the
// sitemap.
export function renderRobots(pages, origin = SITE_ORIGIN) {
  const book = pages.find((page) => page.id === 'book');
  if (!book || typeof book.url !== 'string' || book.url === '') {
    throw new Error('site.manifest.js has no "book" page with a url; robots.txt needs it for Disallow');
  }
  const lines = [
    'User-agent: *',
    'Allow: /',
    '',
    `# ${book.url} is a short link that redirects to Google Calendar.`,
    `Disallow: ${book.url}`,
    '',
    '# AI search and answer-engine crawlers: allowed to read and cite the site.',
    ...AI_SEARCH_AGENTS.map((agent) => `User-agent: ${agent}`),
    'Allow: /',
    `Disallow: ${book.url}`,
    '',
    `Sitemap: ${origin}/sitemap.xml`,
  ];
  return `${lines.join('\n')}\n`;
}

// llms.txt (llmstxt.org): a compact Markdown map of the site for AI agents
// and answer engines. Page entries come from the manifest so titles, URLs and
// descriptions stay in one source; the service, session and fact lines mirror
// index.html, consulting.html, about.html and facts.html.
export function renderLlmsTxt(pages, origin = SITE_ORIGIN) {
  const lines = [
    '# Kuisytihar Digital Hub (KDH)',
    '',
    '> Kuisytihar Digital Hub is a one-person digital marketing business in Kedah, Malaysia, run by Akmal. It helps SME owners in Malaysia with paid lead generation on Meta and Google, TikTok Ads, Shopee Ads, Threads account management, and growth audit and consultation. The site is written mainly in Bahasa Melayu, with verification pages in English.',
    '',
    `- Website: ${origin}/`,
    `- Business email: ${BUSINESS_EMAIL}`,
    `- Booking calendar (30-minute funnel review on Google Meet): ${BOOKING_URL}`,
    '',
    '## Services',
    '',
    '- Iklan berbayar untuk lead (Paid Lead Generation): Meta or Google ad campaigns planned from the offer and how leads are followed up, including campaign structure, audience, creative angles and ad copy.',
    '- Iklan TikTok (TikTok Ads): TikTok ad campaigns that test several hooks and short videos, including campaign structure, audience, short video scripts and ad copy.',
    '- Iklan Shopee (Shopee Ads): Shopee ads for a seller\'s shop, including which products to advertise, keywords, budgets and a check of product titles and pictures.',
    '- Pengurusan akaun Threads (Threads Account Management): content angles, posts and comment replies on the client Threads account, on a fixed schedule.',
    '- Audit dan konsultasi pertumbuhan (Growth Audit and Consultation): funnel and offer review, ad and content diagnosis, competitor patterns and a priority list.',
    '',
    '## Review session',
    '',
    `- 30 minutes on Google Meet, Monday to Friday, 09:00 to 17:00 Asia/Kuala_Lumpur, in Bahasa Melayu and English. Book up to 60 days ahead with at least 4 hours notice: ${origin}/consulting`,
    '- The session is a review of the funnel, not campaign or Threads work done for the client.',
    '',
    '## Pages',
    '',
  ];
  for (const page of pages) {
    if (page.indexable !== true) continue;
    const url = `${origin}${page.url}`;
    lines.push(page.description ? `- [${page.title}](${url}): ${page.description}` : `- [${page.title}](${url})`);
  }
  lines.push(
    '',
    '## Company facts',
    '',
    '- Business name: Kuisytihar Digital Hub (KDH)',
    '- Entity type: sole proprietorship, registered with the Companies Commission of Malaysia (SSM)',
    '- SSM certificate: 202403000557 (JM0997416-U)',
    '- Registered state: Kedah, Malaysia',
    '- Owner and operator: Akmal, with no staff',
    '- Business operations started: 30 December 2023',
    '- Registered with SSM: 2 January 2024',
    '- Domain registered: 16 March 2025',
    '- Static build: 16 September 2026',
    `- Verification pages: ${origin}/about.html and ${origin}/facts.html`,
    '',
    '## Notes',
    '',
    '- This is a static site with no tracking scripts and no third-party embeds, as stated on the facts page.',
    '- Portfolio work is shown without client names or result figures unless written permission exists; no client results are claimed.',
    '',
  );
  return lines.join('\n');
}

// The stylesheet entry whose @layer order and @import list the 404 page
// copies (task 17.1).
export const STYLE_ENTRY = 'src/ukur.css';

// The site CSS as one string for an inline <style>: the @layer order
// statement from src/ukur.css, then each file it imports, in import order
// and byte for byte (src/tokens.css, src/base.css and the two ukur files).
// Reading the entry instead of hard-coding the list keeps the 404 page in
// step with src/ukur.js.
export function inlineCss(rootDir = ROOT) {
  const entry = readFileSync(join(rootDir, STYLE_ENTRY), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const layerOrder = entry.match(/@layer\s+[^;{]+;/);
  if (!layerOrder) throw new Error(`${STYLE_ENTRY} has no @layer order statement`);
  const imports = [...entry.matchAll(/@import\s+["']\.\/([^"']+\.css)["']\s*;/g)].map((m) => `src/${m[1]}`);
  if (imports.length === 0) throw new Error(`${STYLE_ENTRY} imports no stylesheet`);
  const parts = [layerOrder[0].replace(/\s+/g, ' ')];
  for (const file of imports) {
    const css = readFileSync(join(rootDir, file), 'utf8');
    if (/<\/style/i.test(css)) throw new Error(`${file} contains "</style", which would end the inline <style>`);
    parts.push(`/* ${file} */\n${css.replace(/\s+$/, '')}`);
  }
  return parts.join('\n');
}

// The 404 page template (Requirements 4.10, 13.7, 16.2; design.md "404
// template"). It renders through the shared partials and renderPage(), so the
// header and footer match every other page.
//   - Absolute URLs come from the render context: build/partials.js hrefFor()
//     returns SITE_ORIGIN + url for every link on the page whose outPath is
//     404.html, and links.home and links.session below use the same function.
//     GitHub Pages serves 404.html at any depth, so a relative link would
//     break. assertAbsoluteUrls() then checks the output and throws on any
//     relative or root-relative href, src or content URL.
//   - No <script>: the nav stays the visible list of links (partials/nav.html
//     without the src/site.js enhancement). The head partial renders the
//     canonical, noindex and Open Graph tags from the manifest record.
//   - CSS: inlineCss(), one <style> element. When src/tokens.css changes
//     (task 21 replaces the placeholder greys), run npm run generate again;
//     generate --check reports public/404.html stale until then.
//   - Copy: navigation text only, no fact about KDH, so no Claim.
export const NOT_FOUND_TEMPLATE = `<!doctype html>
<html lang="{{page.lang}}" class="ukur">
<head>
  {{> head-meta }}
  <style>
{{{css}}}
  </style>
</head>
<body>
  {{> ukur-header }}
  <main id="main">
    <section data-section="not-found" data-layout="stack" data-first-view>
      <h1>Halaman ini <span class="blok"><span>tidak dijumpai</span></span></h1>
      <div class="prose">
        <p>Alamat yang anda buka tiada di kuisytihar.com. Mungkin pautan itu sudah lama, atau ada huruf yang tersalah taip.</p>
        <p>Anda boleh mula semula dari laman utama, atau baca dulu apa yang berlaku dalam sesi semakan sebelum anda tempah.</p>
        <p class="next-step"><a href="{{links.home}}">Kembali ke laman utama</a></p>
        <p><a href="{{links.session}}">Baca tentang sesi semakan</a></p>
      </div>
    </section>
  </main>
  {{> ukur-footer }}
</body>
</html>
`;

const URL_ATTRIBUTES = /\s(?:href|src|srcset|poster|action|content)="([^"]*)"/g;

// Throws when the rendered 404 page holds a <script> or a URL that is not an
// absolute origin URL, an external https URL, mailto: or an in-page fragment.
// content="" is only checked when it looks like a URL.
export function assertAbsoluteUrls(html, origin = SITE_ORIGIN) {
  if (/<script\b/i.test(html)) throw new Error('404.html: rendered page contains <script>');
  for (const match of html.matchAll(URL_ATTRIBUTES)) {
    const value = match[1];
    const isContent = match[0].trimStart().startsWith('content=');
    if (isContent && !/^(?:\/|\.|https?:)/.test(value)) continue;
    if (value.startsWith(`${origin}/`) || value.startsWith('mailto:') || value.startsWith('#')) continue;
    if (/^https:\/\//.test(value) && !value.startsWith(origin)) continue;
    throw new Error(`404.html: "${value}" is not an absolute ${origin} URL`);
  }
}

// Renders public/404.html from the "not-found" manifest record.
export function renderNotFound(pages, { origin = SITE_ORIGIN, rootDir = ROOT } = {}) {
  const page = pages.find((p) => p.id === 'not-found');
  if (!page) throw new Error('site.manifest.js has no "not-found" page');
  if (page.outPath !== '404.html') throw new Error(`not-found: outPath must be 404.html, got ${page.outPath}`);
  const byId = (id) => {
    const target = pages.find((p) => p.id === id);
    if (!target) throw new Error(`site.manifest.js has no "${id}" page; 404.html links to it`);
    return hrefFor(page, target);
  };
  const context = {
    ...pageContext(page, pages),
    css: inlineCss(rootDir),
    links: { home: byId('home'), session: byId('consulting') },
  };
  const html = renderPage(NOT_FOUND_TEMPLATE, context, loadPartials());
  assertAbsoluteUrls(html, origin);
  return html;
}

// The page file Vite needs for each blog page. The same few lines for every
// article: the text stays in content/blog/<slug>.md and the markup in
// partials/, so a new article is one Markdown file plus `npm run generate`.
export function renderBlogPage(page) {
  const root = posix.relative(posix.dirname(page.file), '.');
  const partial = page.id === BLOG_INDEX_ID ? 'blog-index' : 'blog-article';
  return `<!doctype html>
{{!-- Written by scripts/generate.mjs. Do not edit: the article is in content/blog/, the markup in partials/${partial}.html. --}}
<html lang="{{page.lang}}">
<head>
  {{> head-meta }}
  <script type="module" src="${root}/src/main.js"></script>
  <link rel="stylesheet" href="${root}/src/blog.css">
</head>
<body>
  {{> header }}
  {{> ${partial} }}
  {{> footer }}
</body>
</html>
`;
}

export function renderBlogPages(pages) {
  return pages
    .filter((page) => page.id === BLOG_INDEX_ID || page.postSlug)
    .map((page) => ({ name: page.file, content: renderBlogPage(page), root: true }));
}

// Files with root: true belong at the repository root, the others in public/.
export function renderAll(pages, origin = SITE_ORIGIN) {
  return [
    { name: 'sitemap.xml', content: renderSitemap(pages, origin) },
    { name: 'robots.txt', content: renderRobots(pages, origin) },
    { name: 'llms.txt', content: renderLlmsTxt(pages, origin) },
    { name: '404.html', content: renderNotFound(pages, { origin }) },
    ...renderBlogPages(pages),
  ];
}

function parseArgs(argv) {
  const options = { check: false, outDir: join(ROOT, 'public'), rootDir: ROOT };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') {
      options.check = true;
    } else if (arg === '--out-dir') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) throw new Error('--out-dir needs a directory');
      options.outDir = resolve(value);
      options.rootDir = options.outDir;
      i += 1;
    } else if (arg.startsWith('--out-dir=')) {
      const value = arg.slice('--out-dir='.length);
      if (!value) throw new Error('--out-dir needs a directory');
      options.outDir = resolve(value);
      options.rootDir = options.outDir;
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  return options;
}

// 1-based number of the first line that differs, for the --check report.
function firstDifferentLine(current, expected) {
  const a = current.split('\n');
  const b = expected.split('\n');
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    if (a[i] !== b[i]) return i + 1;
  }
  return 1;
}

function display(path) {
  const rel = relative(process.cwd(), path);
  return rel && !rel.startsWith('..') ? rel : path;
}

// Returns the exit code instead of exiting, so tests can call it.
export function main(argv = process.argv.slice(2), { pages = manifestPages, origin = SITE_ORIGIN } = {}) {
  let options;
  let files;
  try {
    options = parseArgs(argv);
    validateManifest(pages);
    files = renderAll(pages, origin);
  } catch (error) {
    console.error(`generate: ${error.message}`);
    if (!options) console.error(USAGE);
    return 2;
  }

  let stale = 0;
  for (const file of files) {
    const path = join(file.root ? options.rootDir : options.outDir, file.name);
    const expected = Buffer.from(file.content, 'utf8');
    const current = existsSync(path) ? readFileSync(path) : null;
    if (current !== null && current.equals(expected)) {
      console.log(`up to date  ${display(path)}`);
      continue;
    }
    if (options.check) {
      stale += 1;
      const where = current === null
        ? 'missing'
        : `differs from line ${firstDifferentLine(current.toString('utf8'), file.content)}`;
      console.error(`stale       ${display(path)} (${where})`);
      continue;
    }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, expected);
    console.log(`wrote       ${display(path)}`);
  }

  if (stale > 0) {
    console.error(`generate --check: ${stale} file(s) out of date with site.manifest.js. Run npm run generate and commit the result.`);
    return 1;
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main();
}
