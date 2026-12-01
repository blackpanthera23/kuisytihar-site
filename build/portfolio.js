// Portfolio context for the Handlebars render (task 13.1; Requirements 10.2,
// 10.6, 10.7, 10.9, 10.10 and 10.11; design.md "PortfolioEntry").
//
// content/portfolio.yaml holds the entries. portfolioContext() turns them
// into the `portfolio` object that partials/portfolio-entries.html reads:
//
//   - entries sorted by `order` (ascending; the YAML order breaks no ties
//     because orders must be unique)
//   - adAccountCount: the sum of every non-null adAccountCount, anonymized
//     entries included, and adAccountCountUnknown: how many entries have null
//   - per entry, hasRows: true only when the entry has a row to show, so the
//     partial renders a table and details control only then
//   - an entry without a Permission_Record is rendered as an Anonymized_Entry
//     and its result figures are never passed on, whatever the YAML says
//   - every result figure carries its source system, extraction date and time
//     window; one missing any of them fails the build
//   - gains and losses get the same class; only data-direction and the text
//     label differ, so losses are shown with the same prominence
//   - an artifact path under content/diagrams/ ending in .svg is a diagram of
//     the real system (task 16.1): its markup is read and passed as `diagram`,
//     so the partial inlines it instead of rendering an <img>. The file must be
//     one <svg> with role="img" and a non-empty aria-label, colour only through
//     currentColor or CSS custom properties (no hex literal, no style
//     attribute), and no script, event handler, link or id
//
//   - an entry may carry raster `images` (screenshots): each needs alt, width,
//     height, sizes and a srcset of { path, w } WebP files under
//     public/img/portfolio/. The context holds the ready srcset string and
//     the largest file as src. Optional per entry: id (anchor), client, status
//     and before_launch (a list of strings).
//
// Problems in the data throw, so a bad entry fails the build with a message
// that names the entry. The portfolio audit (audits/portfolio.js) checks the
// same file independently.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

export const PORTFOLIO_FILE = fileURLToPath(new URL('../content/portfolio.yaml', import.meta.url));

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

// Artifact paths that are inline SVG diagrams.
export const DIAGRAM_PATH = /^content\/diagrams\/[a-z0-9-]+\.svg$/;

// What a diagram file may not hold, with the reason the build gives.
const DIAGRAM_FORBIDDEN = Object.freeze([
  [/#[0-9a-f]{3,8}\b/i, 'a hex colour; use currentColor or a CSS custom property'],
  [/\sstyle\s*=/i, 'a style attribute; style it from src/components.css'],
  [/<script|\son[a-z]+\s*=/i, 'a script or an event handler'],
  [/\s(?:xlink:)?href\s*=/i, 'a link'],
  [/\sid\s*=/i, 'an id, which could repeat on the page'],
]);

// Raster image paths, relative to the site root (files live in public/).
export const IMAGE_PATH = /^img\/portfolio\/[a-z0-9-]+\.webp$/;
export const DIRECTION_LABELS = Object.freeze({ gain: 'Untung', loss: 'Rugi' });

// One class for every result row: a loss looks exactly like a gain.
export const RESULT_ROW_CLASS = 'result-figure';

const REQUIRED_TEXT = Object.freeze(['category', 'context', 'work', 'decision_logic']);
const FIGURE_TEXT = Object.freeze(['label', 'value', 'source_system', 'extracted', 'window']);

function fail(where, message) {
  throw new Error(`portfolio: ${where}: ${message}`);
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Reads and parses content/portfolio.yaml.
export function loadPortfolio(path = PORTFOLIO_FILE) {
  return parseYaml(readFileSync(path, 'utf8'));
}

// The one published ad-account count: the sum of the integer counts, with
// nulls (count not known) excluded and counted separately.
export function adAccountTotal(entries) {
  let total = 0;
  let unknown = 0;
  for (const entry of entries) {
    const count = entry?.adAccountCount;
    if (count === null || count === undefined) unknown += 1;
    else total += count;
  }
  return { total, unknown };
}

function figureRow(figure, where) {
  for (const field of FIGURE_TEXT) {
    if (text(figure?.[field]) === '') fail(where, `result figure needs ${field}`);
  }
  if (!(figure.direction in DIRECTION_LABELS)) fail(where, 'result figure direction must be "gain" or "loss"');
  return {
    label: text(figure.label),
    value: text(figure.value),
    sourceSystem: text(figure.source_system),
    extracted: text(figure.extracted),
    window: text(figure.window),
    direction: figure.direction,
    directionLabel: DIRECTION_LABELS[figure.direction],
    rowClass: RESULT_ROW_CLASS,
  };
}

// The markup of one inline SVG diagram, checked; throws naming the entry.
export function loadDiagram(path, where, root = REPO_ROOT) {
  if (!DIAGRAM_PATH.test(path)) fail(where, `diagram path must match ${DIAGRAM_PATH}`);
  let markup;
  try {
    markup = readFileSync(join(root, path), 'utf8').trim();
  } catch {
    fail(where, `diagram ${path} cannot be read`);
  }
  if (!markup.startsWith('<svg') || !markup.endsWith('</svg>') || markup.indexOf('<svg', 1) !== -1) {
    fail(where, `diagram ${path} must be one <svg> element`);
  }
  if (!/^<svg[^>]*\srole="img"/.test(markup)) fail(where, `diagram ${path} needs role="img" on the <svg>`);
  if (!/^<svg[^>]*\saria-label="[^"]*\S[^"]*"/.test(markup)) fail(where, `diagram ${path} needs a non-empty aria-label on the <svg>`);
  for (const [pattern, reason] of DIAGRAM_FORBIDDEN) {
    if (pattern.test(markup)) fail(where, `diagram ${path} holds ${reason}`);
  }
  return markup;
}

// Raster images of one entry, checked; throws naming the entry.
export function imageContext(images, where, root = REPO_ROOT) {
  if (images === null || images === undefined) return [];
  if (!Array.isArray(images)) fail(where, 'images must be a list');
  return images.map((image, index) => {
    const at = `${where} image ${index + 1}`;
    for (const field of ['alt', 'sizes']) if (text(image?.[field]) === '') fail(at, `${field} must be a non-empty string`);
    for (const field of ['width', 'height']) if (!Number.isInteger(image?.[field]) || image[field] < 1) fail(at, `${field} must be a positive integer`);
    if (!Array.isArray(image.srcset) || image.srcset.length === 0) fail(at, 'srcset must be a non-empty list');
    const files = image.srcset.map((item) => {
      if (!IMAGE_PATH.test(text(item?.path))) fail(at, `srcset path must match ${IMAGE_PATH}`);
      if (!Number.isInteger(item.w) || item.w < 1) fail(at, 'srcset w must be a positive integer');
      if (!existsSync(join(root, 'public', item.path))) fail(at, `${item.path} does not exist under public/`);
      return { path: item.path, w: item.w };
    });
    const largest = files.reduce((a, b) => (b.w > a.w ? b : a));
    return {
      alt: text(image.alt),
      sizes: text(image.sizes),
      width: image.width,
      height: image.height,
      src: largest.path,
      srcset: files.map((file) => `${file.path} ${file.w}w`).join(', '),
    };
  });
}
function entryContext(entry) {
  const where = `entry order ${entry?.order}`;
  if (!Number.isInteger(entry?.order) || entry.order < 1) fail(where, 'order must be a positive integer');
  for (const field of REQUIRED_TEXT) {
    if (text(entry[field]) === '') fail(where, `${field} must be a non-empty string`);
  }
  const count = entry.adAccountCount;
  if (count !== null && count !== undefined && !(Number.isInteger(count) && count >= 0)) {
    fail(where, 'adAccountCount must be a non-negative integer or null');
  }
  if (entry.artifact !== null && entry.artifact !== undefined && text(entry.artifact) === '') {
    fail(where, 'artifact must be a path or null');
  }
  const permitted = entry.hasPermissionRecord === true;
  const figures = Array.isArray(entry.resultFigures) ? entry.resultFigures : [];
  const rows = permitted ? figures.map((figure) => figureRow(figure, where)) : [];
  const artifact = entry.artifact ? text(entry.artifact) : null;
  const isDiagram = artifact !== null && artifact.startsWith('content/diagrams/');
  const before = entry.before_launch ?? [];
  if (!Array.isArray(before) || before.some((item) => text(item) === '')) fail(where, 'before_launch must be a list of non-empty strings');
  if (entry.id !== undefined && !/^[a-z0-9-]+$/.test(text(entry.id))) fail(where, 'id must be lower case letters, digits and hyphens');
  return {
    order: entry.order,
    id: entry.id ? text(entry.id) : null,
    client: text(entry.client) || null,
    status: text(entry.status) || null,
    beforeLaunch: before.map(text),
    images: imageContext(entry.images, where),
    category: text(entry.category),
    context: text(entry.context),
    work: text(entry.work),
    decisionLogic: text(entry.decision_logic),
    artifact,
    diagram: isDiagram ? loadDiagram(artifact, where) : null,
    adAccountCount: count ?? null,
    anonymized: !permitted,
    hasRows: rows.length > 0,
    rows,
  };
}

// The `portfolio` object of the portfolio page's Handlebars context.
export function portfolioContext(data) {
  if (data === null || typeof data !== 'object' || !Array.isArray(data.entries)) {
    fail('content/portfolio.yaml', 'expected a mapping with an entries list');
  }
  if (text(data.orderNote) === '') fail('content/portfolio.yaml', 'orderNote must state the order of the list');
  const entries = data.entries.map(entryContext).sort((a, b) => a.order - b.order);
  for (let i = 1; i < entries.length; i += 1) {
    if (entries[i].order === entries[i - 1].order) fail(`entry order ${entries[i].order}`, 'order is used twice');
  }
  const { total, unknown } = adAccountTotal(data.entries);
  return {
    orderNote: text(data.orderNote),
    showAdAccountCount: data.showAdAccountCount === true,
    adAccountCount: total,
    adAccountCountUnknown: unknown,
    entries,
  };
}
