// Regenerates audits/config/legacy-sentence-hashes.txt for the copy audit
// (task 6.2, Requirement 2.1).
//
//   node scripts/legacy-hashes.mjs                write the file if it changed
//   node scripts/legacy-hashes.mjs --check        exit 1 if the file is stale or
//                                                 missing; never writes
//   node scripts/legacy-hashes.mjs --hash "<sentence>"
//                                                 print the hash of one sentence,
//                                                 for approved-legacy-sentences.txt
//
// The hashes come from the visible text of index.html, portfolio.html and
// consulting.html at LEGACY_REF, split and normalized by the same functions
// the audit uses (pageSentences and normalizeSentence in audits/copy.js). The
// file holds hashes only, never sentence text, so the old copy and the
// third-party names in it are not republished in the repository.
//
// Needs the LEGACY_REF commit in the local clone (a shallow clone may lack
// it). Exit codes: 0 up to date or written, 1 stale (--check), 2 bad
// arguments or git could not read the old pages.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  CONFIG_DIR,
  LEGACY_HASHES_FILE,
  MIN_SENTENCE_WORDS,
  normalizeSentence,
  sentenceHash,
  sentenceHashesFromHtml,
  wordCount,
} from '../audits/copy.js';

const ROOT = resolve(import.meta.dirname, '..');

// `main` when the site-revamp branch was cut (task 1). Pinned to the commit,
// not the branch name, so a rerun after the rebuilt pages reach `main` still
// hashes the old copy.
export const LEGACY_REF = 'b2ec0dd0aadb1749410285d0aee2e9a27b3244a2';
export const LEGACY_FILES = Object.freeze(['index.html', 'portfolio.html', 'consulting.html']);

const USAGE = 'usage: node scripts/legacy-hashes.mjs [--check] | --hash "<sentence>"';

// Renders the hash file: a header comment, then the hashes sorted and
// deduplicated, one per line, LF line ends and one final newline.
export function renderHashFile(hashes, { ref = LEGACY_REF, files = LEGACY_FILES } = {}) {
  const sorted = [...new Set(hashes)].sort();
  const header = [
    '# Legacy-sentence hashes for the copy audit (audits/copy.js, task 6.2, Requirement 2.1).',
    '#',
    `# Source: ${files.join(', ')} at commit ${ref.slice(0, 7)} (main before the rebuild).`,
    '# Each line is the SHA-256 of one normalized sentence of their visible text. The file holds',
    '# hashes only, never sentence text, so the old copy and its third-party names are not',
    '# republished here.',
    '#',
    '# Normalizer: normalizeSentence() in audits/copy.js (NFKC, lower case, every run of characters',
    '# other than letters, digits and combining marks becomes one space, trimmed). Sentences with',
    `# fewer than ${MIN_SENTENCE_WORDS} words after normalizing are skipped.`,
    '#',
    '# Do not edit by hand. Regenerate with: node scripts/legacy-hashes.mjs (check with --check).',
  ];
  return `${[...header, ...sorted].join('\n')}\n`;
}

// Reads one file at a git ref. Throws when git cannot read it.
function gitShow(ref, file) {
  return execFileSync('git', ['show', `${ref}:${file}`], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

// The hashes of every legacy sentence at ref. readFile is injectable so tests
// do not need the git history.
export function collectLegacyHashes({ ref = LEGACY_REF, files = LEGACY_FILES, readFile = gitShow } = {}) {
  const hashes = new Set();
  for (const file of files) {
    for (const hash of sentenceHashesFromHtml(readFile(ref, file))) hashes.add(hash);
  }
  return hashes;
}

function parseArgs(argv) {
  const options = { check: false, hash: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check') {
      options.check = true;
    } else if (arg === '--hash') {
      const value = argv[i + 1];
      if (value === undefined) throw new Error('--hash needs a sentence');
      options.hash = value;
      i += 1;
    } else {
      throw new Error(`unknown argument: ${arg}`);
    }
  }
  if (options.check && options.hash !== null) throw new Error('use --check or --hash, not both');
  return options;
}

// Returns the exit code instead of exiting, so tests can call it.
export function main(argv = process.argv.slice(2), {
  outPath = join(CONFIG_DIR, LEGACY_HASHES_FILE),
  readFile = gitShow,
  log = console.log,
  error = console.error,
} = {}) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (problem) {
    error(`legacy-hashes: ${problem.message}`);
    error(USAGE);
    return 2;
  }

  if (options.hash !== null) {
    const hash = sentenceHash(options.hash);
    if (hash === null) {
      const words = wordCount(normalizeSentence(options.hash));
      error(`legacy-hashes: the sentence has ${words} word(s); the audit skips sentences under ${MIN_SENTENCE_WORDS} words, so it needs no approval`);
      return 2;
    }
    log(hash);
    return 0;
  }

  let content;
  try {
    content = renderHashFile(collectLegacyHashes({ readFile }));
  } catch (problem) {
    error(`legacy-hashes: cannot read the old pages at ${LEGACY_REF.slice(0, 7)}: ${problem.message.trim()}`);
    error('legacy-hashes: the commit must be in the local clone (fetch the full history).');
    return 2;
  }

  const current = existsSync(outPath) ? readFileSync(outPath, 'utf8') : null;
  if (current === content) {
    log(`up to date  ${outPath}`);
    return 0;
  }
  if (options.check) {
    error(`stale       ${outPath} (${current === null ? 'missing' : 'differs'})`);
    error('legacy-hashes --check: run node scripts/legacy-hashes.mjs and commit the result.');
    return 1;
  }
  writeFileSync(outPath, content);
  log(`wrote       ${outPath}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main();
}
