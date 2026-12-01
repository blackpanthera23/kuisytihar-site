// Claim register check (task 12.1; Requirements 3.1, 3.2, 3.4 to 3.8 and
// 14.8; design.md "Claim gate and the GitHub setting the owner must change",
// "Claim register check (audits/claims)", "Claim register and
// Source_Record", Properties 19 and 20).
//
// Two modes share the pure functions below.
//
//   Build mode: run(context), called by audits/run.js (npm run audit --
//   claims). Reconciles the data-claim elements in dist/ with
//   claims/registry.yaml and checks every Source_Record.
//
//   Commit mode: checkRange(range), called by scripts/claims-check.mjs (npm
//   run claims:check -- --range <base>..<head>). For each commit, compares the
//   claims in the source pages and partials with its first parent and fails,
//   naming the claim, when they changed and claims/registry.yaml did not
//   (Requirements 3.5 and 3.6).
//
// Only run() and checkRange() touch files or git; every other export is pure.
//
// Build-mode violations (rule names in RULES):
//   register         claims/registry.yaml missing or unparseable, or an entry
//                    with a malformed field, an unknown page or a duplicate id
//   missing-entry    a data-claim id with no register entry, or an empty id
//   duplicate-claim  a data-claim id on more than one element in the build
//   page-mismatch    a claim found on a page other than its entry's page
//   text-hash        a claim whose text hash differs from its entry
//   missing-source   an entry with no source_record, or whose file is missing
//   source-location  a source_record path under dist/ or public/, absolute,
//                    or outside the repository (Requirement 3.8)
//   source-in-build  Source_Record content found in dist/ (Requirement 3.8)
//   unconfirmed      an entry with an empty confirmed date (Requirement 3.4)
//   missing-page     a page in scope that is missing from dist/
// Commit mode adds:
//   unregistered-change  a claim added, removed or changed in a commit that
//                        leaves claims/registry.yaml unchanged
//
// Warnings (printed for review, returned, never fail the run):
//   number-outside-claim  a date, percentage, currency amount or digit run in
//                         visible text outside every data-claim element
//   unpublished-entry     a register entry whose id is not marked in the build
//
// Choices the spec leaves open, stated here:
//   - Every register entry is checked for its Source_Record and confirmed
//     date, whether or not its claim is marked in the build yet: an entry is
//     a claim meant for publication. Until Akmal confirms the entries (task
//     17.3) the audit fails on them.
//   - Claim text is the element's visible text (lib/html.js visibleText),
//     normalised with normalizeSentence() and hashed with sha256Hex(), both
//     from audits/copy.js. The text hash is the first CLAIM_HASH_LENGTH (12)
//     hex characters. The normaliser drops case and punctuation, so a change
//     in punctuation alone does not change the hash.
//   - A claim id marks one element on one page.
//   - Scope: pages in the manifest groups core, verification and content.
//     Frozen pages and utility pages are exempt and reported.
//   - A register entry not marked in the build is a warning. Property 19
//     passes when every marked claim has a sourced entry, and an entry may
//     land before its markup.
//   - Source_Records are the source_record files the register names plus
//     every file under claims/sources/. Their content "appears in the build"
//     when the whole trimmed file, or any string value in it of at least
//     LEAK_MIN_LENGTH (40) characters, is found (whitespace collapsed) in a
//     text file in dist/ (TEXT_EXTENSIONS), or when a dist/ file sits under
//     claims/.
//   - Number warnings scan the visible text of each block after every
//     data-claim element is removed, for, in this order: dates (yyyy-mm-dd,
//     d Month yyyy, Month d yyyy with English or Malay month names, d/m/yyyy),
//     percentages, currency amounts (RM, MYR, USD, $, €, £, ¥ before the
//     number, or ringgit, MYR, USD after it) and any other digit run. One
//     warning per match.
//
// Commit-mode choices:
//   - Source pages and partials are the .html and .hbs files whose first
//     path segment is not in IGNORED_DIRS (dist, node_modules, .backups and
//     the like).
//   - Each commit is compared with its first parent, a root commit with an
//     empty tree. Only the paths the commit changed (git diff-tree) are read,
//     with git show <rev>:<path>. A path absent on one side has no claims on
//     that side, so added and removed pages are handled.
//   - A change is an id added to or removed from a file, or a different list
//     of text hashes for an id in that file.
//   - git runs through execFileSync with an argument array. A range must be
//     <base>..<head>, neither side starting with "-" or holding whitespace.
//
// Violation shape: { page, element, value, message, rule }.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, isAbsolute, join, posix, relative, resolve } from 'node:path';

import { parse as parseYaml } from 'yaml';

import { pages as manifestPages } from '../site.manifest.js';
import { normalizeSentence, sha256Hex, textBlocks } from './copy.js';
import { parseDocument, visibleText } from './lib/html.js';
import { listFiles } from './lib/resolve.js';

export const RULES = Object.freeze({
  REGISTER: 'register',
  MISSING_ENTRY: 'missing-entry',
  DUPLICATE_CLAIM: 'duplicate-claim',
  PAGE_MISMATCH: 'page-mismatch',
  TEXT_HASH: 'text-hash',
  MISSING_SOURCE: 'missing-source',
  SOURCE_LOCATION: 'source-location',
  SOURCE_IN_BUILD: 'source-in-build',
  UNCONFIRMED: 'unconfirmed',
  MISSING_PAGE: 'missing-page',
  UNREGISTERED_CHANGE: 'unregistered-change',
});

export const WARNING_RULES = Object.freeze({
  NUMBER: 'number-outside-claim',
  UNPUBLISHED: 'unpublished-entry',
});

export const CLAIM_ATTRIBUTE = 'data-claim';
export const CLAIM_HASH_LENGTH = 12;
export const REGISTRY_FILE = 'claims/registry.yaml';
export const SOURCES_DIR = 'claims/sources';
export const IN_SCOPE_GROUPS = Object.freeze(['core', 'verification', 'content']);
export const FORBIDDEN_SOURCE_DIRS = Object.freeze(['dist', 'public']);
export const LEAK_MIN_LENGTH = 40;
export const TEXT_EXTENSIONS = Object.freeze([
  '.html', '.htm', '.js', '.mjs', '.css', '.txt', '.xml', '.json', '.yaml', '.yml', '.md', '.svg', '.map', '.webmanifest',
]);
export const SOURCE_PAGE_EXTENSIONS = Object.freeze(['.html', '.hbs']);
export const IGNORED_DIRS = Object.freeze([
  'dist', 'node_modules', '.backups', '.kiro', '.git', '.github', 'coverage', 'audits', 'scripts',
]);

const REPO_ROOT = resolve(import.meta.dirname, '..');
const HASH_PATTERN = new RegExp(`^[0-9a-f]{${CLAIM_HASH_LENGTH}}$`);
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function collapse(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

function shorten(text, max = 100) {
  const value = collapse(text);
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function isIsoDate(text) {
  const match = ISO_DATE.exec(String(text ?? ''));
  if (!match) return false;
  const date = new Date(`${match[0]}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === match[0];
}

// ---------------------------------------------------------------------------
// Claims in HTML

// The short text hash of a claim's visible text.
export function claimTextHash(text) {
  return sha256Hex(normalizeSentence(text)).slice(0, CLAIM_HASH_LENGTH);
}

function claimNodes(document) {
  try {
    return [...document.querySelectorAll(`[${CLAIM_ATTRIBUTE}]`)];
  } catch {
    return [];
  }
}

// Every data-claim element of a page, in document order:
// [{ id, element, text, hash }]. id is the trimmed attribute value.
export function extractClaims(html) {
  return claimNodes(parseDocument(html)).map((node) => {
    const text = visibleText(node);
    return {
      id: (node.getAttribute(CLAIM_ATTRIBUTE) ?? '').trim(),
      element: `<${(node.localName ?? '').toLowerCase()}>`,
      text,
      hash: claimTextHash(text),
    };
  });
}

// ---------------------------------------------------------------------------
// Number warnings

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November',
  'December', 'Januari', 'Februari', 'Julai', 'Ogos', 'Oktober', 'Disember', 'Sept', 'Jan', 'Feb', 'Mar', 'Mac',
  'Apr', 'Mei', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Okt', 'Nov', 'Dec', 'Dis',
].join('|');
const NUM = '\\d+(?:[.,]\\d+)*';
const NOT_WORD_BEFORE = '(?<![\\p{L}\\p{N}])';
const NOT_LETTER_AFTER = '(?!\\p{L})';

export const NUMBER_PATTERN = new RegExp(
  [
    `(?<date>\\d{4}-\\d{2}-\\d{2}|\\d{1,2}\\s+(?:${MONTHS})\\.?,?\\s+\\d{4}|(?:${MONTHS})\\.?\\s+\\d{1,2},?\\s+\\d{4}|\\d{1,2}[/.]\\d{1,2}[/.]\\d{2,4})`,
    `(?<percentage>${NUM}\\s?%|${NUM}\\s+(?:percent|per cent|peratus)${NOT_LETTER_AFTER})`,
    `(?<currency>${NOT_WORD_BEFORE}(?:RM|MYR|USD|US\\$)\\s?${NUM}|[$€£¥]\\s?${NUM}|${NUM}\\s?(?:ringgit|MYR|USD)${NOT_LETTER_AFTER})`,
    '(?<digits>\\d+(?:[.,:]\\d+)*)',
  ].join('|'),
  'giu',
);

const KIND_LABELS = Object.freeze({
  date: 'date',
  percentage: 'percentage',
  currency: 'currency amount',
  digits: 'number',
});

// Dates, percentages, currency amounts and digit runs in the visible text of
// a page outside every data-claim element:
// [{ page, element, value, message, rule, kind }].
export function numberWarnings(html, page = '') {
  const document = parseDocument(html);
  for (const node of claimNodes(document)) node.remove();
  const out = [];
  for (const block of textBlocks(document.toString())) {
    for (const match of block.text.matchAll(NUMBER_PATTERN)) {
      const kind = Object.keys(match.groups).find((key) => match.groups[key] !== undefined) ?? 'digits';
      out.push({
        page,
        element: block.element,
        value: match[0],
        message: `${KIND_LABELS[kind]} outside a data-claim element; review it in the claim audit`,
        rule: WARNING_RULES.NUMBER,
        kind,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// The register

const ENTRY_FIELDS = Object.freeze(['id', 'page', 'text_hash', 'source_record', 'confirmed']);

// Parses claims/registry.yaml. Returns { entries, problems }; entries have
// every field as a trimmed string ('' when absent), problems are
// { element, value, message } for the register rule.
export function parseRegistry(text) {
  let data;
  try {
    data = parseYaml(String(text ?? ''));
  } catch (error) {
    return { entries: [], problems: [{ element: 'file', value: '', message: `does not parse: ${shorten(error.message)}` }] };
  }
  if (!data || !Array.isArray(data.claims)) {
    return { entries: [], problems: [{ element: 'file', value: '', message: 'has no "claims" list' }] };
  }
  const entries = [];
  const problems = [];
  const seen = new Set();
  data.claims.forEach((raw, index) => {
    const element = `claims[${index}]`;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      problems.push({ element, value: '', message: 'entry is not a mapping' });
      return;
    }
    const entry = {};
    for (const field of ENTRY_FIELDS) {
      const value = raw[field];
      if (value === undefined || value === null) entry[field] = '';
      else if (typeof value === 'string') entry[field] = value.trim();
      else {
        entry[field] = '';
        problems.push({ element, value: String(value), message: `${field} must be a quoted string` });
      }
    }
    if (entry.id === '') {
      problems.push({ element, value: '', message: 'entry has no id' });
      return;
    }
    const at = `claim ${entry.id}`;
    if (seen.has(entry.id)) {
      problems.push({ element: at, value: entry.id, message: 'id is listed more than once' });
      return;
    }
    seen.add(entry.id);
    if (entry.page === '') problems.push({ element: at, value: '', message: 'entry has no page' });
    if (entry.text_hash === '') problems.push({ element: at, value: '', message: 'entry has no text_hash' });
    else if (!HASH_PATTERN.test(entry.text_hash)) {
      problems.push({ element: at, value: entry.text_hash, message: `text_hash must be ${CLAIM_HASH_LENGTH} lower-case hex characters` });
    }
    if (entry.confirmed !== '' && !isIsoDate(entry.confirmed)) {
      problems.push({ element: at, value: entry.confirmed, message: 'confirmed must be an ISO date (yyyy-mm-dd) or empty' });
    }
    entries.push(entry);
  });
  return { entries, problems };
}

// A source_record path relative to the repository root, posix, normalised.
export function normalizeRepoPath(path) {
  const text = String(path ?? '').trim().replace(/\\/g, '/');
  if (text === '') return '';
  return posix.normalize(text).replace(/^\.\//, '');
}

// Why a source_record path is not allowed, or null (Requirement 3.8).
export function sourceLocationProblem(path) {
  const raw = String(path ?? '').trim();
  if (raw.startsWith('/') || raw.startsWith('\\') || isAbsolute(raw) || /^[A-Za-z]:/.test(raw)) {
    return 'Source_Record path must be relative to the repository root';
  }
  const normalized = normalizeRepoPath(raw);
  if (normalized === '..' || normalized.startsWith('../')) return 'Source_Record path leaves the repository';
  const first = normalized.split('/')[0].toLowerCase();
  if (FORBIDDEN_SOURCE_DIRS.includes(first)) {
    return `Source_Record path is under ${first}/, which reaches the build output (Requirement 3.8)`;
  }
  return null;
}

// Findings on the register entries themselves: page, Source_Record and
// confirmed date. existingSources: Set of normalised paths that are files.
export function registerFindings(entries, { pageIds = new Set(), existingSources = new Set() } = {}) {
  const out = [];
  for (const entry of entries) {
    const add = (rule, value, message) => out.push({ page: REGISTRY_FILE, element: `claim ${entry.id}`, value, message, rule });
    if (entry.page !== '' && !pageIds.has(entry.page)) {
      add(RULES.REGISTER, entry.page, 'page is not a PageRecord id in site.manifest.js');
    }
    if (entry.source_record === '') {
      add(RULES.MISSING_SOURCE, '', 'entry has no source_record; a claim without a Source_Record comes off the page (Requirement 3.7)');
    } else {
      const problem = sourceLocationProblem(entry.source_record);
      if (problem) add(RULES.SOURCE_LOCATION, entry.source_record, problem);
      else if (!existingSources.has(normalizeRepoPath(entry.source_record))) {
        add(RULES.MISSING_SOURCE, entry.source_record, 'Source_Record file does not exist (Requirements 3.1, 3.7)');
      }
    }
    if (entry.confirmed === '') {
      add(RULES.UNCONFIRMED, '', 'confirmed date is empty; Akmal confirms each claim before release (task 17.3)');
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Reconciliation (Property 19)

// pageClaims: [{ page (outPath), pageId, claims: extractClaims() }].
// Returns { violations, warnings }.
export function reconcileClaims(pageClaims, entries) {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const seen = new Map();
  const violations = [];
  for (const { page, pageId, claims } of pageClaims) {
    for (const claim of claims) {
      const add = (rule, value, message) => violations.push({ page, element: claim.element, value, message, rule });
      if (claim.id === '') {
        add(RULES.MISSING_ENTRY, shorten(claim.text), 'data-claim has no id');
        continue;
      }
      if (seen.has(claim.id)) {
        add(RULES.DUPLICATE_CLAIM, claim.id, `claim id is also marked on ${seen.get(claim.id)}; an id marks one element`);
        continue;
      }
      seen.set(claim.id, `${page} ${claim.element}`);
      const entry = byId.get(claim.id);
      if (!entry) {
        add(RULES.MISSING_ENTRY, claim.id, `claim is not in ${REGISTRY_FILE}; add an entry with text_hash "${claim.hash}" (Requirement 3.4)`);
        continue;
      }
      if (entry.page !== '' && entry.page !== pageId) {
        add(RULES.PAGE_MISMATCH, claim.id, `the register lists this claim on page "${entry.page}", found on page "${pageId}"`);
      }
      if (entry.text_hash !== '' && entry.text_hash !== claim.hash) {
        add(RULES.TEXT_HASH, claim.id, `claim text hash is ${claim.hash}, the register has ${entry.text_hash}; update the register in the same commit (Requirement 3.5)`);
      }
    }
  }
  const warnings = entries
    .filter((entry) => !seen.has(entry.id))
    .map((entry) => ({
      page: REGISTRY_FILE,
      element: `claim ${entry.id}`,
      value: entry.page,
      message: 'registered but not marked with data-claim in the build',
      rule: WARNING_RULES.UNPUBLISHED,
    }));
  return { violations, warnings };
}

// ---------------------------------------------------------------------------
// Source_Records never reach the build (Property 20)

function stringScalars(value) {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(stringScalars);
  if (value && typeof value === 'object') return Object.values(value).flatMap(stringScalars);
  return [];
}

// The texts of a Source_Record that must not appear in the build: the whole
// file and every string value of at least LEAK_MIN_LENGTH characters, each
// with whitespace collapsed.
export function leakNeedles(content) {
  const needles = new Set();
  const whole = collapse(content);
  if (whole !== '') needles.add(whole);
  let data;
  try {
    data = parseYaml(String(content ?? ''));
  } catch {
    data = undefined;
  }
  for (const text of stringScalars(data)) {
    const value = collapse(text);
    if ([...value].length >= LEAK_MIN_LENGTH) needles.add(value);
  }
  return [...needles];
}

// sources: [{ path, content }]; buildFiles: [{ path (relative to dist/),
// content ('' for binary files) }]. Returns violations.
export function sourceLeakFindings(sources, buildFiles) {
  const out = [];
  for (const file of buildFiles) {
    if (file.path.split('/')[0] === 'claims') {
      out.push({ page: file.path, element: 'file', value: file.path, message: 'a claims/ file is in the build output (Requirement 3.8)', rule: RULES.SOURCE_IN_BUILD });
    }
  }
  const texts = buildFiles.map((file) => ({ path: file.path, text: collapse(file.content) })).filter((file) => file.text !== '');
  for (const source of sources) {
    for (const needle of leakNeedles(source.content)) {
      for (const file of texts) {
        if (file.text.includes(needle)) {
          out.push({
            page: file.path,
            element: source.path,
            value: shorten(needle),
            message: 'Source_Record content appears in the build output (Requirement 3.8)',
            rule: RULES.SOURCE_IN_BUILD,
          });
        }
      }
    }
  }
  return out;
}

// Counts violations per rule, every rule listed, in RULES order.
export function countByRule(violations) {
  const counts = Object.fromEntries(Object.values(RULES).map((rule) => [rule, 0]));
  for (const v of violations) if (v.rule in counts) counts[v.rule] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Commit mode (pure parts)

// True for a source page or partial: an .html or .hbs file outside IGNORED_DIRS.
export function isSourcePagePath(path) {
  const text = String(path ?? '');
  if (!SOURCE_PAGE_EXTENSIONS.includes(posix.extname(text).toLowerCase())) return false;
  return !IGNORED_DIRS.includes(text.split('/')[0]);
}

function hashesById(claims) {
  const map = new Map();
  for (const claim of claims) {
    if (!map.has(claim.id)) map.set(claim.id, []);
    map.get(claim.id).push(claim.hash);
  }
  for (const list of map.values()) list.sort();
  return map;
}

// Claim changes between two versions of one file, from extractClaims():
// [{ id, change: 'added' | 'removed' | 'changed', before, after }].
export function diffClaims(before = [], after = []) {
  const a = hashesById(before);
  const b = hashesById(after);
  const changes = [];
  for (const [id, hashes] of b) {
    if (!a.has(id)) changes.push({ id, change: 'added', before: [], after: hashes });
    else if (a.get(id).join(',') !== hashes.join(',')) changes.push({ id, change: 'changed', before: a.get(id), after: hashes });
  }
  for (const [id, hashes] of a) if (!b.has(id)) changes.push({ id, change: 'removed', before: hashes, after: [] });
  return changes;
}

const CHANGE_WORDS = Object.freeze({ added: 'added', removed: 'removed', changed: 'text changed' });

// One commit. read(rev, path) returns the file text or null when absent;
// parent is null for a root commit. Returns { changes, registerChanged,
// violations }.
export function checkCommit({ sha, parent = null, changedPaths = [], read }) {
  const registerChanged = changedPaths.includes(REGISTRY_FILE);
  const changes = [];
  for (const path of changedPaths.filter(isSourcePagePath)) {
    const before = parent ? read(parent, path) : null;
    const after = read(sha, path);
    const diff = diffClaims(before === null ? [] : extractClaims(before), after === null ? [] : extractClaims(after));
    for (const change of diff) changes.push({ path, ...change });
  }
  const short = String(sha).slice(0, 7);
  const violations = registerChanged
    ? []
    : changes.map((change) => ({
        page: change.path,
        element: `commit ${short}`,
        value: change.id === '' ? '(no id)' : change.id,
        message: `claim "${change.id}" ${CHANGE_WORDS[change.change]} in ${change.path}, but ${REGISTRY_FILE} is unchanged in commit ${short} (Requirements 3.5, 3.6)`,
        rule: RULES.UNREGISTERED_CHANGE,
      }));
  return { changes, registerChanged, violations };
}

// Parses "<base>..<head>" into { base, head }, or null.
export function parseRange(range) {
  const text = String(range ?? '').trim();
  if (text.includes('...')) return null;
  const index = text.indexOf('..');
  if (index <= 0) return null;
  const base = text.slice(0, index);
  const head = text.slice(index + 2);
  if (head === '' || head.includes('..')) return null;
  if ([base, head].some((side) => side.startsWith('-') || /\s/.test(side))) return null;
  return { base, head };
}

// ---------------------------------------------------------------------------
// Commit mode (git I/O)

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}

function resolveCommit(rev, cwd) {
  try {
    return git(['rev-parse', '--verify', '--quiet', `${rev}^{commit}`], cwd).trim();
  } catch {
    throw new Error(`unknown revision ${JSON.stringify(rev)}`);
  }
}

// Checks every commit in range. Returns { base, head, commits, violations };
// commits: [{ sha, parent, changes, registerChanged, violations }]. Throws on
// a malformed range or an unknown revision.
export function checkRange(range, { cwd = REPO_ROOT } = {}) {
  const parsed = parseRange(range);
  if (!parsed) throw new Error(`range must be <base>..<head>, got ${JSON.stringify(String(range ?? ''))}`);
  const base = resolveCommit(parsed.base, cwd);
  const head = resolveCommit(parsed.head, cwd);
  const shas = git(['rev-list', '--reverse', `${base}..${head}`], cwd).split('\n').filter(Boolean);
  const read = (rev, path) => {
    try {
      return git(['show', `${rev}:${path}`], cwd);
    } catch {
      return null;
    }
  };
  const commits = shas.map((sha) => {
    const parent = git(['rev-list', '--parents', '-n', '1', sha], cwd).trim().split(' ')[1] ?? null;
    const diffArgs = parent
      ? ['diff-tree', '-r', '--name-only', '--no-commit-id', '-z', parent, sha]
      : ['diff-tree', '-r', '--name-only', '--no-commit-id', '-z', '--root', sha];
    const changedPaths = git(diffArgs, cwd).split('\0').filter(Boolean);
    return { sha, parent, ...checkCommit({ sha, parent, changedPaths, read }) };
  });
  return { base, head, commits, violations: commits.flatMap((commit) => commit.violations) };
}

// ---------------------------------------------------------------------------
// Build mode: runner entry point

function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

// Every file under claims/sources/, as posix paths relative to repoRoot.
function sourceDirFiles(repoRoot) {
  const dir = join(repoRoot, SOURCES_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(repoRoot, join(entry.parentPath ?? entry.path, entry.name)).split('\\').join('/'));
}

// Context, passed by the audit runner. Every field has a default so the audit
// also runs on its own:
//   distDir      path to the built site, default "dist"
//   pages        PageRecord[], default the pages in site.manifest.js
//   frozenPages  outPaths of frozen pages, default from pages
//   files        Set of posix paths in dist/, default listed from distDir
//   repoRoot     where claims/ lives, default the repository root
//   log          where the counts and review list go, default console.log
// siteOrigin is accepted and unused. Returns { violations, exempt, warnings };
// warnings never fail the run.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, log = console.log } = context;
  const repoRoot = context.repoRoot ?? REPO_ROOT;
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);
  const files = context.files ?? (existsSync(distDir) ? listFiles(distDir) : new Set());

  const violations = [];
  const warnings = [];
  const exempt = [];

  // The register.
  let entries = [];
  const registryPath = join(repoRoot, REGISTRY_FILE);
  if (!isFile(registryPath)) {
    violations.push({ page: REGISTRY_FILE, element: 'file', value: '', message: 'the claim register is missing (Requirement 3.4)', rule: RULES.REGISTER });
  } else {
    const parsed = parseRegistry(readFileSync(registryPath, 'utf8'));
    entries = parsed.entries;
    violations.push(...parsed.problems.map((problem) => ({ page: REGISTRY_FILE, ...problem, rule: RULES.REGISTER })));
  }
  const existingSources = new Set(
    entries
      .map((entry) => entry.source_record)
      .filter((path) => path !== '' && sourceLocationProblem(path) === null)
      .map(normalizeRepoPath)
      .filter((path) => isFile(join(repoRoot, path))),
  );
  violations.push(...registerFindings(entries, { pageIds: new Set(pages.map((page) => page.id)), existingSources }));

  // The pages.
  const pageClaims = [];
  for (const page of pages) {
    if (frozenPages.includes(page.outPath)) {
      exempt.push({ page: page.outPath, reason: 'frozen, content unchanged per Requirement 13.3' });
      continue;
    }
    if (!IN_SCOPE_GROUPS.includes(page.group)) {
      exempt.push({ page: page.outPath, reason: `${page.group} page; the claim audit covers Core_Pages and content pages` });
      continue;
    }
    const path = join(distDir, page.outPath);
    if (!isFile(path)) {
      violations.push({ page: page.outPath, element: 'file', value: '', message: `${path} does not exist`, rule: RULES.MISSING_PAGE });
      continue;
    }
    const html = readFileSync(path, 'utf8');
    pageClaims.push({ page: page.outPath, pageId: page.id, claims: extractClaims(html) });
    warnings.push(...numberWarnings(html, page.outPath));
  }
  const reconciled = reconcileClaims(pageClaims, entries);
  violations.push(...reconciled.violations);
  warnings.push(...reconciled.warnings);

  // Source_Records against the build output.
  const sourcePaths = [...new Set([...existingSources, ...sourceDirFiles(repoRoot)])].sort();
  const sources = sourcePaths.map((path) => ({ path, content: readFileSync(join(repoRoot, path), 'utf8') }));
  const buildFiles = [...files].sort().map((path) => ({
    path,
    content: TEXT_EXTENSIONS.includes(extname(path).toLowerCase()) && isFile(join(distDir, path)) ? readFileSync(join(distDir, path), 'utf8') : '',
  }));
  violations.push(...sourceLeakFindings(sources, buildFiles));

  const marked = pageClaims.flatMap((page) => page.claims.map((claim) => ({ page: page.page, ...claim })));
  const counts = countByRule(violations);
  log(`  claims per rule: ${Object.entries(counts).map(([rule, count]) => `${rule} ${count}`).join(', ')}`);
  log(`  register entries: ${entries.length}; claims marked in the build: ${marked.length}; Source_Records checked against the build: ${sources.length}`);
  for (const claim of marked) log(`  claim ${claim.id || '(no id)'} on ${claim.page} ${claim.element}: text_hash ${claim.hash}`);
  if (warnings.length > 0) {
    const numbers = warnings.filter((w) => w.rule === WARNING_RULES.NUMBER).length;
    log(`  review (flagged for the claim audit; does not fail the run): ${numbers} number(s) outside data-claim, ${warnings.length - numbers} unpublished entr(ies)`);
    const perPage = Map.groupBy(warnings.filter((w) => w.rule === WARNING_RULES.NUMBER), (w) => w.page);
    if (perPage.size > 0) log(`  numbers outside data-claim per page: ${[...perPage].map(([name, list]) => `${name} ${list.length}`).join(', ')}`);
    for (const w of warnings) log(`  REVIEW  ${w.page} ${w.element} ${JSON.stringify(w.value)}  ${w.message}`);
  }
  return { violations, exempt, warnings };
}
