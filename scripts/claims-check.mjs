// Commit mode of the Claim_Register_Check (task 12.1; Requirements 3.5 and
// 3.6; design.md "Claim gate and the GitHub setting the owner must change").
//
//   npm run claims:check -- --range <base>..<head>
//
// For each commit in the range, compares the data-claim ids and text hashes
// in the source pages and partials with the commit's first parent, and fails,
// naming the claim, when they changed and claims/registry.yaml did not. The
// rules live in audits/claims.js (checkRange and checkCommit).
//
// Exit codes:
//   0  no unregistered claim change
//   1  at least one claim changed in a commit that left the register unchanged
//   2  usage error, malformed range or unknown revision

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { checkRange } from '../audits/claims.js';

const USAGE = 'usage: npm run claims:check -- --range <base>..<head>';

// The value of --range <value> or --range=<value>, or null.
export function parseArgs(argv = []) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--range') return argv[i + 1] ?? null;
    if (arg.startsWith('--range=')) return arg.slice('--range='.length);
  }
  return null;
}

export function main(argv = process.argv.slice(2), { cwd, log = console.log, error = console.error } = {}) {
  const range = parseArgs(argv);
  if (!range) {
    error(USAGE);
    return 2;
  }
  let result;
  try {
    result = checkRange(range, cwd ? { cwd } : {});
  } catch (failure) {
    error(`claims:check: ${failure.message}`);
    error(USAGE);
    return 2;
  }
  const changes = result.commits.reduce((sum, commit) => sum + commit.changes.length, 0);
  for (const commit of result.commits) {
    for (const v of commit.violations) log(`  FAIL  ${v.page} ${v.element} ${JSON.stringify(v.value)}  ${v.message}`);
  }
  log(
    `claims:check: ${result.commits.length} commit(s) in ${range}; ${changes} claim change(s) in source pages and partials; ${result.violations.length} without a register update.`,
  );
  if (changes === 0) log('claims:check: no data-claim id or text changed in this range.');
  return result.violations.length > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = main();
}
