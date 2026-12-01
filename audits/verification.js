// Verification-page audit (task 12.4): Property 24, Requirements 11.2, 11.3
// and 11.4.
//
// Every rule reads the built pages in dist/. Each exported *Findings()
// function takes a parsed document (and the values it needs) and returns its
// findings, so tests call it directly. Only run(), loadRequirementFacts() and
// meta.js's loadFactSet() read files.
//
// Violation: { page, element, value, message, rule }
//
// Rules (RULES):
//   changelog-order  Requirement 11.4. Every time[datetime] inside the
//                    changelog's entry list, in document order, is
//                    non-increasing (newest first; equal dates are allowed).
//                    An entry (an <li> child of the list) without a
//                    time[datetime] fails, and so does a datetime that is not
//                    a valid YYYY-MM-DD date. The entry list is the
//                    [data-changelog] element, else the first <ol>, else the
//                    first <ul> in the main content.
//   sourced-values   Requirement 11.3. Every date, number and credential in
//                    the visible main-content text of a Verification_Page, and
//                    every time[datetime] value there, is in the sourced value
//                    set. Both the visible text and the datetime attribute of a
//                    changelog <time> are checked, so a changelog date with no
//                    Source_Record fails on either. Each distinct value is
//                    reported once per page (text and attribute separately).
//   exact-fact       Requirement 11.2. Each fact in the `facts` list of
//                    claims/facts.yaml appears on facts.html with exactly its
//                    `value` text (whitespace collapsed, case-sensitive), at
//                    least once, inside one block of text (a <dd>, <td>, <p>...).
//   fact-form        Requirement 11.2. A Requirement 11.2 fact shown on
//                    facts.html in another form fails. Detected: a date with
//                    the same day written differently (ISO, abbreviated or BM
//                    month, other case, "Month D, YYYY"), a month-year of a fact
//                    date (a rounded date), a number with the same digits
//                    written differently (for example with thousands commas),
//                    and a registration number that differs only in case or
//                    hyphen. Visible text only; datetime attributes are not
//                    a display form.
//   rebuild-entry    Requirement 11.4, release mode only. With
//                    `--release-date YYYY-MM-DD` (context.flags['release-date']),
//                    changelog.html has an entry whose time[datetime] equals
//                    that date and whose text contains one of REBUILD_WORDS
//                    ("rebuild", "rebuilds", "rebuilt", the words design.md,
//                    requirements.md and tasks.md use for this work), matched
//                    as whole words after copy.js normalizeSentence(). Without
//                    the flag the rule logs "skipped, release mode only" and
//                    never fails.
//   fact-set         claims/facts.yaml missing or unparseable, a Source_Record
//                    that does not parse, or facts.yaml without a `facts` list.
//                    The sourced, exact-fact and fact-form rules then do not run.
//   missing-page     a Verification_Page in the manifest missing from dist/.
//
// Decisions (task 12.4, recorded here):
//   - Verification_Pages are the manifest pages in the `verification` group
//     (about, facts, changelog). Every other page is listed as exempt; frozen
//     pages are out of scope.
//   - Main content is content.js contentRoot(): <main> if present (else the
//     body without its page-level header and footer), always without <nav>.
//     Text is split into blocks with copy.js textBlocks().
//   - What is scanned (scanValues): ISO dates (YYYY-MM-DD), "D Month YYYY",
//     "Month D, YYYY" and "Month YYYY" with English and BM month names and
//     their usual abbreviations, registration-number shapes (1 to 3 letters
//     then 5 or more digits with an optional "-X" suffix, or 5 or more digits
//     then "-X"), and numbers of 2 or more digits. A digit run touching a
//     letter before it (GA4, A3, a hash) is not a number.
//   - Normalisation: dates compare as their ISO day, so "16 March 2025",
//     "16 Mac 2025" and "2025-03-16" are the same value; a month-year compares
//     as YYYY-MM and only matches a sourced month-year, never a sourced day;
//     numbers compare without thousands commas; registration numbers compare
//     upper-cased without hyphens.
//   - The sourced value set is every date, number and credential found by
//     scanValues() in every string loaded by meta.js loadFactSet(): all fields
//     of claims/facts.yaml (value, iso_date, site constants) and, from each
//     Source_Record, only the structured value fields in meta.js
//     SOURCE_VALUE_FIELDS (`date`). Free-text fields never count as sources:
//     a date or number that appears only in a Source_Record's note, document
//     or confirmed_by field, or in its claim_ids, is not sourced.
//   - The Requirement 11.2 facts are the `facts` list of claims/facts.yaml,
//     read by loadRequirementFacts() with the same yaml parser, because
//     loadFactSet() returns flat values without ids.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { parse as parseYaml } from 'yaml';

import { pages as manifestPages } from '../site.manifest.js';
import { isIsoDate } from './claims.js';
import { contentRoot } from './content.js';
import { normalizeSentence, textBlocks } from './copy.js';
import { parseDocument } from './lib/html.js';
import { FACTS_FILE, loadFactSet, normalize } from './meta.js';

export const RULES = Object.freeze({
  CHANGELOG_ORDER: 'changelog-order', // Requirement 11.4
  SOURCED: 'sourced-values', // Requirement 11.3
  EXACT_FACT: 'exact-fact', // Requirement 11.2
  FACT_FORM: 'fact-form', // Requirement 11.2
  REBUILD_ENTRY: 'rebuild-entry', // Requirement 11.4, release mode only
  FACT_SET: 'fact-set',
  MISSING_PAGE: 'missing-page',
});

export const VERIFICATION_GROUP = 'verification';
export const CHANGELOG_PAGE = 'changelog.html';
export const FACTS_PAGE = 'facts.html';
export const RELEASE_FLAG = 'release-date';
export const REBUILD_WORDS = Object.freeze(['rebuild', 'rebuilds', 'rebuilt']);
export const SKIPPED_MESSAGE = 'skipped, release mode only (pass --release-date YYYY-MM-DD)';
export const NO_FACTS_LIST = 'claims/facts.yaml has no facts list';

const NOT_SOURCED = 'is not in claims/facts.yaml or a Source_Record';

// English and BM month names and abbreviations, lower case, to month number.
export const MONTH_NUMBERS = Object.freeze({
  january: 1, januari: 1, jan: 1,
  february: 2, februari: 2, feb: 2,
  march: 3, mac: 3, mar: 3,
  april: 4, apr: 4,
  may: 5, mei: 5,
  june: 6, jun: 6,
  july: 7, julai: 7, jul: 7,
  august: 8, ogos: 8, aug: 8, ogo: 8,
  september: 9, sept: 9, sep: 9,
  october: 10, oktober: 10, oct: 10, okt: 10,
  november: 11, nov: 11,
  december: 12, disember: 12, dec: 12, dis: 12,
});

const MONTH = `(?:${Object.keys(MONTH_NUMBERS).sort((a, b) => b.length - a.length).join('|')})(?!\\p{L})\\.?`;
const START = '(?<![\\p{L}\\p{N}])';
const NO_DIGIT_AFTER = '(?!\\p{N})';

// One pass, left to right; the first alternative that matches at a position
// wins, so the digits of a date are never also read as numbers.
export const VALUE_PATTERN = new RegExp(
  [
    `(?<iso>${START}\\d{4}-\\d{2}-\\d{2}${NO_DIGIT_AFTER})`,
    `(?<dmy>${START}\\d{1,2}\\s+${MONTH}\\s+\\d{4}${NO_DIGIT_AFTER})`,
    `(?<mdy>${START}${MONTH}\\s+\\d{1,2},?\\s+\\d{4}${NO_DIGIT_AFTER})`,
    `(?<my>${START}${MONTH}\\s+\\d{4}${NO_DIGIT_AFTER})`,
    `(?<registration>${START}(?:[A-Z]{1,3}\\d{5,}(?:-[A-Z])?|\\d{5,}-[A-Z])(?![\\p{L}\\p{N}]))`,
    `(?<number>${START}(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?${NO_DIGIT_AFTER})`,
  ].join('|'),
  'giu',
);

const KINDS = Object.freeze({ iso: 'date', dmy: 'date', mdy: 'date', my: 'month', registration: 'registration', number: 'number' });

const pad = (n) => String(n).padStart(2, '0');

function monthNumber(name) {
  return MONTH_NUMBERS[String(name).toLowerCase().replace(/\.$/, '')] ?? null;
}

// The comparison key of one match, or null when it is not a value.
function valueKey(group, raw) {
  const text = normalize(raw);
  if (group === 'iso') return `date:${text}`;
  if (group === 'dmy' || group === 'mdy') {
    const m = group === 'dmy'
      ? /^(?<d>\d{1,2}) (?<m>\p{L}+\.?) (?<y>\d{4})$/u.exec(text)
      : /^(?<m>\p{L}+\.?) (?<d>\d{1,2}),? (?<y>\d{4})$/u.exec(text);
    const month = m && monthNumber(m.groups.m);
    return month ? `date:${m.groups.y}-${pad(month)}-${pad(m.groups.d)}` : null;
  }
  if (group === 'my') {
    const m = /^(?<m>\p{L}+\.?) (?<y>\d{4})$/u.exec(text);
    const month = m && monthNumber(m.groups.m);
    return month ? `month:${m.groups.y}-${pad(month)}` : null;
  }
  if (group === 'registration') return `registration:${text.toUpperCase().replace(/-/g, '')}`;
  if ((text.match(/\d/g) ?? []).length < 2) return null;
  return `number:${text.replace(/,/g, '')}`;
}

// Every date, number and credential in a piece of text, in order:
// [{ kind: 'date' | 'month' | 'registration' | 'number', raw, key }].
export function scanValues(text) {
  const out = [];
  for (const match of String(text ?? '').matchAll(VALUE_PATTERN)) {
    const group = Object.keys(match.groups).find((name) => match.groups[name] !== undefined);
    const key = valueKey(group, match[0]);
    if (key !== null) out.push({ kind: KINDS[group], raw: normalize(match[0]), key });
  }
  return out;
}

// The sourced value set: the key of every value scanValues() finds in the
// fact-set strings.
export function sourcedKeys(values = []) {
  const keys = new Set();
  for (const value of values) for (const token of scanValues(value)) keys.add(token.key);
  return keys;
}

function finding(element, value, message) {
  return { element, value, message };
}

function shorten(text, max = 60) {
  const value = normalize(text);
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

// The text blocks of an element: [{ element, text }].
function blocksOf(element) {
  if (!element) return [];
  return textBlocks(`<!doctype html><html><body>${element.outerHTML}</body></html>`);
}

function blocksText(element) {
  return blocksOf(element).map((block) => block.text).join(' ');
}

function datetimes(root) {
  if (!root) return [];
  return [...root.querySelectorAll('time[datetime]')].map((time) => normalize(time.getAttribute('datetime')));
}

// ---------------------------------------------------------------------------
// Changelog (Requirement 11.4)

export function changelogEntryList(root) {
  if (!root) return null;
  return root.querySelector('[data-changelog]') ?? root.querySelector('ol') ?? root.querySelector('ul');
}

function changelogEntries(list) {
  return list ? [...list.children].filter((child) => (child.localName ?? '').toLowerCase() === 'li') : [];
}

export function changelogOrderFindings(document) {
  const list = changelogEntryList(contentRoot(document));
  if (!list) return [finding('changelog entry list', '', 'no entry list ([data-changelog], <ol> or <ul>) in the main content')];
  const entries = changelogEntries(list);
  if (entries.length === 0) return [finding('changelog entry list', '', 'the entry list has no <li> entries')];

  const out = [];
  entries.forEach((entry, index) => {
    if (datetimes(entry).length === 0) {
      out.push(finding(`entry ${index + 1}`, shorten(blocksText(entry)), 'changelog entry has no <time datetime>'));
    }
  });
  let previous = null;
  for (const value of datetimes(list)) {
    if (!isIsoDate(value)) {
      out.push(finding('time[datetime]', value, 'datetime is not a valid YYYY-MM-DD date'));
      continue;
    }
    if (previous !== null && value > previous) {
      out.push(finding('time[datetime]', value, `dated after the entry above it (${previous}); entries must be newest first`));
    }
    previous = value;
  }
  return out;
}

export function mentionsRebuild(text) {
  return normalizeSentence(text).split(' ').some((word) => REBUILD_WORDS.includes(word));
}

export function rebuildEntryFindings(document, releaseDate) {
  const date = normalize(releaseDate);
  if (!isIsoDate(date)) return [finding(`--${RELEASE_FLAG}`, date, 'release date is not a valid YYYY-MM-DD date')];
  const entries = changelogEntries(changelogEntryList(contentRoot(document)));
  const found = entries.some((entry) => datetimes(entry).includes(date) && mentionsRebuild(blocksText(entry)));
  if (found) return [];
  return [
    finding('changelog entry', date, `no changelog entry with <time datetime="${date}"> that mentions the rebuild (${REBUILD_WORDS.join(', ')})`),
  ];
}

// ---------------------------------------------------------------------------
// Sourced values (Requirement 11.3)

export function sourcedFindings(document, keys = new Set()) {
  const root = contentRoot(document);
  if (!root) return [];
  const out = [];
  const seen = new Set();
  const check = (element, token, where) => {
    if (keys.has(token.key) || seen.has(`${where} ${token.raw}`)) return;
    seen.add(`${where} ${token.raw}`);
    out.push(finding(element, token.raw, `${token.kind} ${NOT_SOURCED}`));
  };
  for (const block of blocksOf(root)) for (const token of scanValues(block.text)) check(block.element, token, 'text');
  for (const value of datetimes(root)) for (const token of scanValues(value)) check('time[datetime]', token, 'attr');
  return out;
}

// ---------------------------------------------------------------------------
// Exact facts on facts.html (Requirement 11.2)

export function exactFactFindings(document, facts = []) {
  const blocks = blocksOf(contentRoot(document)).map((block) => normalize(block.text));
  const out = [];
  for (const fact of facts) {
    if (blocks.some((text) => text.includes(fact.value))) continue;
    out.push(finding(`fact ${fact.id}`, fact.value, `Requirement 11.2 fact "${fact.label}" does not appear exactly on facts.html`));
  }
  return out;
}

export function factFormFindings(document, facts = []) {
  const expected = new Map();
  for (const fact of facts) {
    for (const token of scanValues(fact.value)) {
      expected.set(token.key, { fact, raw: token.raw });
      if (token.kind === 'date') expected.set(`month:${token.key.slice('date:'.length, 'date:'.length + 7)}`, { fact, raw: token.raw });
    }
  }
  const out = [];
  const seen = new Set();
  for (const block of blocksOf(contentRoot(document))) {
    for (const token of scanValues(block.text)) {
      const match = expected.get(token.key);
      if (!match || match.raw === token.raw || seen.has(token.raw)) continue;
      seen.add(token.raw);
      out.push(finding(block.element, token.raw, `Requirement 11.2 fact "${match.fact.label}" shown in another form; write it exactly as "${match.raw}"`));
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Files (I/O)

// The Requirement 11.2 facts: the `facts` list of claims/facts.yaml as
// [{ id, label, value }], value normalised. A missing or unparseable file
// gives no facts and no error here, because loadFactSet() reports it.
export function loadRequirementFacts(repoRoot) {
  const path = join(repoRoot, FACTS_FILE);
  if (!existsSync(path)) return { facts: [], errors: [] };
  let data;
  try {
    data = parseYaml(readFileSync(path, 'utf8'));
  } catch {
    return { facts: [], errors: [] };
  }
  const list = Array.isArray(data?.facts) ? data.facts : [];
  const facts = list
    .map((fact) => ({ id: normalize(fact?.id), label: normalize(fact?.label ?? fact?.id), value: normalize(fact?.value) }))
    .filter((fact) => fact.value !== '');
  return { facts, errors: facts.length === 0 ? [NO_FACTS_LIST] : [] };
}

// Counts violations per rule, every rule listed, in RULES order.
export function countByRule(violations) {
  const counts = Object.fromEntries(Object.values(RULES).map((rule) => [rule, 0]));
  for (const v of violations) if (v.rule in counts) counts[v.rule] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Runner entry point

// Context, passed by the audit runner. Every field has a default:
//   distDir      path to the built site, default "dist"
//   pages        PageRecord[], default the pages in site.manifest.js
//   frozenPages  outPaths of frozen pages, default from pages
//   flags        { 'release-date': 'YYYY-MM-DD' } turns on release mode
//   repoRoot     where claims/ lives, default the repository root
//   log          where the per-rule counts go, default console.log
// siteOrigin and files are accepted and unused. Returns { violations, exempt }.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, flags = {}, log = console.log } = context;
  const repoRoot = context.repoRoot ?? resolve(import.meta.dirname, '..');
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);
  const releaseDate = flags?.[RELEASE_FLAG];
  const releaseMode = releaseDate !== undefined && releaseDate !== null;

  const factSet = loadFactSet(repoRoot);
  const requirementFacts = loadRequirementFacts(repoRoot);
  const errors = [...new Set([...factSet.errors, ...requirementFacts.errors])];
  const keys = sourcedKeys(factSet.values);

  const violations = [];
  const exempt = [];
  const add = (page, rule, items) => {
    for (const item of items) violations.push({ page, ...item, rule });
  };

  for (const message of errors) add(FACTS_FILE, RULES.FACT_SET, [finding(FACTS_FILE, '', message)]);

  for (const page of pages) {
    if (frozenPages.includes(page.outPath)) {
      exempt.push({ page: page.outPath, reason: 'frozen, out of scope' });
      continue;
    }
    if (page.group !== VERIFICATION_GROUP) {
      exempt.push({ page: page.outPath, reason: `${page.group} page, not a Verification_Page` });
      continue;
    }
    const path = join(distDir, page.outPath);
    if (!existsSync(path)) {
      add(page.outPath, RULES.MISSING_PAGE, [finding('file', '', `${path} does not exist`)]);
      continue;
    }
    const document = parseDocument(readFileSync(path, 'utf8'));
    if (errors.length === 0) add(page.outPath, RULES.SOURCED, sourcedFindings(document, keys));
    if (page.outPath === CHANGELOG_PAGE) {
      add(page.outPath, RULES.CHANGELOG_ORDER, changelogOrderFindings(document));
      if (releaseMode) add(page.outPath, RULES.REBUILD_ENTRY, rebuildEntryFindings(document, releaseDate));
    }
    if (page.outPath === FACTS_PAGE && errors.length === 0) {
      add(page.outPath, RULES.EXACT_FACT, exactFactFindings(document, requirementFacts.facts));
      add(page.outPath, RULES.FACT_FORM, factFormFindings(document, requirementFacts.facts));
    }
  }

  const counts = countByRule(violations);
  const parts = Object.entries(counts).map(([rule, count]) =>
    rule === RULES.REBUILD_ENTRY && !releaseMode ? `${rule} skipped` : `${rule} ${count}`,
  );
  log(`  verification per rule: ${parts.join(', ')}`);
  log(releaseMode ? `  ${RULES.REBUILD_ENTRY}: release mode, --${RELEASE_FLAG} ${releaseDate}` : `  ${RULES.REBUILD_ENTRY}: ${SKIPPED_MESSAGE}`);
  return { violations, exempt };
}
