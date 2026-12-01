// Portfolio audit (task 13.1; Requirements 10.3 to 10.6, 10.8, 10.9 and
// 10.13; design.md "PortfolioEntry", Properties 21 and 22; CONTENT-GUIDE.md
// "Adding a Portfolio_Entry").
//
// Checks content/portfolio.yaml and the built portfolio.html. Every export
// except run() and cli() is pure.
//
// Rules (rule names in RULES):
//   schema                  content/portfolio.yaml missing or unparseable, or
//                           a field missing, unknown or of the wrong type, or
//                           an order used twice
//   config                  audits/config/third-party-denylist.sha256 missing,
//                           empty or holding a line that is not a hash
//   denylisted-term         a term whose hash is in the denylist, found in
//                           the page (visible text, title, attribute values)
//                           or anywhere in content/portfolio.yaml, comments
//                           included. The denylist holds Third_Party_
//                           Identifiers (brands, ad account IDs, personal
//                           names) and internal tooling names (10.3, 10.5).
//                           A term is exempt only inside the one entry whose
//                           Permission_Record names it (see below).
//   figure-without-records  a result figure on an entry without a
//                           Permission_Record, or whose source_record is
//                           missing, misplaced or not a file; a rendered
//                           data-result-figure in an entry without one; or a
//                           result-like figure in the page that is not a
//                           rendered data-result-figure (10.4)
//   not-anonymized          an entry without a Permission_Record that is not
//                           rendered as data-portfolio-entry with
//                           data-anonymized="true" and no result figure, or a
//                           rendered entry with no record in the YAML (10.6)
//   forbidden-data          a Meta ad account ID, a token or an API response
//                           body in the page or in the YAML (10.5)
//   blended-total           a result-like figure outside every rendered entry
//                           that reads as a headline total: in the title, a
//                           meta description or social card, a heading
//                           (h1 to h3), next to an aggregation word, or a
//                           data-result-figure outside an entry (10.8)
//   ad-account-count        more than one data-ad-account-total element, one
//                           whose number is not the sum of the entries'
//                           adAccountCount values, or an "N ad account(s)" /
//                           "N akaun iklan" mention outside it (10.9)
//   missing-page            dist/portfolio.html does not exist
// Warning (printed, never fails the run):
//   draft-entry             an entry still marked draft: true
//
// Permission_Record (first one: Poliklinik Walid): an entry holds
// hasPermissionRecord: true plus `id` and `permission_record`, the repo path
// of a YAML file with `entry_id` (the entry's id) and `terms` (a list of
// plain-text names). Every normalised word run (1 to MAX_TERM_WORDS) of
// each term is exempt from the denylist, only in that entry: its lines in
// content/portfolio.yaml and its [data-portfolio-entry] node on the built
// page. The same term elsewhere on the page, in the title or in the meta
// tags still fails. A missing or mismatched record is a schema violation.
// The record file sits outside dist/ and public/ and is not scanned.
//
// Choices the spec leaves open, stated here:
//   - Terms are normalised with normalizeSentence() from audits/copy.js (NFKC,
//     lower case, every run of characters other than letters, digits and
//     marks becomes one space) and hashed with sha256Hex(). Matching hashes
//     every run of 1 to MAX_TERM_WORDS (6) consecutive normalised words of
//     each text unit, so a term matches only as whole words.
//   - Text units: each visible text block of the page (textBlocks() from
//     audits/copy.js), the <title>, and each attribute value, except data:
//     URIs, integrity values and the build-commit meta tag; for the YAML,
//     each line.
//   - Meta ad account IDs: "act_" then digits, or any run of MIN_DIGIT_RUN
//     (13) or more digits. Phone numbers (at most 12 digits) do not match.
//   - Token shapes: a Meta access token ("EAA" then 20 or more letters or
//     digits), "Bearer " then 20 or more token characters, 32 or more hex
//     characters with at least one letter a to f, and a base64 or base64url
//     run of 40 or more characters holding an upper-case letter, a
//     lower-case letter and a digit.
//   - API response bodies: a quoted JSON key "data", "paging", "error",
//     "cursors", "summary", "access_token" or "account_id" followed by ":".
//   - Result-like figures: currency amounts (RM, MYR, USD, $, euro, pound
//     before a number; ringgit, MYR or USD after; "juta ringgit" and the
//     like), multipliers ("4.6×"), a ratio metric then a number (ROAS, ROI,
//     CPA, CPL, CPC, CPM, CTR, CPP, CAC), percentages, a number then a result
//     word (purchases, pembelian, leads, impressions, tayangan, clicks, klik,
//     sales, jualan, conversions, penukaran) and a result label fused to a
//     number as on stat cards ("Purchases152"). Overlapping matches count
//     once. Plain numbers, dates and the ad account count are not figures.
//   - Aggregation words: blended, total, jumlah, keseluruhan, semua, across,
//     merentas, gabungan, combined, overall, weighted.
//
// Violation shape: { page, element, value, message, rule }.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { parse as parseYaml } from 'yaml';

import { pages as manifestPages } from '../site.manifest.js';
import { normalizeRepoPath, sourceLocationProblem } from './claims.js';
import { normalizeSentence, parseHashList, sha256Hex, textBlocks } from './copy.js';
import { parseDocument } from './lib/html.js';

export const RULES = Object.freeze({
  SCHEMA: 'schema',
  CONFIG: 'config',
  DENYLISTED_TERM: 'denylisted-term',
  FIGURE_WITHOUT_RECORDS: 'figure-without-records',
  NOT_ANONYMIZED: 'not-anonymized',
  FORBIDDEN_DATA: 'forbidden-data',
  BLENDED_TOTAL: 'blended-total',
  AD_ACCOUNT_COUNT: 'ad-account-count',
  MISSING_PAGE: 'missing-page',
});

export const WARNING_RULES = Object.freeze({ DRAFT: 'draft-entry' });

export const PORTFOLIO_PAGE_ID = 'portfolio';
export const PORTFOLIO_FILE = 'content/portfolio.yaml';
export const DENYLIST_FILE = 'third-party-denylist.sha256';
export const MAX_TERM_WORDS = 6;
export const MIN_DIGIT_RUN = 13;

const AUDITS_DIR = import.meta.dirname;
const REPO_ROOT = resolve(AUDITS_DIR, '..');
export const CONFIG_DIR = join(AUDITS_DIR, 'config');

const YAML_PAGE = PORTFOLIO_FILE;
const DENYLIST_PAGE = `audits/config/${DENYLIST_FILE}`;

// ---------------------------------------------------------------------------
// Terms and the denylist

export function normalizeTerm(term) {
  return normalizeSentence(term);
}

// The denylist hash of one term, or null when it is empty or longer than
// MAX_TERM_WORDS words after normalising (such a term could never match).
export function termHash(term) {
  const normalized = normalizeTerm(term);
  if (normalized === '' || normalized.split(' ').length > MAX_TERM_WORDS) return null;
  return sha256Hex(normalized);
}

// Every run of 1 to maxWords consecutive normalised words of a text.
export function termCandidates(text, maxWords = MAX_TERM_WORDS) {
  const words = normalizeTerm(text).split(' ').filter((word) => word !== '');
  const out = [];
  for (let start = 0; start < words.length; start += 1) {
    for (let length = 1; length <= maxWords && start + length <= words.length; length += 1) {
      out.push(words.slice(start, start + length).join(' '));
    }
  }
  return out;
}

// The normalised denylisted terms found in a text, in order.
export function denylistMatches(text, hashes) {
  if (!hashes || hashes.size === 0) return [];
  return termCandidates(text).filter((candidate) => hashes.has(sha256Hex(candidate)));
}

// The denylist file: a header comment, then sorted unique hashes.
export function renderDenylist(hashes, header = []) {
  const lines = header.map((line) => (line === '' ? '#' : `# ${line}`));
  return `${[...lines, ...[...new Set(hashes)].sort()].join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// Patterns

const N = '\\d+(?:[.,]\\d+)*';
const NOT_LETTER_BEFORE = '(?<!\\p{L})';
const NOT_LETTER_AFTER = '(?!\\p{L})';

export const FORBIDDEN_PATTERNS = Object.freeze([
  { kind: 'Meta ad account ID', pattern: /act_\d+/giu },
  { kind: 'long digit run (ad account ID shape)', pattern: new RegExp(`(?<!\\d)\\d{${MIN_DIGIT_RUN},}(?!\\d)`, 'gu') },
  { kind: 'Meta access token', pattern: /(?<![A-Za-z0-9])EAA[A-Za-z0-9]{20,}/gu },
  { kind: 'bearer token', pattern: /\bBearer\s+[A-Za-z0-9._~+/-]{20,}=*/gu },
  { kind: 'hex token', pattern: /(?<![0-9A-Fa-f])(?=[0-9A-Fa-f]*[A-Fa-f])[0-9A-Fa-f]{32,}(?![0-9A-Fa-f])/gu },
  {
    kind: 'base64 token',
    pattern: /(?<![A-Za-z0-9+/_-])(?=[A-Za-z0-9+/_-]*[A-Z])(?=[A-Za-z0-9+/_-]*[a-z])(?=[A-Za-z0-9+/_-]*\d)[A-Za-z0-9+/_-]{40,}={0,2}/gu,
  },
  { kind: 'API response body', pattern: /"(?:data|paging|error|cursors|summary|access_token|account_id)"\s*:/gu },
]);

const SCALE = '(?:\\s?(?:k|K|j|juta|m|M|mil|bilion))?';
const RESULT_WORDS = 'purchases?|pembelian|leads?|impressions?|tayangan|clicks?|klik|sales|jualan|conversions?|penukaran';
const RESULT_LABELS = 'purchases?|revenue|spend|impressions|reach|clicks|leads|pembelian|hasil';

export const RESULT_FIGURE_PATTERNS = Object.freeze([
  new RegExp(`(?:RM|MYR|USD|US\\$|[$€£])\\s?${N}${SCALE}`, 'gu'),
  new RegExp(`${N}\\s?(?:ringgit|MYR|USD)${NOT_LETTER_AFTER}`, 'giu'),
  new RegExp(`${NOT_LETTER_BEFORE}(?:satu|dua|tiga|empat|lima|enam|tujuh|lapan|sembilan|sepuluh|${N})\\s+(?:ribu|juta|bilion)\\s+ringgit`, 'giu'),
  new RegExp(`${N}\\s?×`, 'gu'),
  new RegExp(`${NOT_LETTER_BEFORE}(?:ROAS|ROI|CPA|CPL|CPC|CPM|CTR|CPP|CAC)\\s*[:=]?\\s*${N}`, 'giu'),
  new RegExp(`${N}\\s?%`, 'gu'),
  new RegExp(`${N}${SCALE}\\s*(?:${RESULT_WORDS})${NOT_LETTER_AFTER}`, 'giu'),
  new RegExp(`${NOT_LETTER_BEFORE}(?:${RESULT_LABELS})\\s*${N}`, 'giu'),
]);

export const AGGREGATION_PATTERN =
  /(?<!\p{L})(?:blended|total|jumlah|keseluruhan|semua|across|merentas|gabungan|combined|overall|weighted)(?!\p{L})/iu;

export const AD_ACCOUNT_MENTION = /(?<![\d.,])(\d[\d,]*)\s*(?:ad[\s-]?accounts?|akaun\s+iklan)(?!\p{L})/giu;

// Non-overlapping matches of a list of global patterns: [{ index, value }].
function matchAll(text, patterns) {
  const found = [];
  for (const pattern of patterns) {
    for (const match of String(text).matchAll(pattern)) found.push({ index: match.index, value: match[0] });
  }
  found.sort((a, b) => a.index - b.index || b.value.length - a.value.length);
  const out = [];
  let end = -1;
  for (const match of found) {
    if (match.index < end) continue;
    out.push(match);
    end = match.index + match.value.length;
  }
  return out;
}

// Result-like figures in a text: [{ index, value }].
export function resultFigures(text) {
  return matchAll(text, RESULT_FIGURE_PATTERNS);
}

// Account IDs, tokens and API response bodies in a text: [{ kind, value }].
export function forbiddenMatches(text) {
  const out = [];
  for (const { kind, pattern } of FORBIDDEN_PATTERNS) {
    for (const match of String(text).matchAll(pattern)) out.push({ kind, value: match[0] });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Text units

const SUMMARY_META = /^(?:description|og:title|og:description|twitter:title|twitter:description)$/i;

function wrapBody(html) {
  return `<!doctype html><html><head></head><body>${html}</body></html>`;
}

function skippedAttribute(element, attribute) {
  if (attribute.name === 'integrity') return true;
  if (/^\s*data:/i.test(attribute.value)) return true;
  return element.localName === 'meta' && attribute.name === 'content' && element.getAttribute('name') === 'build-commit';
}

// What a reader or crawler gets from a page: [{ element, text, summary }].
// summary is true for the title and the description and social-card meta
// content, which read as the page's headline.
export function pageTextUnits(html) {
  const units = textBlocks(html).map((block) => ({ element: block.element, text: block.text, summary: false }));
  const document = parseDocument(html);
  const title = document.querySelector('title');
  if (title) units.push({ element: '<title>', text: title.textContent.trim(), summary: true });
  for (const element of document.querySelectorAll('*')) {
    const tag = (element.localName ?? '').toLowerCase();
    for (const attribute of [...element.attributes]) {
      if (skippedAttribute(element, attribute)) continue;
      const key = element.getAttribute('name') ?? element.getAttribute('property') ?? '';
      const summary = tag === 'meta' && attribute.name === 'content' && SUMMARY_META.test(key);
      units.push({ element: `<${tag} ${attribute.name}>`, text: attribute.value, summary });
    }
  }
  return units;
}

// Each line of a text file: [{ element: "line N", text }].
export function lineUnits(text) {
  return String(text ?? '')
    .split(/\r\n|\r|\n/)
    .map((line, index) => ({ element: `line ${index + 1}`, text: line }));
}

// denylisted-term and forbidden-data findings over text units.
export function textFindings(units, hashes, page) {
  const out = [];
  for (const unit of units) {
    for (const term of denylistMatches(unit.text, hashes)) {
      out.push({
        page,
        element: unit.element,
        value: term,
        message: 'denylisted Third_Party_Identifier or internal tooling name, and no Permission_Record covers it (Requirements 10.3, 10.5)',
        rule: RULES.DENYLISTED_TERM,
      });
    }
    for (const match of forbiddenMatches(unit.text)) {
      out.push({
        page,
        element: unit.element,
        value: match.value.length > 24 ? `${match.value.slice(0, 12)}…` : match.value,
        message: `${match.kind}; the portfolio never publishes account IDs, tokens or API output (Requirement 10.5)`,
        rule: RULES.FORBIDDEN_DATA,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// content/portfolio.yaml

const TOP_FIELDS = Object.freeze(['orderNote', 'showAdAccountCount', 'entries']);
const ENTRY_FIELDS = Object.freeze([
  'order', 'draft', 'category', 'context', 'work', 'decision_logic', 'artifact', 'adAccountCount',
  'hasPermissionRecord', 'resultFigures', 'id', 'client', 'status', 'before_launch', 'permission_record', 'images',
]);
const ENTRY_TEXT = Object.freeze(['category', 'context', 'work', 'decision_logic']);
const FIGURE_FIELDS = Object.freeze(['label', 'value', 'source_system', 'extracted', 'window', 'direction', 'source_record']);
const FIGURE_TEXT = Object.freeze(['label', 'value', 'source_system', 'window']);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isMapping = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

// Parses the YAML. Returns { data, problems } with problems in violation shape.
export function parsePortfolio(text) {
  try {
    return { data: parseYaml(String(text ?? '')), problems: [] };
  } catch (error) {
    return {
      data: null,
      problems: [{ page: YAML_PAGE, element: 'file', value: '', message: `cannot parse: ${error.message.split('\n')[0]}`, rule: RULES.SCHEMA }],
    };
  }
}

// The entries list, or [] when the data has none.
export function entriesOf(data) {
  return isMapping(data) && Array.isArray(data.entries) ? data.entries : [];
}

// The sum of every integer adAccountCount; null and missing counts excluded.
export function adAccountSum(entries) {
  return entries.reduce((sum, entry) => (Number.isInteger(entry?.adAccountCount) ? sum + entry.adAccountCount : sum), 0);
}

// Findings on the data itself: schema and figure-without-records.
// sourceExists(path) says whether a normalised repo path is a file.
export function entryFindings(data, { sourceExists = () => false } = {}) {
  const out = [];
  const schema = (element, value, message) => out.push({ page: YAML_PAGE, element, value, message, rule: RULES.SCHEMA });
  if (!isMapping(data)) {
    schema('file', '', 'expected a mapping with orderNote, showAdAccountCount and entries');
    return out;
  }
  for (const key of Object.keys(data)) if (!TOP_FIELDS.includes(key)) schema('top level', key, 'unknown field');
  if (!isText(data.orderNote)) schema('top level', 'orderNote', 'must state the order of the list (Requirement 10.11)');
  if (typeof data.showAdAccountCount !== 'boolean') schema('top level', 'showAdAccountCount', 'must be true or false');
  if (!Array.isArray(data.entries)) {
    schema('top level', 'entries', 'must be a list');
    return out;
  }

  const orders = new Map();
  data.entries.forEach((entry, index) => {
    const element = `entry ${index + 1}`;
    if (!isMapping(entry)) {
      schema(element, '', 'entry must be a mapping');
      return;
    }
    for (const key of Object.keys(entry)) if (!ENTRY_FIELDS.includes(key)) schema(element, key, 'unknown field; an entry holds only the design fields');
    if (!Number.isInteger(entry.order) || entry.order < 1) schema(element, 'order', 'must be a positive integer');
    else if (orders.has(entry.order)) schema(element, 'order', `order ${entry.order} is also used by entry ${orders.get(entry.order)}`);
    else orders.set(entry.order, index + 1);
    for (const field of ENTRY_TEXT) if (!isText(entry[field])) schema(element, field, 'must be a non-empty string');
    if (entry.artifact !== null && !isText(entry.artifact)) schema(element, 'artifact', 'must be a path or null');
    if (entry.adAccountCount !== null && !(Number.isInteger(entry.adAccountCount) && entry.adAccountCount >= 0)) {
      schema(element, 'adAccountCount', 'must be a non-negative integer or null');
    }
    if (typeof entry.hasPermissionRecord !== 'boolean') schema(element, 'hasPermissionRecord', 'must be true or false');
    if (entry.draft !== undefined && typeof entry.draft !== 'boolean') schema(element, 'draft', 'must be true or false');
    if (!Array.isArray(entry.resultFigures)) {
      schema(element, 'resultFigures', 'must be a list, [] when there are none');
      return;
    }

    entry.resultFigures.forEach((figure, figureIndex) => {
      const at = `${element} figure ${figureIndex + 1}`;
      const records = (message, value = '') =>
        out.push({ page: YAML_PAGE, element: at, value, message, rule: RULES.FIGURE_WITHOUT_RECORDS });
      if (!isMapping(figure)) {
        schema(at, '', 'result figure must be a mapping');
        return;
      }
      for (const key of Object.keys(figure)) if (!FIGURE_FIELDS.includes(key)) schema(at, key, 'unknown field');
      for (const field of FIGURE_TEXT) if (!isText(figure[field])) schema(at, field, 'must be a non-empty string (Requirement 10.7)');
      if (!(typeof figure.extracted === 'string' && ISO_DATE.test(figure.extracted.trim()))) schema(at, 'extracted', 'must be a yyyy-mm-dd date (Requirement 10.7)');
      if (figure.direction !== 'gain' && figure.direction !== 'loss') schema(at, 'direction', 'must be "gain" or "loss" (Requirement 10.7)');

      if (entry.hasPermissionRecord !== true) records('result figure on an entry with no Permission_Record (Requirement 10.4)');
      if (!isText(figure.source_record)) {
        records('result figure with no source_record (Requirement 10.4)');
      } else {
        const problem = sourceLocationProblem(figure.source_record);
        if (problem !== null) records(problem, figure.source_record);
        else if (!sourceExists(normalizeRepoPath(figure.source_record))) records('source_record file does not exist (Requirement 10.4)', figure.source_record);
      }
    });
  });
  return out;
}

// draft-entry warnings.
export function draftWarnings(data) {
  return entriesOf(data)
    .filter((entry) => isMapping(entry) && entry.draft === true)
    .map((entry) => ({
      page: YAML_PAGE,
      element: `entry order ${entry.order}`,
      value: '',
      message: 'marked draft: true; Akmal confirms the wording at task 17.3',
      rule: WARNING_RULES.DRAFT,
    }));
}

// ---------------------------------------------------------------------------
// The built page

const HEADLINE_BLOCKS = new Set(['<h1>', '<h2>', '<h3>']);

// not-anonymized, figure-without-records, blended-total and ad-account-count
// findings on the built page, given the parsed YAML.
export function pageFindings(html, data, { page = 'portfolio.html' } = {}) {
  const out = [];
  const add = (rule, element, value, message) => out.push({ page, element, value, message, rule });
  const entries = entriesOf(data).filter(isMapping);
  const byOrder = new Map(entries.map((entry) => [String(entry.order), entry]));
  const document = parseDocument(html);
  const rendered = [...document.querySelectorAll('[data-portfolio-entry]')];
  const renderedByOrder = new Map(rendered.map((node) => [node.getAttribute('data-order') ?? '', node]));

  // Anonymized entries (10.6).
  for (const entry of entries) {
    if (entry.hasPermissionRecord === true) continue;
    const node = renderedByOrder.get(String(entry.order));
    const element = `entry order ${entry.order}`;
    if (!node) add(RULES.NOT_ANONYMIZED, element, '', 'entry has no Permission_Record and is not rendered as an Anonymized_Entry (no data-portfolio-entry with this data-order)');
    else if (node.getAttribute('data-anonymized') !== 'true') add(RULES.NOT_ANONYMIZED, element, '', 'entry has no Permission_Record but is not marked data-anonymized="true"');
    else if (node.querySelector('[data-result-figure]')) add(RULES.NOT_ANONYMIZED, element, '', 'Anonymized_Entry renders a result figure');
  }
  for (const node of rendered) {
    const order = node.getAttribute('data-order') ?? '';
    if (!byOrder.has(order)) add(RULES.NOT_ANONYMIZED, `entry order ${order || '(none)'}`, '', 'rendered entry has no record in content/portfolio.yaml');
  }

  // Rendered figures (10.4, 10.8).
  for (const node of document.querySelectorAll('[data-result-figure]')) {
    const holder = node.closest('[data-portfolio-entry]');
    const value = node.textContent.replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!holder) add(RULES.BLENDED_TOTAL, '<data-result-figure>', value, 'result figure outside every entry reads as a headline total (Requirement 10.8)');
    else if (byOrder.get(holder.getAttribute('data-order') ?? '')?.hasPermissionRecord !== true) {
      add(RULES.FIGURE_WITHOUT_RECORDS, '<data-result-figure>', value, 'rendered result figure in an entry with no Permission_Record (Requirement 10.4)');
    }
  }

  // The one ad account count (10.9).
  const sum = adAccountSum(entries);
  const counts = [...document.querySelectorAll('[data-ad-account-total]')];
  counts.forEach((node, index) => {
    const text = node.textContent.trim();
    if (index > 0) add(RULES.AD_ACCOUNT_COUNT, '<data-ad-account-total>', text, 'the page shows more than one ad account count');
    else if (text.replace(/[,\s]/g, '') !== String(sum)) add(RULES.AD_ACCOUNT_COUNT, '<data-ad-account-total>', text, `ad account count is not the sum of the entries (${sum})`);
  });

  // Unmarked figures and count mentions, read with the marked elements removed.
  for (const node of document.querySelectorAll('[data-result-figure], [data-ad-account-total]')) node.remove();
  const scan = (blocks, inEntry) => {
    for (const block of blocks) {
      for (const match of block.text.matchAll(AD_ACCOUNT_MENTION)) {
        add(RULES.AD_ACCOUNT_COUNT, block.element, match[0], 'ad account count outside data-ad-account-total; the page shows one count, the sum of the entries');
      }
      for (const figure of resultFigures(block.text)) {
        const headline = !inEntry && (HEADLINE_BLOCKS.has(block.element) || AGGREGATION_PATTERN.test(block.text));
        if (headline) add(RULES.BLENDED_TOTAL, block.element, figure.value, 'headline total figure with no Permission_Record and Source_Record behind it (Requirement 10.8)');
        else add(RULES.FIGURE_WITHOUT_RECORDS, block.element, figure.value, 'result-like figure that is not a sourced, permitted data-result-figure (Requirement 10.4)');
      }
    }
  };
  for (const node of [...document.querySelectorAll('[data-portfolio-entry]')]) {
    scan(textBlocks(wrapBody(node.outerHTML)), true);
    node.remove();
  }
  scan(textBlocks(document.toString()), false);
  for (const unit of pageTextUnits(html).filter((unit) => unit.summary)) {
    for (const figure of resultFigures(unit.text)) {
      add(RULES.BLENDED_TOTAL, unit.element, figure.value, 'headline figure in the page title or summary (Requirement 10.8)');
    }
  }
  return out;
}

// Counts violations per rule, every rule listed, in RULES order.
export function countByRule(violations) {
  const counts = Object.fromEntries(Object.values(RULES).map((rule) => [rule, 0]));
  for (const violation of violations) if (violation.rule in counts) counts[violation.rule] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Runner entry point

function readIfExists(path) {
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}

function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

// Loads the denylist. Returns { hashes, violations }.
export function loadDenylist(text) {
  if (text === null) {
    return { hashes: new Set(), violations: [{ page: DENYLIST_PAGE, element: 'file', value: '', message: 'denylist file is missing', rule: RULES.CONFIG }] };
  }
  const parsed = parseHashList(text);
  const violations = parsed.problems.map((problem) => ({
    page: DENYLIST_PAGE,
    element: `line ${problem.line}`,
    value: problem.value,
    message: problem.message,
    rule: RULES.CONFIG,
  }));
  if (parsed.hashes.size === 0) {
    violations.push({ page: DENYLIST_PAGE, element: 'file', value: '', message: 'denylist holds no hashes, so the term check would check nothing', rule: RULES.CONFIG });
  }
  return { hashes: parsed.hashes, violations };
}

// The exempt denylist hashes of one Permission_Record file. Returns
// { hashes, problems } with problems as schema violations.
export function permissionExemption(entry, recordText) {
  const element = `entry order ${entry.order}`;
  const problem = (message) => ({ page: YAML_PAGE, element, value: String(entry.permission_record ?? ''), message, rule: RULES.SCHEMA });
  if (recordText === null) return { hashes: new Set(), problems: [problem('permission_record file does not exist')] };
  let record;
  try {
    record = parseYaml(recordText);
  } catch {
    return { hashes: new Set(), problems: [problem('permission_record cannot be parsed')] };
  }
  if (!isMapping(record) || !isText(entry.id) || record.entry_id !== entry.id) {
    return { hashes: new Set(), problems: [problem('permission_record entry_id does not match the entry id')] };
  }
  const terms = Array.isArray(record.terms) ? record.terms.filter(isText) : [];
  if (terms.length === 0) return { hashes: new Set(), problems: [problem('permission_record names no terms')] };
  return { hashes: new Set(terms.flatMap((term) => termCandidates(term)).map(sha256Hex)), problems: [] };
}
// Splits yaml lines by entry: [{ order, units }] where order is the entry the
// line belongs to, or null before the first entry.
function yamlLinesByEntry(yamlText) {
  let order = null;
  return lineUnits(yamlText).map((unit) => {
    const start = /^ {2}- order:\s*(\d+)/.exec(unit.text);
    if (start) order = Number(start[1]);
    return { order, unit };
  });
}
const without = (hashes, exempt) => new Set([...hashes].filter((hash) => !exempt.has(hash)));
// Context, passed by the audit runner (task 6.1); every field has a default:
//   distDir      path to the built site, default "dist"
//   pages        PageRecord[], default the pages in site.manifest.js
//   frozenPages  outPaths of frozen pages, default from pages
//   repoRoot     where content/ lives, default the repository root
//   configDir    default audits/config
//   log          where the counts go, default console.log
// siteOrigin and files are accepted and unused. Returns { violations,
// exempt, warnings, counts }; warnings never fail the run.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, configDir = CONFIG_DIR, log = console.log } = context;
  const repoRoot = context.repoRoot ?? REPO_ROOT;
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);

  const violations = [];
  const exempt = [];

  const denylist = loadDenylist(readIfExists(join(configDir, DENYLIST_FILE)));
  violations.push(...denylist.violations);

  const yamlText = readIfExists(join(repoRoot, PORTFOLIO_FILE));
  let data = null;
  const permitted = new Map(); // entry order -> exempt hashes
  if (yamlText === null) {
    violations.push({ page: YAML_PAGE, element: 'file', value: '', message: 'content/portfolio.yaml is missing', rule: RULES.SCHEMA });
  } else {
    const parsed = parsePortfolio(yamlText);
    data = parsed.data;
    violations.push(...parsed.problems);
    if (parsed.problems.length === 0) {
      violations.push(...entryFindings(data, { sourceExists: (path) => isFile(join(repoRoot, path)) }));
    }
    for (const entry of entriesOf(data).filter(isMapping)) {
      if (entry.hasPermissionRecord !== true || permitted.has(entry.order)) continue;
      const found = isText(entry.permission_record) ? permissionExemption(entry, readIfExists(join(repoRoot, entry.permission_record))) : null;
      if (found === null) violations.push({ page: YAML_PAGE, element: `entry order ${entry.order}`, value: '', message: 'hasPermissionRecord is true but permission_record is missing', rule: RULES.SCHEMA });
      else {
        violations.push(...found.problems);
        if (found.problems.length === 0) permitted.set(entry.order, found.hashes);
      }
    }
    for (const { order, unit } of yamlLinesByEntry(yamlText)) {
      const hashes = permitted.has(order) ? without(denylist.hashes, permitted.get(order)) : denylist.hashes;
      violations.push(...textFindings([unit], hashes, YAML_PAGE));
    }
  }

  const portfolioPage = pages.find((page) => page.id === PORTFOLIO_PAGE_ID);
  for (const page of pages) {
    if (page === portfolioPage) continue;
    const reason = frozenPages.includes(page.outPath)
      ? 'frozen, content unchanged per Requirement 13.3'
      : 'the portfolio audit covers portfolio.html only';
    exempt.push({ page: page.outPath, reason });
  }
  if (portfolioPage) {
    const path = join(distDir, portfolioPage.outPath);
    const html = readIfExists(path);
    if (html === null) {
      violations.push({ page: portfolioPage.outPath, element: 'file', value: '', message: `${path} does not exist`, rule: RULES.MISSING_PAGE });
    } else {
      let rest = html;
      if (permitted.size > 0) {
        const document = parseDocument(html);
        for (const node of [...document.querySelectorAll('[data-portfolio-entry]')]) {
          const exempt = permitted.get(Number(node.getAttribute('data-order')));
          if (!exempt) continue;
          violations.push(...textFindings(pageTextUnits(wrapBody(node.outerHTML)), without(denylist.hashes, exempt), portfolioPage.outPath));
          node.remove();
        }
        rest = document.toString();
      }
      violations.push(...textFindings(pageTextUnits(rest), denylist.hashes, portfolioPage.outPath));
      violations.push(...pageFindings(html, data, { page: portfolioPage.outPath }));
    }
  } else {
    violations.push({ page: 'site.manifest.js', element: 'pages', value: PORTFOLIO_PAGE_ID, message: 'no page with id "portfolio" in the manifest', rule: RULES.MISSING_PAGE });
  }

  const warnings = draftWarnings(data);
  const entries = entriesOf(data).filter(isMapping);
  const counts = countByRule(violations);
  log(`  portfolio per rule: ${Object.entries(counts).map(([rule, count]) => `${rule} ${count}`).join(', ')}`);
  log(
    `  entries: ${entries.length} (anonymized ${entries.filter((entry) => entry.hasPermissionRecord !== true).length}); ` +
      `ad-account sum ${adAccountSum(entries)} (null ${entries.filter((entry) => entry.adAccountCount === null).length}); ` +
      `denylist hashes ${denylist.hashes.size}`,
  );
  if (warnings.length > 0) log(`  review (does not fail the run): ${warnings.length} entr(ies) marked draft: true`);
  return { violations, exempt, warnings, counts };
}

// ---------------------------------------------------------------------------
// CLI: node audits/portfolio.js --hash "<term>"
//
// Prints the denylist hash of one term, for adding an owner-supplied tooling
// name or another identifier to audits/config/third-party-denylist.sha256
// without writing the term itself into the repository. Exit 0 on success,
// 2 on a usage error.

const USAGE = 'usage: node audits/portfolio.js --hash "<term>"';

export function cli(argv = process.argv.slice(2), out = console.log, err = console.error) {
  if (argv.length !== 2 || argv[0] !== '--hash') {
    err(USAGE);
    return 2;
  }
  const hash = termHash(argv[1]);
  if (hash === null) {
    err(`the term is empty or longer than ${MAX_TERM_WORDS} words after normalising`);
    return 2;
  }
  out(hash);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = cli();
}
