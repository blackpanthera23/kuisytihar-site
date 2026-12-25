// The meta and styles audits on the blog index and the articles (loop week 0).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { isBlogPage, pages as manifestPages } from '../../site.manifest.js';
import * as meta from '../meta.js';
import * as styles from '../styles.js';

const ORIGIN = 'https://kuisytihar.com';
const URL = `${ORIGIN}/blog/kos-lead/`;
const IMAGE = `${ORIGIN}/og.jpg`;
const record = (fields) => ({ group: 'content', lang: 'ms', frozen: false, navLabel: null, ogImage: IMAGE, ...fields });
const HOME = record({ id: 'home', group: 'core', outPath: 'index.html', url: '/', canonical: `${ORIGIN}/`, navLabel: 'Laman utama', title: 'Laman' });
const INDEX = record({ id: 'blog', outPath: 'blog/index.html', url: '/blog/', canonical: `${ORIGIN}/blog/`, navLabel: 'Blog', title: 'Blog KDH', description: 'Senarai.' });
const POST = record({
  id: 'blog-kos-lead', postSlug: 'kos-lead', outPath: 'blog/kos-lead/index.html', url: '/blog/kos-lead/', canonical: URL,
  title: 'Kos lead | Kuisytihar', description: 'Berapa kos satu lead.', published: '2026-12-24', modified: '2026-12-25',
});
const PAGES = [HOME, INDEX, POST];
const FACTS = meta.factSetFrom([['KDH', 'Akmal']]);

const organization = () => ({ '@type': 'Organization', '@id': '#org', name: 'KDH', founder: { '@type': 'Person', '@id': '#akmal', name: 'Akmal' } });
const posting = (change = {}) => ({
  '@type': 'BlogPosting', headline: 'Berapa kos lead?', description: POST.description, inLanguage: 'ms',
  datePublished: POST.published, dateModified: POST.modified, image: IMAGE,
  author: { '@id': '#akmal' }, publisher: { '@id': '#org' }, mainEntityOfPage: { '@id': `${URL}#webpage` }, ...change,
});
const crumbs = (...items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
const POST_CRUMBS = [['Laman utama', HOME.canonical], ['Blog', INDEX.canonical], ['Berapa kos lead?', URL]];

function html(page, nodes, { type = 'article', published = POST.published, image = IMAGE, body = '' } = {}) {
  return `<!doctype html><html lang="ms"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>${page.title}</title>
<meta name="description" content="${page.description}"><link rel="canonical" href="${page.canonical}"><link rel="icon" href="f.svg"><meta name="theme-color" content="#000">
<meta property="og:title" content="x"><meta property="og:description" content="x"><meta property="og:type" content="${type}"><meta property="og:url" content="${page.canonical}">
<meta property="og:image" content="${image}"><meta name="twitter:card" content="summary">
<meta property="article:published_time" content="${published}"><meta property="article:modified_time" content="${POST.modified}">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes })}</script></head><body><h1>Berapa kos  lead?</h1>${body}</body></html>`;
}

const check = (nodes, options = {}, page = POST) =>
  meta.checkPage(html(page, nodes, options), { page, factSet: FACTS, pageUrls: meta.pageUrlSet(PAGES, ORIGIN), pages: PAGES });
const article = (change, options) => check([organization(), posting(change), crumbs(...POST_CRUMBS)], options);
const brief = (violations) => violations.map((v) => `${v.rule}: ${v.element}`);

test('isBlogPage covers the index and every article, not the other content pages', () => {
  const blog = manifestPages.filter(isBlogPage).map((page) => page.outPath);
  expect(blog).toContain('blog/index.html');
  expect(blog.every((path) => path.startsWith('blog/'))).toBe(true);
  expect(blog).toHaveLength(manifestPages.filter((page) => page.outPath.startsWith('blog/')).length);
});

describe('meta: articles', () => {
  test('a correct article passes', () => {
    expect(article()).toEqual([]);
  });

  test.each([
    ['headline', 'Lain'], ['description', 'Lain'], ['inLanguage', 'en'], ['dateModified', '2026-12-31'],
    ['datePublished', undefined], ['image', `${ORIGIN}/lain.jpg`], ['author', { '@id': '#lain' }], ['author', { name: 'Akmal' }],
    ['publisher', undefined], ['mainEntityOfPage', { '@id': '#lain' }],
  ])('a wrong or missing %s fails', (field, value) => {
    expect(brief(article({ [field]: value }))).toContain(`jsonld-article: BlogPosting ${field}`);
  });

  test('meta tags must agree with the BlogPosting', () => {
    expect(brief(article({}, { type: 'website' }))).toEqual(['jsonld-article: og:type']);
    expect(brief(article({}, { published: '2026-01-01' }))).toEqual(['jsonld-article: article:published_time']);
    expect(brief(article({}, { image: `${ORIGIN}/lain.jpg` }))).toEqual(['jsonld-article: og:image']);
  });

  test('a date before publication fails even when the manifest says the same', () => {
    const page = { ...POST, modified: '2026-12-01' };
    const found = check([organization(), posting({ dateModified: '2026-12-01' }), crumbs(...POST_CRUMBS)], {}, page);
    expect(found.map((v) => v.message)).toContain('dateModified is before datePublished');
  });

  test('no BlogPosting, or two, fails', () => {
    for (const nodes of [[], [posting(), posting()]]) {
      expect(brief(check([organization(), ...nodes, crumbs(...POST_CRUMBS)]))).toContain('jsonld-article: BlogPosting');
    }
  });

  test('any value the exact rules do not check still needs a fact entry', () => {
    expect(article({ wordCount: 900 }).map((v) => [v.rule, v.value])).toEqual([['jsonld-facts', '900']]);
    const rating = { '@type': 'AggregateRating', ratingValue: '5' };
    expect(check([organization(), posting(), crumbs(...POST_CRUMBS), rating]).map((v) => [v.rule, v.value])).toEqual([['jsonld-facts', '5']]);
  });

  test('breadcrumb: positions, names, targets and the last item', () => {
    const wrong = (...items) => brief(check([organization(), posting(), crumbs(...items)]));
    expect(wrong(['Utama', HOME.canonical], ...POST_CRUMBS.slice(1))).toEqual(['jsonld-breadcrumb: BreadcrumbList item 1']);
    expect(wrong(POST_CRUMBS[0], ['Blog', `${ORIGIN}/tiada/`], POST_CRUMBS[2])).toEqual(['jsonld-breadcrumb: BreadcrumbList item 2']);
    expect(wrong(...POST_CRUMBS.slice(0, 2))).toEqual(['jsonld-breadcrumb: BreadcrumbList']);
    const list = crumbs(...POST_CRUMBS);
    list.itemListElement[1].position = 5;
    expect(brief(check([organization(), posting(), list]))).toEqual(['jsonld-breadcrumb: BreadcrumbList item 2']);
    expect(brief(check([organization(), posting()]))).toEqual(['jsonld-breadcrumb: BreadcrumbList']);
  });
});

describe('meta: the blog index', () => {
  test('needs the breadcrumb and no BlogPosting', () => {
    expect(check([organization(), crumbs(...POST_CRUMBS.slice(0, 2))], { type: 'website' }, INDEX)).toEqual([]);
    expect(brief(check([organization()], { type: 'website' }, INDEX))).toEqual(['jsonld-breadcrumb: BreadcrumbList']);
  });
});

describe('run', () => {
  let root;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'blog-pages-'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));
  const write = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };

  test('both audits read articles and still exempt other content pages', () => {
    const other = record({ id: 'bnm', outPath: 'bnm/index.html', url: '/bnm/', canonical: `${ORIGIN}/bnm/` });
    const pages = [POST, other];
    write('claims/facts.yaml', '[KDH, Akmal]');
    write('src/tokens.pairs.json', JSON.stringify([{ fg: '#000', bg: '#fff', use: 'body' }]));
    write('dist/bnm/index.html', '<html><body style="color: red"></body></html>');
    write(
      `dist/${POST.outPath}`,
      html({ ...POST, title: 'Lain' }, [organization(), posting(), crumbs(...POST_CRUMBS)], { body: '<p style="margin: 4px">x</p><script src="https://cdn.example.com/x.js"></script>' }),
    );
    const context = { distDir: join(root, 'dist'), pages, siteOrigin: ORIGIN, log: () => {} };

    const fromMeta = meta.run({ ...context, repoRoot: root });
    expect(fromMeta.violations.filter((v) => v.rule === 'title').map((v) => v.page)).toEqual([POST.outPath]);
    expect(fromMeta.exempt.map((e) => e.page)).toEqual(['bnm/index.html']);

    const fromStyles = styles.run({ ...context, rootDir: root, approvedOrigins: [] });
    expect(fromStyles.violations.map((v) => `${v.page} ${v.rule}`)).toEqual([`${POST.outPath} origin`, `${POST.outPath} token-literal`]);
    expect(fromStyles.exempt.map((e) => e.page)).toEqual(['bnm/index.html']);
  });
});
