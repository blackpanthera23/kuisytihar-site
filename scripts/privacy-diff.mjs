// Privacy statement diff (task 16.5; Requirement 12.3).
//
// Compares the statements of privacy.html on `main`, recorded in
// acceptance/privacy-baseline.md, with the built dist/privacy.html, so Akmal
// can review every removed or changed statement at task 16.6.
//
//   npm run privacy:diff
//   npm run privacy:diff -- --baseline <file> --page <built html>
//   npm run privacy:diff -- --print-baseline main   (prints the table of a
//                                                    ref's statements)
//
// A statement is one sentence of visible text inside <main>, taken from the
// p, li, dd and other block elements (textBlocks() in audits/copy.js). A
// block is split after ".", "!" or "?" when whitespace and a capital letter,
// a digit, a quote or "(" follow, so "Meta Platforms, Inc." does not end a
// sentence. A dt and the dd after it make one statement, "label: value".
// Headings are not statements; they name the section of the statements
// under them. The page's nav and its .section-head label (a section number
// and a repeated title) are not statements either.
//
// Each baseline statement gets one result:
//   unchanged     found on the new page after normalizeStrict(): whitespace
//                 collapsed, curly quotes made straight, every dash made "-"
//   punctuation   found only after normalizeLoose(), which drops case and
//                 punctuation, so an em dash replaced by a comma, colon or
//                 full stop is "changed, punctuation only"
//   changed       not found, but one new statement, or two in a row, shares
//                 at least SIMILARITY (0.6) of its words (Dice coefficient)
//   missing       none of the above
// The script prints all four lists and exits 1 if any statement is missing,
// 2 if a file cannot be read. Every export except main() is pure.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { textBlocks } from '../audits/copy.js';
import { parseDocument } from '../audits/lib/html.js';

export const SIMILARITY = 0.6;
export const DEFAULT_BASELINE = 'acceptance/privacy-baseline.md';
export const DEFAULT_PAGE = 'dist/privacy.html';
const ROOT = resolve(import.meta.dirname, '..');
const DASHES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/gu;
const SINGLE_QUOTES = /[\u2018\u2019\u201A\u201B\u2032]/gu;
const DOUBLE_QUOTES = /[\u201C\u201D\u201E\u201F\u2033]/gu;
const SENTENCE_BREAK = /(?<=[.!?])\s+(?=[\p{Lu}\p{N}"'(\u2018\u201C])/u;
const HEADING = /^<h[1-6]>$/;

export function normalizeStrict(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .replace(SINGLE_QUOTES, "'")
    .replace(DOUBLE_QUOTES, '"')
    .replace(DASHES, '-')
    .replace(/\s+/gu, ' ')
    .trim();
}

export function normalizeLoose(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ')
    .trim();
}

export function splitStatements(text) {
  return String(text ?? '')
    .split(SENTENCE_BREAK)
    .map((part) => part.trim())
    .filter((part) => part !== '');
}

// [{ section, text }] in document order, from a whole HTML page.
export function extractStatements(html) {
  const document = parseDocument(html);
  const main = document.querySelector('main');
  if (!main) return [];
  for (const element of main.querySelectorAll('nav, .section-head')) element.remove();
  const blocks = textBlocks(`<!doctype html><html><body>${main.outerHTML}</body></html>`);
  const out = [];
  let section = '';
  let label = null;
  for (const block of blocks) {
    if (HEADING.test(block.element)) {
      section = block.text;
      continue;
    }
    if (block.element === '<dt>') {
      label = block.text;
      continue;
    }
    if (block.element === '<dd>' && label !== null) {
      out.push({ section, text: `${label}: ${block.text}` });
      label = null;
      continue;
    }
    for (const text of splitStatements(block.text)) out.push({ section, text });
  }
  return out;
}

const escapeCell = (text) => String(text).replace(/\|/g, '\\|');
const unescapeCell = (text) => text.replace(/\\\|/g, '|');

export function statementId(index) {
  return `P${String(index + 1).padStart(2, '0')}`;
}

// The table rows of the baseline file: [{ id, section, text }].
export function parseBaseline(markdown) {
  const rows = [];
  for (const line of String(markdown ?? '').split('\n')) {
    const match = /^\|\s*(P\d+)\s*\|\s*((?:[^|\\]|\\.)*?)\s*\|\s*((?:[^|\\]|\\.)*?)\s*\|\s*$/.exec(line);
    if (match) rows.push({ id: match[1], section: unescapeCell(match[2]), text: unescapeCell(match[3]) });
  }
  return rows;
}

export function formatBaselineTable(statements) {
  const lines = ['| ID | Section | Statement |', '| --- | --- | --- |'];
  statements.forEach((statement, index) => {
    lines.push(`| ${statementId(index)} | ${escapeCell(statement.section)} | ${escapeCell(statement.text)} |`);
  });
  return lines.join('\n');
}

function words(text) {
  const loose = normalizeLoose(text);
  return loose === '' ? [] : loose.split(' ');
}

// Dice coefficient of two word multisets, 0 to 1.
export function similarity(a, b) {
  const left = words(a);
  const right = words(b);
  if (left.length + right.length === 0) return 1;
  const counts = new Map();
  for (const word of left) counts.set(word, (counts.get(word) ?? 0) + 1);
  let shared = 0;
  for (const word of right) {
    const count = counts.get(word) ?? 0;
    if (count > 0) {
      shared += 1;
      counts.set(word, count - 1);
    }
  }
  return (2 * shared) / (left.length + right.length);
}

// Consecutive runs of one to `size` new statements, joined with a space.
function windows(texts, size) {
  const out = [];
  for (let start = 0; start < texts.length; start += 1) {
    for (let length = 1; length <= size && start + length <= texts.length; length += 1) {
      out.push(texts.slice(start, start + length).join(' '));
    }
  }
  return out;
}

const containsAtBoundary = (haystack, needle) => needle !== '' && ` ${haystack} `.includes(` ${needle} `);

export function compareStatements(baseline, newStatements) {
  const texts = newStatements.map((statement) => (typeof statement === 'string' ? statement : statement.text));
  const strictTexts = texts.map(normalizeStrict);
  const strictJoined = strictTexts.join(' ');
  const looseTexts = texts.map(normalizeLoose);
  const spans = windows(texts, 3);
  const result = { unchanged: [], punctuation: [], changed: [], missing: [] };
  for (const entry of baseline) {
    const strict = normalizeStrict(entry.text);
    if (containsAtBoundary(strictJoined, strict)) {
      result.unchanged.push(entry);
      continue;
    }
    const loose = normalizeLoose(entry.text);
    const span = spans.find((candidate) => containsAtBoundary(normalizeLoose(candidate), loose));
    if (span !== undefined && containsAtBoundary(looseTexts.join(' '), loose)) {
      result.punctuation.push({ ...entry, newText: span });
      continue;
    }
    let best = { score: 0, text: '' };
    for (const candidate of windows(texts, 2)) {
      const score = similarity(entry.text, candidate);
      if (score > best.score) best = { score, text: candidate };
    }
    if (best.score >= SIMILARITY) {
      result.changed.push({ ...entry, newText: best.text, score: Number(best.score.toFixed(2)) });
    } else {
      result.missing.push(entry);
    }
  }
  return result;
}

export function formatReport(result) {
  const lines = [];
  const counts =
    `unchanged ${result.unchanged.length}, changed (punctuation only) ${result.punctuation.length}, ` +
    `changed (wording) ${result.changed.length}, missing ${result.missing.length}`;
  lines.push(`privacy-diff: ${counts}`);
  lines.push('', `Unchanged (${result.unchanged.length}):`);
  for (const entry of result.unchanged) lines.push(`  ${entry.id} ${entry.text}`);
  lines.push('', `Changed, punctuation only (${result.punctuation.length}):`);
  for (const entry of result.punctuation) lines.push(`  ${entry.id} old: ${entry.text}`, `      new: ${entry.newText}`);
  lines.push('', `Changed, wording (${result.changed.length}), review at task 16.6:`);
  for (const entry of result.changed) {
    lines.push(`  ${entry.id} old: ${entry.text}`, `      new: ${entry.newText} (similarity ${entry.score})`);
  }
  lines.push('', `Missing (${result.missing.length}):`);
  for (const entry of result.missing) lines.push(`  ${entry.id} [${entry.section}] ${entry.text}`);
  return lines.join('\n');
}

function argValue(args, name, fallback) {
  const index = args.indexOf(name);
  return index === -1 ? fallback : args[index + 1];
}

function baselineFromRef(ref) {
  const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  const sha = git('rev-parse', ref).trim();
  const date = git('log', '-1', '--format=%cs', sha).trim();
  const statements = extractStatements(git('show', `${sha}:privacy.html`));
  return { sha, date, table: formatBaselineTable(statements), count: statements.length };
}

export function main(args = process.argv.slice(2)) {
  const baselinePath = resolve(ROOT, argValue(args, '--baseline', DEFAULT_BASELINE));
  const printRef = argValue(args, '--print-baseline', null);
  if (printRef) {
    const { sha, date, table, count } = baselineFromRef(printRef);
    process.stdout.write(`commit ${sha} (${date}), ${count} statements\n\n${table}\n`);
    return 0;
  }
  const pagePath = resolve(ROOT, argValue(args, '--page', DEFAULT_PAGE));
  let baselineText;
  let pageText;
  try {
    baselineText = readFileSync(baselinePath, 'utf8');
    pageText = readFileSync(pagePath, 'utf8');
  } catch (error) {
    process.stderr.write(`privacy-diff: ${error.message} (run npm run build first)\n`);
    return 2;
  }
  const baseline = parseBaseline(baselineText);
  if (baseline.length === 0) {
    process.stderr.write(`privacy-diff: no statements in ${baselinePath}\n`);
    return 2;
  }
  const result = compareStatements(baseline, extractStatements(pageText));
  process.stdout.write(`${formatReport(result)}\n`);
  return result.missing.length > 0 ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.exitCode = main();
}
