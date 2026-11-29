// Copy audit (task 6.2; Requirements 2.1, 2.4, 2.5, 2.6, 2.7, 2.11, 3.3 and
// 14.9; design.md "Copy audit (audits/copy)" and Property 1).
//
// The exported check functions are pure: they take strings and return counts,
// violations or warnings, with no file I/O. Only run() reads files.
//
// What it checks, on the visible text of every in-scope page:
//
//   Counts (violations; printed as exactly three counts, Requirement 14.9)
//     em dashes      every U+2014 character
//     banned words   seamless, cutting-edge, revolutionary, unlock, elevate,
//                    empower, game-changing, solusi, synergy, one-stop
//     placeholders   lorem, TODO, coming soon, xxx
//   Register (violation)
//     "aku" or "kau" on a page whose manifest lang is "ms" (Requirement 2.7)
//   Review (warnings; listed for a person, never fail the run)
//     team words     kami, pasukan, we, our team (Requirement 2.6)
//     superlatives   terbaik, paling, nombor satu, best, #1 (Requirement 3.3)
//     inflections    a banned word with letters added, e.g. "unlocked"
//   Legacy sentences (violation, Requirement 2.1)
//     a sentence whose normalized SHA-256 is in
//     audits/config/legacy-sentence-hashes.txt, unless its hash is listed in
//     audits/config/approved-legacy-sentences.txt AND quoted in
//     acceptance/owner-decisions.md
//
// Choices the spec leaves open, stated here:
//
//   Scope. Pages in the manifest groups "core" and "verification" (together
//   the Core_Pages) and "content". Frozen pages and utility pages are
//   reported as exempt with a reason, never skipped silently.
//
//   Visible text. visibleText() from lib/html.js: body text outside script,
//   style and template, plus alt text. Before reading it, the page is cut
//   into blocks at block-level elements (p, h1 to h6, li, td, br, img and so
//   on, see BLOCK_TAGS), so a heading never fuses with the paragraph under it
//   and each finding names its element.
//
//   Matching. Case-insensitive. A term matches only as a whole word: the
//   characters on either side must not be letters, digits or combining marks,
//   so any punctuation, space or the start or end of a block is a boundary
//   ("Seamless," and "(unlock)" match; "kaunter", "akun" and "pakaian" do not
//   match "kau" or "aku"). The parts of a hyphenated or two-word term may be
//   joined by any run of spaces, hyphens or dashes, so "cutting edge" and
//   "game–changing" count too. "xxx" means three or more x letters, so "XXXX"
//   counts once.
//
//   Inflections. The design counts occurrences of the banned terms and says
//   nothing about inflected forms, so the count is exact words only.
//   "unlocked", "seamlessly" or "solusinya" do not add to the banned count;
//   they are flagged for review instead, so a person still sees them.
//
//   Register. Only the whole words "aku" and "kau". Forms such as "engkau" or
//   "kaulah" are not matched.
//
//   Legacy sentences. Each block is split into sentences after ".", "!", "?"
//   or "…" (optionally followed by a closing quote or bracket) and whitespace.
//   normalizeSentence() then applies NFKC, lower-cases, turns every run of
//   characters that are not letters, digits or combining marks into one space
//   and trims, so case, whitespace and all punctuation (surrounding or inner)
//   are ignored. Sentences with fewer than MIN_SENTENCE_WORDS (4) words after
//   normalizing are skipped, to avoid false matches on labels such as
//   "Hubungi". scripts/legacy-hashes.mjs generates the hash file with these
//   same functions. Findings print the sentence from the page under audit
//   (that text is already in the page source); the config files hold hashes
//   only.
//
// Violation and warning shape: { page, element, value, message }
//   page     built path such as "index.html", or a config file path
//   element  the block element the text sits in, such as "<p>"
//   value    a short excerpt around the finding, or the sentence
//   message  one sentence for the report

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { pages as manifestPages } from '../site.manifest.js';
import { parseDocument, visibleText } from './lib/html.js';

export const EM_DASH = '\u2014';

export const BANNED_TERMS = Object.freeze([
  'seamless',
  'cutting-edge',
  'revolutionary',
  'unlock',
  'elevate',
  'empower',
  'game-changing',
  'solusi',
  'synergy',
  'one-stop',
]);

export const PLACEHOLDER_TERMS = Object.freeze(['lorem', 'TODO', 'coming soon', 'xxx']);

// Fail on BM pages (Requirement 2.7).
export const BM_REGISTER_TERMS = Object.freeze(['aku', 'kau']);

// Flag for review (Requirements 2.6 and 3.3).
export const TEAM_TERMS = Object.freeze(['kami', 'pasukan', 'we', 'our team']);
export const SUPERLATIVE_TERMS = Object.freeze(['terbaik', 'paling', 'nombor satu', 'best', '#1']);

export const MIN_SENTENCE_WORDS = 4;

// Manifest groups the copy audit covers: the Core_Pages and content pages.
export const IN_SCOPE_GROUPS = Object.freeze(['core', 'verification', 'content']);

const AUDITS_DIR = import.meta.dirname;
export const CONFIG_DIR = join(AUDITS_DIR, 'config');
export const OWNER_DECISIONS_PATH = resolve(AUDITS_DIR, '..', 'acceptance', 'owner-decisions.md');
export const LEGACY_HASHES_FILE = 'legacy-sentence-hashes.txt';
export const APPROVED_LEGACY_FILE = 'approved-legacy-sentences.txt';

const SHA256_HEX = /^[0-9a-f]{64}$/;

// ---------------------------------------------------------------------------
// Term matching

const NOT_WORD_BEFORE = '(?<![\\p{L}\\p{N}\\p{M}])';
const NOT_WORD_AFTER = '(?![\\p{L}\\p{N}\\p{M}])';
// Between the parts of a two-word or hyphenated term: spaces, hyphens, dashes.
const PART_SEPARATOR = '[-\\s\\u2010-\\u2015\\u2212]+';

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function termSource(term) {
  if (term.toLowerCase() === 'xxx') return 'x{3,}';
  return term.split(/[\s-]+/).map(escapeRegex).join(PART_SEPARATOR);
}

// A global, case-insensitive, Unicode regex for one term as a whole word.
// With inflected: true it matches the term followed by one or more letters
// (e.g. "unlocked" for "unlock") and never the bare term.
export function termPattern(term, { inflected = false } = {}) {
  const tail = inflected ? '[\\p{L}\\p{M}]+' : '';
  return new RegExp(`${NOT_WORD_BEFORE}(?:${termSource(term)})${tail}${NOT_WORD_AFTER}`, 'giu');
}

// Every occurrence of any of the terms in text, in text order:
// [{ term, match, index }].
export function findTerms(text, terms, options = {}) {
  const source = String(text ?? '');
  const found = [];
  for (const term of terms) {
    for (const match of source.matchAll(termPattern(term, options))) {
      found.push({ term, match: match[0], index: match.index });
    }
  }
  return found.sort((a, b) => a.index - b.index);
}

export function countEmDashes(text) {
  return (String(text ?? '').match(/\u2014/g) ?? []).length;
}

// The three counts of Property 1 for one piece of visible text.
export function countCopy(text) {
  return {
    emDashes: countEmDashes(text),
    banned: findTerms(text, BANNED_TERMS).length,
    placeholders: findTerms(text, PLACEHOLDER_TERMS).length,
  };
}

// ---------------------------------------------------------------------------
// Blocks and sentences

// Elements that start a new block of text. Inline elements (a, span, strong,
// em, code, label and so on) do not.
export const BLOCK_TAGS = Object.freeze([
  'address', 'article', 'aside', 'blockquote', 'br', 'button', 'caption', 'dd', 'details',
  'dialog', 'div', 'dl', 'dt', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1',
  'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hgroup', 'hr', 'img', 'legend', 'li', 'main',
  'nav', 'ol', 'option', 'p', 'pre', 'section', 'summary', 'table', 'tbody', 'td', 'tfoot',
  'th', 'thead', 'tr', 'ul',
]);
const BLOCK_SELECTOR = BLOCK_TAGS.join(',');

// Block markers use Unicode noncharacters, which never occur in real text and
// are not whitespace, so they survive visibleText()'s whitespace collapsing.
const MARK_START = '\uFDD0';
const MARK_END = '\uFDD1';
const MARKER = /\uFDD0(\/?)([^\uFDD1]*)\uFDD1/g;

// Splits a page's visible text into blocks: [{ element, text }], in document
// order. element is the innermost block element, e.g. "<p>", or "<body>" for
// text outside any block element.
export function textBlocks(html) {
  const document = parseDocument(html);
  let root = null;
  try {
    root = document.body ?? document.documentElement;
  } catch {
    root = document.documentElement;
  }
  if (!root) return [];

  for (const element of root.querySelectorAll(BLOCK_SELECTOR)) {
    const tag = element.localName.toLowerCase();
    element.before(document.createTextNode(`${MARK_START}${tag}${MARK_END}`));
    element.after(document.createTextNode(`${MARK_START}/${tag}${MARK_END}`));
  }

  const text = visibleText(document);
  const blocks = [];
  const stack = ['body'];
  const push = (segment) => {
    const trimmed = segment.trim();
    if (trimmed !== '') blocks.push({ element: `<${stack[stack.length - 1]}>`, text: trimmed });
  };
  let last = 0;
  for (const marker of text.matchAll(MARKER)) {
    push(text.slice(last, marker.index));
    if (marker[1] === '/') {
      if (stack.length > 1) stack.pop();
    } else {
      stack.push(marker[2]);
    }
    last = marker.index + marker[0].length;
  }
  push(text.slice(last));
  return blocks;
}

// A sentence ends at ".", "!", "?" or "…", optionally followed by closing
// quotes or brackets, when whitespace follows.
const SENTENCE_BREAK = /(?<=[.!?\u2026]+["'\u2019\u201D\u00BB)\]]*)\s+/u;

export function splitSentences(text) {
  return String(text ?? '')
    .split(SENTENCE_BREAK)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence !== '');
}

// The one normalizer for legacy-sentence hashes, used by this audit and by
// scripts/legacy-hashes.mjs: NFKC, lower case, every run of characters other
// than letters, digits and combining marks becomes one space, then trim.
export function normalizeSentence(sentence) {
  return String(sentence ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
    .trim();
}

export function wordCount(normalized) {
  return normalized === '' ? 0 : normalized.split(' ').length;
}

export function sha256Hex(text) {
  return createHash('sha256').update(String(text), 'utf8').digest('hex');
}

// The hash of one sentence, or null when it has fewer than
// MIN_SENTENCE_WORDS words after normalizing.
export function sentenceHash(sentence) {
  const normalized = normalizeSentence(sentence);
  if (wordCount(normalized) < MIN_SENTENCE_WORDS) return null;
  return sha256Hex(normalized);
}

// Every hashable sentence of a page: [{ element, sentence, hash }].
export function pageSentences(html) {
  const out = [];
  for (const block of textBlocks(html)) {
    for (const sentence of splitSentences(block.text)) {
      const hash = sentenceHash(sentence);
      if (hash !== null) out.push({ element: block.element, sentence, hash });
    }
  }
  return out;
}

// The set of sentence hashes of a page. scripts/legacy-hashes.mjs uses it.
export function sentenceHashesFromHtml(html) {
  return new Set(pageSentences(html).map((entry) => entry.hash));
}

// ---------------------------------------------------------------------------
// Config files

// Parses legacy-sentence-hashes.txt: "#" comment lines, blank lines and one
// lower-case SHA-256 per line. Returns { hashes: Set, problems }.
export function parseHashList(text) {
  const hashes = new Set();
  const problems = [];
  String(text ?? '').split(/\r\n|\r|\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    if (SHA256_HEX.test(line)) hashes.add(line);
    else problems.push({ line: index + 1, value: line.slice(0, 80), message: 'line is not a lower-case SHA-256 hex hash' });
  });
  return { hashes, problems };
}

// Parses approved-legacy-sentences.txt: "#" comment lines, blank lines and
// "<sha256> <label>" entries. Returns { entries: [{ line, hash, label }],
// problems }.
export function parseApprovedList(text) {
  const entries = [];
  const problems = [];
  String(text ?? '').split(/\r\n|\r|\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const match = line.match(/^([0-9a-f]{64})\s+(\S.*)$/);
    if (match) entries.push({ line: index + 1, hash: match[1], label: match[2].trim() });
    else problems.push({ line: index + 1, value: line.slice(0, 80), message: 'entry must be "<sha256> <short neutral label>"' });
  });
  return { entries, problems };
}

// An approved entry counts only when acceptance/owner-decisions.md quotes its
// full hash. Returns { approved: Set, problems }.
export function checkApprovals(entries, ownerDecisionsText) {
  const decisions = String(ownerDecisionsText ?? '').toLowerCase();
  const approved = new Set();
  const problems = [];
  for (const entry of entries) {
    if (ownerDecisionsText != null && decisions.includes(entry.hash)) {
      approved.add(entry.hash);
    } else {
      problems.push({
        line: entry.line,
        value: entry.label,
        message: `no owner approval in acceptance/owner-decisions.md quotes the hash ${entry.hash.slice(0, 12)}..., so the sentence is not approved`,
      });
    }
  }
  return { approved, problems };
}

// ---------------------------------------------------------------------------
// One page

function excerpt(text, index, length, radius = 30) {
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + length + radius);
  return `${start > 0 ? '...' : ''}${text.slice(start, end)}${end < text.length ? '...' : ''}`;
}

function shorten(text, max = 100) {
  return text.length > max ? `${text.slice(0, max - 3)}...` : text;
}

// Audits one page. page is { outPath, lang }. options: legacyHashes and
// approvedHashes (Sets of hex hashes). Returns { counts, violations, warnings }.
export function auditPage(page, html, { legacyHashes = new Set(), approvedHashes = new Set() } = {}) {
  const counts = { emDashes: 0, banned: 0, placeholders: 0 };
  const violations = [];
  const warnings = [];
  const at = (list, block, value, message) =>
    list.push({ page: page.outPath, element: block.element, value, message });

  for (const block of textBlocks(html)) {
    const { text } = block;

    for (let index = text.indexOf(EM_DASH); index !== -1; index = text.indexOf(EM_DASH, index + 1)) {
      counts.emDashes += 1;
      at(violations, block, excerpt(text, index, 1), 'em dash (U+2014) in visible copy (Requirement 2.4)');
    }
    for (const hit of findTerms(text, BANNED_TERMS)) {
      counts.banned += 1;
      at(violations, block, excerpt(text, hit.index, hit.match.length), `banned word or phrase "${hit.term}" (Requirement 2.5)`);
    }
    for (const hit of findTerms(text, PLACEHOLDER_TERMS)) {
      counts.placeholders += 1;
      at(violations, block, excerpt(text, hit.index, hit.match.length), `placeholder text "${hit.term}" (Requirement 2.11)`);
    }
    if (page.lang === 'ms') {
      for (const hit of findTerms(text, BM_REGISTER_TERMS)) {
        at(violations, block, excerpt(text, hit.index, hit.match.length), `"${hit.match}" breaks the "saya" register on a BM page (Requirement 2.7)`);
      }
    }

    for (const hit of findTerms(text, TEAM_TERMS)) {
      at(warnings, block, excerpt(text, hit.index, hit.match.length), `"${hit.match}" may imply a team; KDH is a solo operation (Requirement 2.6)`);
    }
    for (const hit of findTerms(text, SUPERLATIVE_TERMS)) {
      at(warnings, block, excerpt(text, hit.index, hit.match.length), `"${hit.match}" may be a superlative about other operators (Requirement 3.3)`);
    }
    for (const hit of findTerms(text, BANNED_TERMS, { inflected: true })) {
      at(warnings, block, excerpt(text, hit.index, hit.match.length), `"${hit.match}" is a form of the banned word "${hit.term}"; not counted, review it (Requirement 2.5)`);
    }

    for (const sentence of splitSentences(text)) {
      const hash = sentenceHash(sentence);
      if (hash !== null && legacyHashes.has(hash) && !approvedHashes.has(hash)) {
        at(
          violations,
          block,
          shorten(sentence),
          `sentence from the old index.html, portfolio.html or consulting.html (sha256 ${hash.slice(0, 12)}); rewrite it or record Akmal's written approval (Requirement 2.1)`,
        );
      }
    }
  }
  return { counts, violations, warnings };
}

// The three count lines the copy audit prints (Requirement 14.9).
export function formatCounts(counts) {
  return [
    `    em dashes (U+2014): ${counts.emDashes}`,
    `    banned words and phrases: ${counts.banned}`,
    `    placeholders: ${counts.placeholders}`,
  ];
}

// ---------------------------------------------------------------------------
// Runner entry point

function readIfExists(path) {
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}

function configViolations(file, problems) {
  return problems.map((problem) => ({
    page: `audits/config/${file}`,
    element: `line ${problem.line}`,
    value: problem.value,
    message: problem.message,
  }));
}

// Context, passed by the audit runner (task 6.1). Every field has a default so
// the audit also runs on its own:
//   distDir             path to the built site, default "dist"
//   pages               PageRecord[], default the pages in site.manifest.js
//   frozenPages         outPaths of frozen pages, default from pages
//   configDir           default audits/config
//   ownerDecisionsPath  default acceptance/owner-decisions.md
//   log                 where the counts and review list go, default console.log
// Returns { violations, exempt, counts, warnings }. Warnings never fail the run.
export function run(context = {}) {
  const {
    distDir = 'dist',
    pages = manifestPages,
    configDir = CONFIG_DIR,
    ownerDecisionsPath = OWNER_DECISIONS_PATH,
    log = console.log,
  } = context;
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);

  const violations = [];
  const warnings = [];
  const exempt = [];
  const counts = { emDashes: 0, banned: 0, placeholders: 0 };

  // Legacy hashes. A missing or empty list fails loudly: the check must
  // never pass because it had nothing to compare against.
  const hashText = readIfExists(join(configDir, LEGACY_HASHES_FILE));
  let legacyHashes = new Set();
  if (hashText === null) {
    violations.push({
      page: `audits/config/${LEGACY_HASHES_FILE}`,
      element: 'file',
      value: '',
      message: 'file is missing; run node scripts/legacy-hashes.mjs',
    });
  } else {
    const parsed = parseHashList(hashText);
    legacyHashes = parsed.hashes;
    violations.push(...configViolations(LEGACY_HASHES_FILE, parsed.problems));
    if (legacyHashes.size === 0) {
      violations.push({
        page: `audits/config/${LEGACY_HASHES_FILE}`,
        element: 'file',
        value: '',
        message: 'file holds no hashes, so the legacy-sentence check would pass without checking anything',
      });
    }
  }

  // Approved legacy sentences. A missing file means no approvals.
  const approvedText = readIfExists(join(configDir, APPROVED_LEGACY_FILE));
  let approvedHashes = new Set();
  if (approvedText !== null) {
    const parsed = parseApprovedList(approvedText);
    const checked = checkApprovals(parsed.entries, readIfExists(ownerDecisionsPath));
    approvedHashes = checked.approved;
    violations.push(...configViolations(APPROVED_LEGACY_FILE, [...parsed.problems, ...checked.problems]));
  }

  for (const page of pages) {
    if (frozenPages.includes(page.outPath)) {
      exempt.push({ page: page.outPath, reason: 'frozen, content unchanged per Requirement 13.3' });
      continue;
    }
    if (!IN_SCOPE_GROUPS.includes(page.group)) {
      exempt.push({ page: page.outPath, reason: `${page.group} page; the copy audit covers Core_Pages and content pages` });
      continue;
    }
    const html = readIfExists(join(distDir, page.outPath));
    if (html === null) {
      violations.push({ page: page.outPath, element: 'file', value: '', message: `${join(distDir, page.outPath)} does not exist` });
      continue;
    }
    const result = auditPage(page, html, { legacyHashes, approvedHashes });
    counts.emDashes += result.counts.emDashes;
    counts.banned += result.counts.banned;
    counts.placeholders += result.counts.placeholders;
    violations.push(...result.violations);
    warnings.push(...result.warnings);
  }

  log('  copy counts over the Core_Pages and content pages:');
  for (const line of formatCounts(counts)) log(line);
  if (warnings.length > 0) {
    log('  review (flagged for a person to check; does not fail the run):');
    for (const w of warnings) log(`  REVIEW  ${w.page} ${w.element} ${JSON.stringify(w.value)}  ${w.message}`);
  }

  return { violations, exempt, counts, warnings };
}
