// Blog articles: content/blog/*.md -> build/blog.js -> partials ->
// blog/<slug>/index.html. The articles are not Core_Pages, so the nav, meta
// and booking audits skip them; the last block here runs those checks on the
// real pages instead.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { checkDocument as checkNav } from '../audits/nav.js';
import { primaryCtaElements } from '../audits/booking.js';
import { parseDocument } from '../audits/lib/html.js';
import { BLOG_INDEX_ID, formatDate, headingId, loadPosts, parsePost, POSTS_DIR, readingMinutes, renderBody } from '../build/blog.js';
import { loadPartials, pageContext, renderPage, resolveContentLink } from '../build/partials.js';
import { renderBlogPage } from '../scripts/generate.mjs';
import { pages, SITE_ORIGIN } from '../site.manifest.js';

const FRONT = `title: "Tajuk ujian"
description: "Ringkasan ujian."
tag: "Ujian"
untuk: "Pembaca ujian"
date: "2026-12-24"
lead: "Jawapan pendek."
peta:
  title: "Peta ujian"
  steps:
    - { label: "A", title: "Satu" }
    - { label: "B", title: "Dua" }`;
const post = (front = FRONT, body = 'Isi artikel.') => `---\n${front}\n---\n\n${body}\n`;

describe('parsePost', () => {
  test('reads an article and fills the defaults', () => {
    const parsed = parsePost(post(), 'tajuk-ujian');
    expect(parsed).toMatchObject({
      slug: 'tajuk-ujian',
      seoTitle: 'Tajuk ujian | Kuisytihar',
      date: '2026-12-24',
      updated: '2026-12-24',
      draft: false,
      sources: [],
      checked: null,
      minutes: 1,
    });
  });

  test('an unquoted date is still read as a date string', () => {
    expect(parsePost(post(FRONT.replace('"2026-12-24"', '2026-12-24')), 'a').date).toBe('2026-12-24');
  });

  test('lists every problem with the file name', () => {
    const broken = FRONT.replace('"Ujian"', '""').replace('2026-12-24', '2026-02-30');
    expect(() => parsePost(post(broken), 'rosak')).toThrow(/content\/blog\/rosak\.md:[\s\S]*empty field "tag"[\s\S]*"date" must be/);
  });

  test.each([
    ['no front matter', 'Isi sahaja.', 'a', 'no front matter'],
    ['a bad file name', post(), 'Tajuk Saya', 'the file name may hold only'],
    ['an empty article', post(FRONT, ''), 'a', 'the article has no text'],
    ['updated before date', post(`${FRONT}\nupdated: "2026-12-01"`), 'a', '"updated" is earlier'],
    ['a source without https', post(`${FRONT}\nchecked: "2026-12-24"\nsources: [{ name: "X", url: "http://x.my" }]`), 'a', 'source 1 needs'],
    ['sources without a checked date', post(`${FRONT}\nsources: [{ name: "X", url: "https://x.my" }]`), 'a', '"checked" must be'],
  ])('refuses %s', (_name, source, slug, message) => {
    expect(() => parsePost(source, slug)).toThrow(message);
  });
});

describe('renderBody', () => {
  const render = (body, options) => renderBody(body, { slug: 'ujian', ...options });

  test('steps, note, message, sum and table get their own markup', () => {
    expect(render('1. Satu\n2. Dua')).toContain('<ol class="langkah">');
    expect(render('> Nota')).toContain('<div class="nota"><p>Nota</p>');
    expect(render('```mesej Hari 1\nHi <b>\n\nOkay?\n```')).toBe(
      '<figure class="mesej"><figcaption>Hari 1</figcaption><blockquote><p>Hi &lt;b&gt;</p><p>Okay?</p></blockquote></figure>\n',
    );
    expect(render('```kira Contoh\nHarga | RM10\n= Untung | RM4\n```')).toContain('<div class="kiraan__hasil"><dt>Untung</dt><dd>RM4</dd></div>');
    const table = parseDocument(render('Jadual: Nama\n\n| A | B |\n|---|---|\n| x | y |'));
    expect(table.querySelector('caption').textContent).toBe('Nama');
    expect([...table.querySelectorAll('th')].map((th) => th.getAttribute('scope'))).toEqual(['col', 'col', 'row']);
  });

  test('links go through resolveLink, external links stay https', () => {
    const resolveLink = (href) => `../${href.split(':')[1]}.html`;
    expect(render('[a](page:about)', { resolveLink })).toContain('<a href="../about.html">a</a>');
    expect(render('[a](https://x.my)')).toContain('<a href="https://x.my" rel="noopener">a</a>');
  });

  test.each([
    ['raw HTML', 'Teks <b>tebal</b>', 'raw HTML is not allowed'],
    ['a script', '<script>alert(1)</script>', 'raw HTML is not allowed'],
    ['an image', '![x](https://x.my/a.png)', 'images are not supported'],
    ['a javascript: link', '[x](javascript:alert(1))', 'must start with'],
    ['a root-absolute link', '[x](/about.html)', 'must start with'],
    ['an h1', '# Tajuk', 'use ## or ###'],
    ['a repeated heading', '## Sama\n\n## Sama', 'two headings give the same anchor'],
    ['a table with no caption', '| A | B |\n|---|---|\n| x | y |', 'needs a "Jadual: ..." line'],
    ['an unknown block', '```js\n1\n```', 'must start with ```mesej or ```kira'],
    ['a broken sum line', '```kira X\nHarga RM10\n```', 'is not "label | value"'],
  ])('refuses %s', (_name, body, message) => {
    expect(() => render(body)).toThrow(message);
  });
});

describe('helpers', () => {
  test('formatDate, readingMinutes and headingId', () => {
    expect(formatDate('2026-08-05')).toBe('5 Ogos 2026');
    expect(readingMinutes('satu dua')).toBe(1);
    expect(readingMinutes('kata '.repeat(401))).toBe(3);
    expect(headingId('Perlu ke bagi harga terus?')).toBe('perlu-ke-bagi-harga-terus');
  });

  test('a link to a page or article that does not exist throws', () => {
    const from = pages.find((page) => page.id === BLOG_INDEX_ID);
    expect(resolveContentLink(from, 'page:consulting#kira')).toBe('../consulting.html#kira');
    expect(() => resolveContentLink(from, 'blog:tak-wujud')).toThrow('points to no page');
  });
});

describe('loadPosts', () => {
  let dir;
  afterEach(() => dir && rmSync(dir, { recursive: true, force: true }));

  function folder(files) {
    dir = mkdtempSync(join(tmpdir(), 'kdh-blog-'));
    mkdirSync(join(dir, 'img'));
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    return dir;
  }

  test('newest first; the template and drafts are left out', () => {
    const at = (date) => post(FRONT.replace('2026-12-24', date));
    const found = loadPosts(folder({
      '_template.md': 'bukan artikel',
      'lama.md': at('2026-01-02'),
      'baru.md': at('2026-05-02'),
      'draf.md': post(`${FRONT}\ndraft: true`),
    }));
    expect(found.map((item) => item.slug)).toEqual(['baru', 'lama']);
    expect(found[0].cover).toBeNull();
  });

  test('a cover drawing with a hex colour is refused', () => {
    const files = { 'a.md': post(), 'img/a.svg': '<svg aria-hidden="true"><path fill="#fff" /></svg>' };
    expect(() => loadPosts(folder(files))).toThrow('a hex colour');
  });

  test('the template is a valid draft, so a copy of it works', () => {
    const template = readFileSync(join(POSTS_DIR, '_template.md'), 'utf8');
    const parsed = parsePost(template, 'salinan');
    expect(parsed.draft).toBe(true);
    expect(() => renderBody(parsed.body, { slug: 'salinan' })).not.toThrow();
  });
});

describe('the real blog pages', () => {
  const partials = loadPartials();
  const files = new Set(pages.map((page) => page.outPath));
  const blogPages = pages.filter((page) => page.id === BLOG_INDEX_ID || page.postSlug);
  const render = (page) => parseDocument(renderPage(renderBlogPage(page), pageContext(page, pages), partials));

  test('every published article has a page record and a page file', () => {
    expect(pages.filter((page) => page.postSlug).map((page) => page.postSlug)).toEqual(loadPosts().map((item) => item.slug));
    for (const page of blogPages) expect(existsSync(page.file), page.file).toBe(true);
  });

  test.each(blogPages.map((page) => [page.outPath, page]))('%s has the shared layout, one CTA and complete metadata', (_name, page) => {
    const document = render(page);
    expect(checkNav(document, { outPath: page.outPath, page, pages, files, siteOrigin: SITE_ORIGIN })).toEqual([]);
    expect(primaryCtaElements(document)).toHaveLength(1);
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(document.querySelector('title').textContent).toBe(page.title);
    expect(document.querySelector('link[rel="canonical"]').getAttribute('href')).toBe(`${SITE_ORIGIN}${page.url}`);
    expect([...page.title].length).toBeLessThanOrEqual(60);
    expect([...page.description].length).toBeLessThanOrEqual(160);
    const type = document.querySelector('meta[property="og:type"]').getAttribute('content');
    expect(type).toBe(page.postSlug ? 'article' : 'website');
  });

  test('an article states its author, dates and place in the site as JSON-LD', () => {
    const page = blogPages.find((item) => item.postSlug);
    const graph = JSON.parse(render(page).querySelector('script[type="application/ld+json"]').textContent)['@graph'];
    const article = graph.find((node) => node['@type'] === 'BlogPosting');
    expect(article).toMatchObject({ datePublished: page.published, dateModified: page.modified, inLanguage: 'ms' });
    expect(graph.some((node) => node['@id'] === article.author['@id'] || node.founder?.['@id'] === article.author['@id'])).toBe(true);
    expect(graph.find((node) => node['@type'] === 'BreadcrumbList').itemListElement).toHaveLength(3);
  });

  test('the index lists every article', () => {
    const index = render(blogPages.find((page) => page.id === BLOG_INDEX_ID));
    expect([...index.querySelectorAll('.senarai__teks h2 a')].map((a) => a.textContent)).toEqual(loadPosts().map((item) => item.title));
  });
});
