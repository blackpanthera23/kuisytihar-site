// Blog content for kuisytihar.com: one Markdown file per article in
// content/blog/, turned into page records and render contexts.
//
//   content/blog/<slug>.md   front matter (YAML) + Markdown body
//   content/blog/_*.md       ignored (the template)
//   content/blog/img/<slug>.svg   cover drawing for the index, optional
//
// Readers:
//   - site.manifest.js turns every published article into a PageRecord, so
//     the sitemap, llms.txt, the build inputs and the audits pick it up.
//   - build/partials.js passes articleContext() to partials/blog-article.html
//     and blogIndexContext() to partials/blog-index.html.
//   - scripts/generate.mjs writes the small page files Vite needs
//     (blog/<slug>/index.html); they hold no article text.
//
// This module must not import site.manifest.js, which imports it.
//
// A mistake in an article throws with the file name, so it fails the build
// instead of publishing a broken page. Raw HTML in an article is refused:
// everything on the page goes through the renderer below.
//
// Markdown the renderer treats in its own way:
//   1. 2. 3.             numbered steps
//   > text               a note box
//   | table |            needs a line "Jadual: ..." just above it (caption)
//   ```mesej Label       a sample chat message, shown as a bubble
//   ```kira Label        a worked sum: "label | value" per line; a line that
//                        starts with "=" is the result
//   [text](page:consulting)   link to a page by its manifest id
//   [text](page:consulting#kira)  the same, with an anchor
//   [text](blog:slug)         link to another article
//   [text](https://...)       external link

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';
import { parse as parseYaml } from 'yaml';

export const POSTS_DIR = fileURLToPath(new URL('../content/blog', import.meta.url));
export const BLOG_INDEX_ID = 'blog';
export const WORDS_PER_MINUTE = 200;
export const MAX_RELATED = 3;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const FRONT_MATTER = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
const REQUIRED = ['title', 'description', 'tag', 'untuk', 'date', 'lead'];
const MONTHS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];

// What a cover drawing may not hold (the rules of build/portfolio.js).
const COVER_FORBIDDEN = [
  [/#[0-9a-f]{3,8}\b/i, 'a hex colour; use currentColor or a class'],
  [/\sstyle\s*=/i, 'a style attribute'],
  [/<script|\son[a-z]+\s*=/i, 'a script or an event handler'],
  [/\s(?:xlink:)?href\s*=/i, 'a link'],
  [/\sid\s*=/i, 'an id, which could repeat on the page'],
];

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

function isFilled(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// "2026-12-24" -> "24 Dis 2026".
export function formatDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

function isIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function readingMinutes(text) {
  const words = String(text).split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

// Reads one article. Returns the post, or throws listing every problem.
export function parsePost(source, slug) {
  const file = `content/blog/${slug}.md`;
  const match = FRONT_MATTER.exec(String(source).replace(/\r\n/g, '\n'));
  if (!match) throw new Error(`${file}: no front matter (the block between two "---" lines at the top)`);
  let data;
  try {
    data = parseYaml(match[1]) ?? {};
  } catch (error) {
    throw new Error(`${file}: front matter is not valid YAML: ${error.message}`, { cause: error });
  }
  const body = match[2].trim();
  const problems = [];

  if (!SLUG.test(slug)) problems.push('the file name may hold only a-z, 0-9 and "-"');
  for (const field of REQUIRED) if (!isFilled(data[field])) problems.push(`empty field "${field}"`);
  for (const field of ['date', 'updated']) {
    if (data[field] !== undefined && !isIsoDate(data[field])) problems.push(`"${field}" must be a YYYY-MM-DD date`);
  }
  if (isIsoDate(data.date) && isIsoDate(data.updated) && data.updated < data.date) {
    problems.push('"updated" is earlier than "date"');
  }
  if (data.draft !== undefined && typeof data.draft !== 'boolean') problems.push('"draft" must be true or false');
  if (body === '') problems.push('the article has no text');

  const steps = data.peta?.steps;
  if (!isFilled(data.peta?.title) || !Array.isArray(steps) || steps.length < 2) {
    problems.push('"peta" needs a title and at least two steps');
  } else {
    steps.forEach((step, i) => {
      if (!isFilled(step?.label) || !isFilled(step?.title)) problems.push(`peta step ${i + 1} needs a label and a title`);
    });
  }

  const sources = data.sources ?? [];
  if (!Array.isArray(sources)) problems.push('"sources" must be a list');
  else {
    sources.forEach((item, i) => {
      if (!isFilled(item?.name) || !/^https:\/\/\S+$/.test(item?.url ?? '')) {
        problems.push(`source ${i + 1} needs a name and an https:// url`);
      }
    });
    if (sources.length > 0 && !isIsoDate(data.checked)) problems.push('"checked" must be the YYYY-MM-DD date the sources were read');
  }

  if (problems.length > 0) throw new Error(`${file}:\n- ${problems.join('\n- ')}`);
  return Object.freeze({
    slug,
    title: data.title.trim(),
    seoTitle: isFilled(data.seo_title) ? data.seo_title.trim() : `${data.title.trim()} | Kuisytihar`,
    description: data.description.trim(),
    tag: data.tag.trim(),
    untuk: data.untuk.trim(),
    lead: data.lead.trim(),
    date: data.date,
    updated: data.updated ?? data.date,
    draft: data.draft === true,
    peta: Object.freeze({ title: data.peta.title, steps: Object.freeze(steps) }),
    sources: Object.freeze(sources),
    checked: data.checked ?? null,
    body,
    minutes: readingMinutes(`${data.lead} ${body}`),
  });
}

function readCover(slug, dir) {
  const path = join(dir, 'img', `${slug}.svg`);
  if (!existsSync(path)) return null;
  const svg = readFileSync(path, 'utf8').trim();
  if (!/^<svg\b[^>]*\saria-hidden="true"[^>]*>[\s\S]*<\/svg>$/.test(svg)) {
    throw new Error(`content/blog/img/${slug}.svg: must be one <svg> with aria-hidden="true"`);
  }
  for (const [pattern, reason] of COVER_FORBIDDEN) {
    if (pattern.test(svg)) throw new Error(`content/blog/img/${slug}.svg: holds ${reason}`);
  }
  return svg;
}

// Every published article, newest first (then by slug, so the order never
// depends on the file system). Drafts are left out.
export function loadPosts(dir = POSTS_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md') && !name.startsWith('_'))
    .map((name) => {
      const slug = name.slice(0, -'.md'.length);
      return { ...parsePost(readFileSync(join(dir, name), 'utf8'), slug), cover: readCover(slug, dir) };
    })
    .filter((post) => !post.draft)
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

// "Soalan lazim" -> "soalan-lazim".
export function headingId(text) {
  return text
    .toLowerCase()
    .replace(/&[a-z#0-9]+;/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

function renderMessage(label, text) {
  const paragraphs = text
    .trim()
    .split(/\n\s*\n/)
    .map((part) => `<p>${escapeHtml(part.trim()).replace(/\n/g, '<br>')}</p>`);
  return `<figure class="mesej"><figcaption>${escapeHtml(label)}</figcaption><blockquote>${paragraphs.join('')}</blockquote></figure>\n`;
}

function renderSum(label, text) {
  const rows = text.trim().split('\n').map((line) => {
    const result = line.startsWith('=');
    const cells = line.replace(/^=\s*/, '').split('|').map((cell) => cell.trim());
    if (cells.length !== 2 || cells.some((cell) => cell === '')) throw new Error(`kira block: "${line}" is not "label | value"`);
    return `<div${result ? ' class="kiraan__hasil"' : ''}><dt>${escapeHtml(cells[0])}</dt><dd>${escapeHtml(cells[1])}</dd></div>`;
  });
  return `<figure class="kiraan"><figcaption>${escapeHtml(label)}</figcaption><dl>${rows.join('')}</dl></figure>\n`;
}

const CAPTION = /^Jadual:\s+/;

// Markdown -> HTML. resolveLink(href) returns the final href for "page:" and
// "blog:" links and throws for an unknown target.
export function renderBody(body, { slug = 'artikel', resolveLink = (href) => href } = {}) {
  const fail = (message) => {
    throw new Error(`content/blog/${slug}.md: ${message}`);
  };
  const ids = new Set();
  const md = new Marked({ gfm: true });

  md.use({
    renderer: {
      html({ text }) {
        return fail(`raw HTML is not allowed: ${text.trim().slice(0, 60)}`);
      },
      image() {
        return fail('images are not supported in the article text yet');
      },
      heading({ tokens, depth, text }) {
        if (depth !== 2 && depth !== 3) return fail(`use ## or ### headings only: "${text}"`);
        const id = headingId(text);
        if (id === '' || ids.has(id)) return fail(`two headings give the same anchor "${id}"`);
        ids.add(id);
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link({ href, tokens }) {
        const text = this.parser.parseInline(tokens);
        if (/^(?:page|blog):/.test(href)) return `<a href="${escapeHtml(resolveLink(href))}">${text}</a>`;
        if (/^#[\p{L}\p{N}-]+$/u.test(href)) return `<a href="${escapeHtml(href)}">${text}</a>`;
        if (/^https:\/\//.test(href)) return `<a href="${escapeHtml(href)}" rel="noopener">${text}</a>`;
        return fail(`link "${href}" must start with page:, blog:, # or https://`);
      },
      list(token) {
        const items = token.items.map((item) => `<li>${this.parser.parse(item.tokens)}</li>`).join('\n');
        return token.ordered ? `<ol class="langkah">\n${items}\n</ol>\n` : `<ul>\n${items}\n</ul>\n`;
      },
      blockquote({ tokens }) {
        return `<div class="nota">${this.parser.parse(tokens)}</div>\n`;
      },
      code({ text, lang }) {
        const [, kind, label] = /^(\S+)\s*(.*)$/.exec(lang ?? '') ?? [];
        if (kind === 'mesej') return renderMessage(label || 'Contoh mesej', text);
        if (kind === 'kira') return renderSum(label || 'Contoh kiraan', text);
        return fail('a ``` block must start with ```mesej or ```kira');
      },
      table({ header, rows, caption }) {
        if (!caption) return fail(`the table "${header.map((cell) => cell.text).join(' | ')}" needs a "Jadual: ..." line above it`);
        const inline = (cell) => this.parser.parseInline(cell.tokens);
        const head = header.map((cell) => `<th scope="col">${inline(cell)}</th>`).join('');
        const body = rows
          .map((row) => `<tr>${row.map((cell, i) => (i === 0 ? `<th scope="row">${inline(cell)}</th>` : `<td>${inline(cell)}</td>`)).join('')}</tr>`)
          .join('\n');
        return `<div class="jadual" tabindex="0" role="region" aria-label="${escapeHtml(caption)}"><table>\n<caption>${escapeHtml(caption)}</caption>\n<thead><tr>${head}</tr></thead>\n<tbody>\n${body}\n</tbody>\n</table></div>\n`;
      },
    },
  });

  // Move each "Jadual: ..." paragraph into the table right after it.
  const tokens = md.lexer(body);
  const blocks = [];
  for (const token of tokens) {
    if (token.type === 'space') continue;
    const previous = blocks.at(-1);
    if (token.type === 'table' && previous?.type === 'paragraph' && CAPTION.test(previous.text)) {
      blocks.pop();
      token.caption = previous.text.replace(CAPTION, '');
    }
    blocks.push(token);
  }
  return md.parser(blocks);
}

function summary(post, hrefToPost) {
  return {
    href: hrefToPost(post),
    title: post.title,
    description: post.description,
    tag: post.tag,
    cover: post.cover ?? null,
    isoDate: post.updated,
    date: formatDate(post.updated),
    minutes: post.minutes,
  };
}

// The `artikel` object partials/blog-article.html reads.
export function articleContext(slug, { posts = loadPosts(), hrefToPost, resolveLink }) {
  const post = posts.find((item) => item.slug === slug);
  if (!post) throw new Error(`content/blog/${slug}.md: not found, or still a draft`);
  return {
    ...summary(post, hrefToPost),
    untuk: post.untuk,
    lead: post.lead,
    edited: post.updated !== post.date,
    peta: {
      title: post.peta.title,
      steps: post.peta.steps.map((step) => ({ label: step.label, title: step.title, note: step.note ?? null })),
    },
    body: renderBody(post.body, { slug, resolveLink }),
    sources: post.sources.map((item) => ({ name: item.name, url: item.url })),
    checked: post.checked ? { iso: post.checked, text: formatDate(post.checked) } : null,
    related: posts.filter((item) => item.slug !== slug).slice(0, MAX_RELATED).map((item) => summary(item, hrefToPost)),
  };
}

// The `blog` object partials/blog-index.html reads.
export function blogIndexContext({ posts = loadPosts(), hrefToPost }) {
  return { posts: posts.map((post) => summary(post, hrefToPost)) };
}
