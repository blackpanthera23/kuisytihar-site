// Metadata and JSON-LD audit (task 8.1; Requirements 6.5, 9.1, 9.2, 9.3,
// 9.8, 9.9, 9.11; design.md Properties 9 and 26).
//
// Every rule is an exported pure function that takes a parsed document (or a
// string or value) and returns its findings, so the optional property tests
// (tasks 8.2 and 8.3) can call it directly. checkPage() applies them to one
// page's HTML. Only run() and loadFactSet() read files.
//
// Violation: { page, element, value, message, rule }
//   rule is one of RULES below, so the report can count violations per rule.
//
// Decisions (fixed for this task):
//   - Scope: only Core_Pages (isCorePage: groups core and verification) get
//     rules. Frozen pages are exempt and reported. Utility pages (book/) are
//     not Core_Pages and get no per-page rules; they are reported as exempt.
//   - Title and description: exactly one head <title> and one
//     meta[name=description], each non-empty, within 60 and 160 characters,
//     and equal to the manifest's title and description, so the manifest
//     stays the single source. Uniqueness is across the audited Core_Pages.
//   - Length is counted in Unicode code points after trimming and collapsing
//     whitespace; the manifest comparison uses the same normalisation.
//   - Canonical: exactly one link[rel=canonical], whose href equals the
//     manifest record's canonical field (SITE_ORIGIN + url by default). The
//     og:url must equal the same value.
//   - Viewport: the content must parse to exactly width=device-width and
//     initial-scale=1, in any order and with any spacing. Any maximum-scale,
//     minimum-scale or user-scalable fails.
//   - Favicon: a link whose rel contains the token "icon", with an href.
//   - JSON-LD round-trip: JSON.parse(JSON.stringify(parsed)) deep-equals
//     parsed (node:util isDeepStrictEqual), and the source has no duplicate
//     keys. Duplicates are found by duplicateKeys(), a small scanner over the
//     source text that tracks the keys of each open object (a reviver cannot
//     see them, because JSON.parse keeps only the last value).
//   - JSON-LD facts: every string and number leaf counts as a fact value,
//     except (the exact exclusion list):
//       1. any value under the keys @context, @type or @id, at any depth;
//       2. a string under the keys url, mainEntityOfPage or sameAs that
//          equals a kuisytihar.com page URL: SITE_ORIGIN + url, or the
//          canonical, of a page in the manifest.
//     Each fact value must appear in the values loaded from claims/facts.yaml
//     plus the structured value fields of the Source_Record files (free text
//     never counts; see below). design.md ("Claim register and
//     Source_Record") puts Source_Records under claims/sources/.
//   - If claims/facts.yaml is missing, every Core_Page that has JSON-LD gets
//     one violation, "claims/facts.yaml missing; task 12.1 creates it". It is
//     never a silent pass. Parsing uses the yaml package.
//
// Choices the spec leaves open, stated here:
//   - Single-valued tags need exactly one non-empty instance: title,
//     description, canonical, viewport, og:title, og:description, og:type,
//     og:url and twitter:card. og:image, theme-color and the favicon need at
//     least one non-empty instance, because Open Graph allows several images
//     and theme-color may repeat per media query.
//   - Meta tags match on name or property, case-insensitively, for both the
//     og: and the twitter: tags. Only a <title> whose parent is <head>
//     counts, so an SVG <title> in the body is ignored.
//   - og:title, og:description and og:image are checked for presence only.
//     theme-color is checked for presence; matching the Visual_Identity is
//     left to the visual audits.
//   - JSON-LD scripts are matched on type, trimmed and lowercased.
//   - Fact values are compared as strings after trimming and collapsing
//     whitespace; a number compares as String(number). From claims/facts.yaml,
//     every string and number scalar at any depth is a fact value (value,
//     iso_date, the site_constants group and the rest); keys and booleans are
//     not. Source_Records are the .yaml, .yml and .json files anywhere under
//     claims/sources/ (JSON is parsed as YAML); other files there are ignored.
//     A missing claims/sources/ gives an empty set.
//   - Free-text fields never count as sources. From a Source_Record only the
//     top-level fields in SOURCE_VALUE_FIELDS count: `date`, the one field of
//     the design.md SourceRecord schema that holds a fact value. document,
//     note and confirmed_by are free text, claim_ids are identifiers, and any
//     other field is ignored, so a date or number mentioned in a note or a
//     document description is not sourced by it.
//   - A claims file that does not parse is reported like a missing
//     facts.yaml: one violation per Core_Page with JSON-LD, and that page's
//     values are not checked one by one.
//   - A page listed in the manifest but missing from dist/ gives one
//     missing-page violation.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { parse as parseYaml } from 'yaml';

import { isCorePage, pages as manifestPages, SITE_ORIGIN } from '../site.manifest.js';
import { parseDocument } from './lib/html.js';

export const RULES = Object.freeze({
  TITLE: 'title', // Requirement 9.1
  TITLE_UNIQUE: 'title-unique', // Requirement 9.1
  DESCRIPTION: 'description', // Requirement 9.1
  DESCRIPTION_UNIQUE: 'description-unique', // Requirement 9.1
  CANONICAL: 'canonical', // Requirement 9.2
  OPEN_GRAPH: 'open-graph', // Requirement 9.3
  TWITTER_CARD: 'twitter-card', // Requirement 9.3
  FAVICON: 'favicon', // Requirement 9.11
  THEME_COLOR: 'theme-color', // Requirement 9.11
  VIEWPORT: 'viewport', // Requirement 6.5
  JSONLD_PARSE: 'jsonld-parse', // Requirement 9.8
  JSONLD_ROUND_TRIP: 'jsonld-round-trip', // Requirement 9.8
  JSONLD_FACTS: 'jsonld-facts', // Requirement 9.9
  MISSING_PAGE: 'missing-page',
});

export const MAX_TITLE = 60;
export const MAX_DESCRIPTION = 160;
export const OPEN_GRAPH_TAGS = Object.freeze(['og:title', 'og:description', 'og:type', 'og:url', 'og:image']);
export const MULTI_VALUED_TAGS = Object.freeze(['og:image']);
export const VIEWPORT_REQUIRED = Object.freeze({ width: 'device-width', 'initial-scale': '1' });
export const ZOOM_LOCK_KEYS = Object.freeze(['maximum-scale', 'minimum-scale', 'user-scalable']);
export const JSONLD_TYPE = 'application/ld+json';
export const EXCLUDED_KEYS = Object.freeze(['@context', '@type', '@id']);
export const PAGE_URL_KEYS = Object.freeze(['url', 'mainEntityOfPage', 'sameAs']);
export const FACTS_FILE = 'claims/facts.yaml';
export const SOURCES_DIR = 'claims/sources';
export const FACTS_MISSING = 'claims/facts.yaml missing; task 12.1 creates it';
// The Source_Record fields that count as sources (header: "Free-text fields").
export const SOURCE_VALUE_FIELDS = Object.freeze(['date']);
const SOURCE_EXTENSIONS = ['.yaml', '.yml', '.json'];

function finding(element, value, message) {
  return { element, value, message };
}

// Trims and collapses whitespace.
export function normalize(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

// Length in Unicode code points after normalize().
export function codePointLength(text) {
  return [...normalize(text)].length;
}

// ---------------------------------------------------------------------------
// Head readers

// The text of every <title> whose parent is <head>, normalised.
export function headTitles(document) {
  return [...document.querySelectorAll('title')]
    .filter((node) => (node.parentNode?.localName ?? '').toLowerCase() === 'head')
    .map((node) => normalize(node.textContent));
}

// The content of every meta whose name or property equals key
// (case-insensitive), normalised.
export function metaContents(document, key) {
  const wanted = key.toLowerCase();
  return [...document.querySelectorAll('meta')]
    .filter((meta) => [meta.getAttribute('name'), meta.getAttribute('property')].some((v) => normalize(v).toLowerCase() === wanted))
    .map((meta) => normalize(meta.getAttribute('content')));
}

function relTokens(link) {
  return normalize(link.getAttribute('rel')).toLowerCase().split(' ').filter(Boolean);
}

// The href of every link whose rel contains token, trimmed.
export function linkHrefs(document, token) {
  return [...document.querySelectorAll('link')]
    .filter((link) => relTokens(link).includes(token))
    .map((link) => (link.getAttribute('href') ?? '').trim());
}

// Findings for a tag that must appear exactly once (or at least once when
// multi is true) with a non-empty value.
export function presenceFindings(values, element, { multi = false } = {}) {
  const filled = values.filter((value) => value !== '');
  if (values.length === 0) return [finding(element, '', `no ${element}`)];
  if (filled.length === 0) return [finding(element, '', `${element} is empty`)];
  if (!multi && values.length > 1) return [finding(element, String(values.length), `${values.length} ${element} tags; expected one`)];
  return [];
}

// ---------------------------------------------------------------------------
// Rules: title and description (Property 9)

// Findings for a title or description value against its cap and the manifest.
export function textFieldFindings(values, { element, max, expected }) {
  const presence = presenceFindings(values, element);
  if (presence.length > 0) return presence;
  const [value] = values;
  const out = [];
  const length = codePointLength(value);
  if (length > max) out.push(finding(element, value, `${element} is ${length} characters, over ${max}`));
  if (typeof expected === 'string' && value !== normalize(expected)) {
    out.push(finding(element, value, `${element} differs from the manifest: "${normalize(expected)}"`));
  }
  return out;
}

export function titleFindings(document, page = {}) {
  return textFieldFindings(headTitles(document), { element: '<title>', max: MAX_TITLE, expected: page.title });
}

export function descriptionFindings(document, page = {}) {
  return textFieldFindings(metaContents(document, 'description'), {
    element: 'meta description',
    max: MAX_DESCRIPTION,
    expected: page.description,
  });
}

// Findings for every entry whose value another entry shares.
// entries: [{ page, value }]; returns violations with the given rule.
export function duplicateFindings(entries, { rule, element }) {
  const byValue = new Map();
  for (const { page, value } of entries) {
    if (!value) continue;
    if (!byValue.has(value)) byValue.set(value, []);
    byValue.get(value).push(page);
  }
  const out = [];
  for (const [value, owners] of byValue) {
    if (owners.length < 2) continue;
    for (const page of owners) {
      const others = owners.filter((other) => other !== page);
      out.push({ page, element, value, message: `${element} is also used on ${others.join(', ')}`, rule });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rules: canonical and Open Graph (Property 9)

export function canonicalFindings(document, page = {}) {
  const hrefs = linkHrefs(document, 'canonical');
  const presence = presenceFindings(hrefs, 'link[rel=canonical]');
  if (presence.length > 0) return presence;
  return hrefs[0] === page.canonical
    ? []
    : [finding('link[rel=canonical]', hrefs[0], `canonical is not the manifest canonical "${page.canonical}"`)];
}

export function openGraphFindings(document, page = {}) {
  const out = [];
  for (const tag of OPEN_GRAPH_TAGS) {
    const values = metaContents(document, tag);
    const presence = presenceFindings(values, tag, { multi: MULTI_VALUED_TAGS.includes(tag) });
    out.push(...presence);
    if (tag === 'og:url' && presence.length === 0 && values[0] !== page.canonical) {
      out.push(finding(tag, values[0], `og:url is not the manifest canonical "${page.canonical}"`));
    }
  }
  return out;
}

export function twitterCardFindings(document) {
  return presenceFindings(metaContents(document, 'twitter:card'), 'twitter:card');
}

// ---------------------------------------------------------------------------
// Rules: favicon and theme-color (Property 9)

export function faviconFindings(document) {
  return presenceFindings(linkHrefs(document, 'icon'), 'link[rel~=icon]', { multi: true });
}

export function themeColorFindings(document) {
  return presenceFindings(metaContents(document, 'theme-color'), 'theme-color', { multi: true });
}

// ---------------------------------------------------------------------------
// Rule: viewport (Property 9, Requirement 6.5)

// Returns a message when a viewport content is not exactly
// width=device-width and initial-scale=1, or null.
export function viewportReason(content) {
  const entries = String(content ?? '')
    .split(',')
    .map((part) => {
      const [key, ...rest] = part.split('=');
      return [normalize(key).toLowerCase(), rest.length === 0 ? null : normalize(rest.join('=')).toLowerCase()];
    });
  const locks = entries.filter(([key]) => ZOOM_LOCK_KEYS.includes(key)).map(([key]) => key);
  if (locks.length > 0) return `viewport sets ${[...new Set(locks)].join(', ')}, which limits or disables zoom`;
  const required = Object.entries(VIEWPORT_REQUIRED);
  const exact =
    entries.length === required.length &&
    required.every(([key, value]) => entries.filter(([k, v]) => k === key && v === value).length === 1);
  return exact ? null : 'viewport must be exactly width=device-width, initial-scale=1';
}

export function viewportFindings(document) {
  const values = metaContents(document, 'viewport');
  const presence = presenceFindings(values, 'meta viewport');
  if (presence.length > 0) return presence;
  const reason = viewportReason(values[0]);
  return reason ? [finding('meta viewport', values[0], reason)] : [];
}

// ---------------------------------------------------------------------------
// Rules: JSON-LD parse and round-trip (Property 26)

// The text of every script whose type is application/ld+json.
export function jsonLdBlocks(document) {
  return [...document.querySelectorAll('script')]
    .filter((script) => normalize(script.getAttribute('type')).toLowerCase() === JSONLD_TYPE)
    .map((script) => script.textContent ?? '');
}

function childPath(path, key) {
  if (typeof key === 'number') return `${path}[${key}]`;
  return path ? `${path}.${key}` : key;
}

// Duplicate keys in a JSON source text: [{ key, path }], where path is the
// object holding the key ('' for the root). Keys are compared after JSON
// unescaping, so "a" and "\u0061" are duplicates. The text is assumed to be
// valid JSON (call it after JSON.parse succeeds).
export function duplicateKeys(text) {
  const source = String(text);
  const out = [];
  const stack = [];
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    const top = stack.at(-1);
    if (ch === '"') {
      let j = i + 1;
      while (j < source.length && source[j] !== '"') j += source[j] === '\\' ? 2 : 1;
      if (top?.keys && top.expectKey) {
        const raw = source.slice(i, j + 1);
        let key = raw;
        try {
          key = JSON.parse(raw);
        } catch {
          // keep the raw text
        }
        if (top.keys.has(key)) out.push({ key, path: top.path });
        top.keys.add(key);
        top.lastKey = key;
        top.expectKey = false;
      }
      i = j + 1;
      continue;
    }
    if (ch === '{' || ch === '[') {
      const path = top ? childPath(top.path, top.keys ? top.lastKey : top.index) : '';
      stack.push(ch === '{' ? { keys: new Set(), expectKey: true, path, lastKey: null } : { keys: null, path, index: 0 });
    } else if (ch === '}' || ch === ']') {
      stack.pop();
    } else if (ch === ',' && top) {
      if (top.keys) top.expectKey = true;
      else top.index += 1;
    }
    i += 1;
  }
  return out;
}

// Parses one JSON-LD block. Returns { parsed, ok, findings: { parse, roundTrip } }.
export function jsonLdBlockFindings(text, index = 0) {
  const element = `ld+json[${index}]`;
  const result = { parsed: undefined, ok: false, findings: { parse: [], roundTrip: [] } };
  try {
    result.parsed = JSON.parse(text);
    result.ok = true;
  } catch (error) {
    result.findings.parse.push(finding(element, normalize(text).slice(0, 80), `JSON-LD does not parse: ${error.message}`));
    return result;
  }
  if (!isDeepStrictEqual(JSON.parse(JSON.stringify(result.parsed)), result.parsed)) {
    result.findings.roundTrip.push(finding(element, '', 'JSON-LD changes when re-serialised (JSON.parse(JSON.stringify(x)) differs)'));
  }
  for (const { key, path } of duplicateKeys(text)) {
    result.findings.roundTrip.push(finding(path ? `${element} ${path}` : element, key, `duplicate key "${key}"`));
  }
  return result;
}

// ---------------------------------------------------------------------------
// Rule: JSON-LD facts (Property 26)

// The kuisytihar.com page URLs: SITE_ORIGIN + url and canonical of each page.
export function pageUrlSet(pages = manifestPages, siteOrigin = SITE_ORIGIN) {
  const urls = new Set();
  for (const page of pages) {
    if (page?.url) urls.add(`${siteOrigin}${page.url}`);
    if (page?.canonical) urls.add(page.canonical);
  }
  return urls;
}

// The fact values of a parsed JSON-LD value: [{ path, value }], value as a
// normalised string. Applies the exclusion list in the header.
export function factLeaves(value, pageUrls = pageUrlSet(), path = '', key = null) {
  if (key !== null && EXCLUDED_KEYS.includes(key)) return [];
  if (typeof value === 'string') {
    if (key !== null && PAGE_URL_KEYS.includes(key) && pageUrls.has(value.trim())) return [];
    return [{ path, value: normalize(value) }];
  }
  if (typeof value === 'number') return [{ path, value: String(value) }];
  if (Array.isArray(value)) {
    return value.flatMap((item, i) => factLeaves(item, pageUrls, childPath(path, i), key));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => factLeaves(v, pageUrls, childPath(path, k), k));
  }
  return [];
}

// Every string and number scalar in a parsed YAML or JSON value, normalised.
export function scalarValues(value) {
  if (typeof value === 'string') return [normalize(value)];
  if (typeof value === 'number') return [String(value)];
  if (Array.isArray(value)) return value.flatMap(scalarValues);
  if (value && typeof value === 'object') return Object.values(value).flatMap(scalarValues);
  return [];
}

// The values one parsed Source_Record contributes: the scalars under its
// top-level SOURCE_VALUE_FIELDS. A record that is not a mapping gives none.
export function sourceRecordValues(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return [];
  return SOURCE_VALUE_FIELDS.flatMap((field) => scalarValues(record[field]));
}

// Builds the fact set: { values: Set, errors: [] }. documents are parsed
// facts files (every scalar counts); sourceRecords are parsed Source_Records
// (only sourceRecordValues() counts).
export function factSetFrom(documents = [], errors = [], sourceRecords = []) {
  const values = [...documents.flatMap(scalarValues), ...sourceRecords.flatMap(sourceRecordValues)];
  return { values: new Set(values), errors: [...errors] };
}

// Findings for each fact value not in the fact set. With fact-set errors
// (facts.yaml missing or unparseable), one finding per error instead.
export function jsonLdFactFindings(leaves, factSet, index = 0) {
  if (factSet.errors.length > 0) return factSet.errors.map((message) => finding(FACTS_FILE, '', message));
  const seen = new Set();
  const out = [];
  for (const { path, value } of leaves) {
    if (factSet.values.has(value) || seen.has(value)) continue;
    seen.add(value);
    out.push(finding(`ld+json[${index}] ${path}`, value, 'JSON-LD value is not in claims/facts.yaml or a Source_Record'));
  }
  return out;
}

// ---------------------------------------------------------------------------
// One page

// Applies every rule to one parsed Core_Page and returns its violations.
// options: { page (PageRecord), factSet, pageUrls }. Uniqueness is checked
// across pages in run().
export function checkDocument(document, { page = {}, factSet = factSetFrom([], [FACTS_MISSING]), pageUrls = pageUrlSet() } = {}) {
  const violations = [];
  const add = (rule, items) => {
    for (const item of items) violations.push({ page: page.outPath, ...item, rule });
  };

  add(RULES.TITLE, titleFindings(document, page));
  add(RULES.DESCRIPTION, descriptionFindings(document, page));
  add(RULES.CANONICAL, canonicalFindings(document, page));
  add(RULES.OPEN_GRAPH, openGraphFindings(document, page));
  add(RULES.TWITTER_CARD, twitterCardFindings(document));
  add(RULES.FAVICON, faviconFindings(document));
  add(RULES.THEME_COLOR, themeColorFindings(document));
  add(RULES.VIEWPORT, viewportFindings(document));

  const blocks = jsonLdBlocks(document);
  const leaves = [];
  blocks.forEach((text, index) => {
    const block = jsonLdBlockFindings(text, index);
    add(RULES.JSONLD_PARSE, block.findings.parse);
    add(RULES.JSONLD_ROUND_TRIP, block.findings.roundTrip);
    if (block.ok) leaves.push(...factLeaves(block.parsed, pageUrls).map((leaf) => ({ ...leaf, index })));
  });
  if (blocks.length > 0) {
    if (factSet.errors.length > 0) {
      add(RULES.JSONLD_FACTS, jsonLdFactFindings([], factSet));
    } else {
      const byBlock = Map.groupBy(leaves, (leaf) => leaf.index);
      for (const [index, items] of byBlock) add(RULES.JSONLD_FACTS, jsonLdFactFindings(items, factSet, index));
    }
  }
  return violations;
}

export function checkPage(html, options = {}) {
  return checkDocument(parseDocument(html), options);
}

// Counts violations per rule, every rule listed, in RULES order.
export function countByRule(violations) {
  const counts = Object.fromEntries(Object.values(RULES).map((rule) => [rule, 0]));
  for (const v of violations) if (v.rule in counts) counts[v.rule] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Claims files (I/O)

function sourceFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && SOURCE_EXTENSIONS.some((ext) => entry.name.toLowerCase().endsWith(ext)))
    .map((entry) => join(entry.parentPath ?? entry.path, entry.name))
    .sort();
}

// Loads claims/facts.yaml (every scalar) and the SOURCE_VALUE_FIELDS of the
// Source_Records under claims/sources/ from repoRoot. Returns
// { values: Set, errors: [] }; a missing facts.yaml or a file that does not
// parse becomes an error, never an empty pass.
export function loadFactSet(repoRoot) {
  const documents = [];
  const sourceRecords = [];
  const errors = [];
  const read = (path, into) => {
    try {
      into.push(parseYaml(readFileSync(path, 'utf8')));
    } catch (error) {
      errors.push(`${relative(repoRoot, path)} does not parse: ${normalize(error.message)}`);
    }
  };
  const factsPath = join(repoRoot, FACTS_FILE);
  if (existsSync(factsPath)) read(factsPath, documents);
  else errors.push(FACTS_MISSING);
  for (const path of sourceFiles(join(repoRoot, SOURCES_DIR))) read(path, sourceRecords);
  return factSetFrom(documents, errors, sourceRecords);
}

// ---------------------------------------------------------------------------
// Runner entry point

// Context, passed by the audit runner. Every field has a default so the audit
// also runs on its own:
//   distDir      path to the built site, default "dist"
//   pages        PageRecord[], default the pages in site.manifest.js
//   siteOrigin   default SITE_ORIGIN
//   frozenPages  outPaths of frozen pages, default from pages
//   repoRoot     where claims/ lives, default the repository root
//   log          where the per-rule counts go, default console.log
// files is accepted and unused. Returns { violations, exempt }.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, siteOrigin = SITE_ORIGIN, log = console.log } = context;
  const repoRoot = context.repoRoot ?? resolve(import.meta.dirname, '..');
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);
  const factSet = loadFactSet(repoRoot);
  const pageUrls = pageUrlSet(pages, siteOrigin);

  const violations = [];
  const exempt = [];
  const titles = [];
  const descriptions = [];
  for (const page of pages) {
    if (frozenPages.includes(page.outPath)) {
      exempt.push({ page: page.outPath, reason: 'frozen, content unchanged per Requirement 13.3' });
      continue;
    }
    if (!isCorePage(page)) {
      exempt.push({ page: page.outPath, reason: `${page.group} page, not a Core_Page; no metadata rules apply` });
      continue;
    }
    const path = join(distDir, page.outPath);
    if (!existsSync(path)) {
      violations.push({ page: page.outPath, element: 'file', value: '', message: `${path} does not exist`, rule: RULES.MISSING_PAGE });
      continue;
    }
    const document = parseDocument(readFileSync(path, 'utf8'));
    violations.push(...checkDocument(document, { page, factSet, pageUrls }));
    const pageTitles = headTitles(document);
    const pageDescriptions = metaContents(document, 'description');
    if (pageTitles.length === 1) titles.push({ page: page.outPath, value: pageTitles[0] });
    if (pageDescriptions.length === 1) descriptions.push({ page: page.outPath, value: pageDescriptions[0] });
  }
  violations.push(...duplicateFindings(titles, { rule: RULES.TITLE_UNIQUE, element: '<title>' }));
  violations.push(...duplicateFindings(descriptions, { rule: RULES.DESCRIPTION_UNIQUE, element: 'meta description' }));

  const counts = countByRule(violations);
  log(`  meta per rule: ${Object.entries(counts).map(([rule, count]) => `${rule} ${count}`).join(', ')}`);
  if (factSet.errors.length > 0) log(`  fact set: ${factSet.errors.join('; ')}`);
  return { violations, exempt };
}
