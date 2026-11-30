// Audit runner (task 6.1).
//
// Loads every top-level audit module in audits/ that exports run(context),
// runs it over the built site in dist/, prints one line per violation (page,
// element, value and a message) and a per-audit status, lists the pages each
// audit (and the runner) treats as exempt, and exits non-zero on any
// violation. It is the deterministic gate the CI build job runs between
// `npm run build` and the artifact upload (design.md, "Audit and CI").
//
//   npm run audit              run every audit
//   npm run audit -- <name>    run one audit by file name, e.g. sitemap
//   npm run audit -- verification --release-date 2026-12-01
//                              pass a value flag (VALUE_FLAGS) to the audits
//
// Value flags (VALUE_FLAGS) take the next argument or "=value" and reach every
// audit as context.flags, e.g. { 'release-date': '2026-12-01' }. A value flag
// without a value is an error (exit 2). Any other argument starting with "-"
// is ignored.
//
// Exit codes:
//   0  no violations
//   1  at least one violation
//   2  an audit crashed, an audit returned the wrong shape, dist/ is missing,
//      or an unknown audit name was asked for
//
// Discovery is limited to *.js files directly in audits/. The lib/, __tests__/
// and config/ subdirectories are never loaded, and neither is run.js itself or
// any *.test.js or *.config.js file.
//
// Each audit receives one context and returns { violations, exempt }:
//   context.distDir      absolute path to the built site
//   context.pages        the full PageRecord[] from site.manifest.js
//   context.siteOrigin   SITE_ORIGIN
//   context.frozenPages  the outPaths of pages with frozen: true
//   context.files        a Set of every file in dist/, as posix paths
//   context.flags        the value flags given on the command line
//   violation            { page, element, value, message }
//   exempt               pages the audit deliberately skipped (strings or
//                        { page, reason } objects)
//
// The runner does not strip frozen pages from context.pages: an audit such as
// sitemap must still check that frozen pages carry their noindex tag. Instead
// it passes frozenPages so an audit can exclude them from a copy or style
// check, and it always prints the frozen pages as exempt so a frozen page is
// never skipped silently, even if an audit forgets to report it.

import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { pages as manifestPages, SITE_ORIGIN } from '../site.manifest.js';
import { listFiles } from './lib/resolve.js';

const EXIT = { OK: 0, VIOLATIONS: 1, ERROR: 2 };

// Flags that take a value.
export const VALUE_FLAGS = Object.freeze(['release-date']);

// Splits argv into audit names, value flags and errors:
// { names: [], flags: { name: value }, errors: [] }.
export function parseArgs(argv = []) {
  const names = [];
  const flags = {};
  const errors = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = String(argv[i]);
    if (!arg.startsWith('-')) {
      names.push(arg);
      continue;
    }
    const match = /^--([^=]+)(?:=(.*))?$/.exec(arg);
    if (!match || !VALUE_FLAGS.includes(match[1])) continue;
    let value = match[2];
    if (value === undefined) {
      const next = argv[i + 1];
      if (next === undefined || String(next).startsWith('-')) {
        errors.push(`--${match[1]} needs a value`);
        continue;
      }
      value = String(next);
      i += 1;
    }
    if (value === '') {
      errors.push(`--${match[1]} needs a value`);
      continue;
    }
    flags[match[1]] = value;
  }
  return { names, flags, errors };
}

// Audit file names (without .js) directly in auditsDir, sorted, excluding the
// runner, tests and config modules.
export function discoverAuditNames(auditsDir) {
  return readdirSync(auditsDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
    .map((entry) => entry.name)
    .filter((name) => name !== 'run.js' && !name.endsWith('.test.js') && !name.endsWith('.config.js'))
    .map((name) => name.slice(0, -'.js'.length))
    .sort();
}

function formatValue(value) {
  if (value === '' || value === null || value === undefined) return '';
  return ` ${JSON.stringify(value)}`;
}

function formatViolation(v) {
  const page = v.page ?? '(unknown)';
  const element = v.element ? ` ${v.element}` : '';
  const message = v.message ? `  ${v.message}` : '';
  return `  FAIL  ${page}${element}${formatValue(v.value)}${message}`;
}

function formatExempt(entry) {
  if (typeof entry === 'string') return entry;
  if (entry && typeof entry === 'object') {
    return entry.reason ? `${entry.page ?? entry.outPath}  (${entry.reason})` : `${entry.page ?? entry.outPath}`;
  }
  return String(entry);
}

// Runs the audits and returns an exit code. Options let the tests point the
// runner at a temporary audits directory and dist, and capture its output.
export async function main(argv = process.argv.slice(2), options = {}) {
  const auditsDir = options.auditsDir ? resolve(options.auditsDir) : resolve(import.meta.dirname);
  const distDir = options.distDir ? resolve(options.distDir) : resolve(import.meta.dirname, '..', 'dist');
  const pages = options.pages ?? manifestPages;
  const siteOrigin = options.siteOrigin ?? SITE_ORIGIN;
  const log = options.log ?? console.log;
  const errorLog = options.error ?? console.error;

  const { names: requested, flags, errors: argErrors } = parseArgs(argv);
  if (argErrors.length > 0) {
    for (const message of argErrors) errorLog(`audit: ${message}.`);
    return EXIT.ERROR;
  }

  let available;
  try {
    available = discoverAuditNames(auditsDir);
  } catch (error) {
    errorLog(`audit: cannot read the audits directory ${auditsDir}: ${error.message}`);
    return EXIT.ERROR;
  }

  let selected = available;
  if (requested.length > 0) {
    const unknown = requested.filter((name) => !available.includes(name));
    if (unknown.length > 0) {
      errorLog(`audit: unknown audit ${unknown.join(', ')}.`);
      errorLog(`available audits: ${available.join(', ') || '(none)'}`);
      return EXIT.ERROR;
    }
    selected = requested;
  }

  if (selected.length === 0) {
    log('audit: no audits found.');
    return EXIT.OK;
  }

  if (!existsSync(distDir)) {
    errorLog(`audit: ${distDir} does not exist. Run npm run build first.`);
    return EXIT.ERROR;
  }

  const frozenPages = pages.filter((page) => page && page.frozen === true).map((page) => page.outPath);
  let files;
  try {
    files = listFiles(distDir);
  } catch {
    files = new Set();
  }
  const context = { distDir, pages, siteOrigin, frozenPages, files, flags };

  let totalViolations = 0;
  let crashed = false;
  const exemptByAudit = [];

  for (const name of selected) {
    log(`audit: ${name}`);
    let module;
    try {
      module = await import(pathToFileURL(join(auditsDir, `${name}.js`)).href);
    } catch (error) {
      errorLog(`  ERROR  ${name} failed to load: ${error.message}`);
      crashed = true;
      continue;
    }
    if (typeof module.run !== 'function') {
      if (requested.length > 0) {
        errorLog(`  ERROR  ${name} does not export run()`);
        crashed = true;
      }
      continue;
    }

    let result;
    try {
      result = await module.run(context);
    } catch (error) {
      errorLog(`  ERROR  ${name} crashed: ${error.stack ?? error.message}`);
      crashed = true;
      continue;
    }
    if (!result || !Array.isArray(result.violations)) {
      errorLog(`  ERROR  ${name} returned an invalid result; expected { violations, exempt }`);
      crashed = true;
      continue;
    }

    const violations = result.violations;
    const exempt = Array.isArray(result.exempt) ? result.exempt : [];
    for (const violation of violations) log(formatViolation(violation));
    totalViolations += violations.length;
    if (exempt.length > 0) exemptByAudit.push({ name, exempt });
    log(`  ${violations.length === 0 ? 'ok' : `${violations.length} violation(s)`}`);
  }

  if (frozenPages.length > 0) {
    log('');
    log('Exempt: frozen pages (content frozen per Requirement 13.3, not audited for copy, structure or style):');
    for (const outPath of frozenPages) log(`  - ${outPath}`);
  }
  for (const { name, exempt } of exemptByAudit) {
    log('');
    log(`Exempt: pages ${name} skipped:`);
    for (const entry of exempt) log(`  - ${formatExempt(entry)}`);
  }

  log('');
  if (crashed) {
    errorLog('audit: one or more audits could not complete; see the messages above.');
    return EXIT.ERROR;
  }
  if (totalViolations > 0) {
    log(`audit: ${totalViolations} violation(s) across ${selected.length} audit(s).`);
    return EXIT.VIOLATIONS;
  }
  log(`audit: no violations across ${selected.length} audit(s).`);
  return EXIT.OK;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then((code) => {
    process.exitCode = code;
  });
}
