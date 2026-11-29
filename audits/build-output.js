// Build-output audit (task 9.5; Requirements 12.5, 13.4, 13.5, 13.7, 14.1,
// 15.7; design.md Property 25, "The build emits exactly the declared pages").
//
// Every rule is an exported pure function over data that is already read
// (file sets, strings, Buffers). Only run() reads files or calls git.
//
// Violation: { page, element, value, message, rule }
//   page is the file the finding is about: a built page, vite.config.js,
//   public/CNAME or CNAME (the copy in the dist folder). rule is one of RULES.
//
// Decisions (fixed for this task):
//   - Emitted HTML set: every .html file anywhere under the dist folder,
//     recursive, so book/index.html counts. It must equal the set of manifest
//     outPath values, which covers the rollupOptions.input pages plus
//     404.html. Extra files (html-extra) and missing files (html-missing) are
//     separate rules.
//   - Declared inputs: vite.config.js builds rollupOptions.input from the
//     manifest (every page whose file is not under public/; Vite copies
//     public/404.html as is) but exports neither the input list nor its
//     inputName() helper. So this audit parses no inputs from the config text
//     and checks the emitted set against the manifest itself.
//   - dist/privacy.html and dist/404.html must exist (required-file). They are
//     also in html-missing; the own rule names the two URLs that Meta app
//     review and GitHub Pages depend on.
//   - base: vite.config.js is read as text and needs a base property whose
//     value is the literal './' or "./" (config-base). Every emitted HTML file
//     must also use relative asset URLs: no src= or href= value that starts
//     with /assets/ (asset-url).
//   - CNAME: the working-tree public/CNAME must equal `git show
//     main:public/CNAME` byte for byte (cname-source), and the dist folder's
//     CNAME must equal the same bytes (cname-dist). When the git call fails
//     (no git, not a repository, or a shallow CI checkout without main), the
//     expected bytes are CNAME_FALLBACK; run() logs a WARN line and returns
//     the reason in `notes`, so the fallback never passes silently.
//   - CNAME_FALLBACK is "kuisytihar.com\n". design.md does not record the
//     file's content. The domain comes from README.md, section "Deploy":
//     "Live: https://kuisytihar.com/ (custom domain on the repo's Pages
//     site)". The trailing newline matches main:public/CNAME at 28f95e6.
//   - Frozen pages are part of the emitted set: they must still be emitted,
//     and they get the asset-url rule. Nothing is exempt from this audit.
//
// Choices the spec leaves open, stated here:
//   - Requirement 14.1 (build exit 0, no missing-asset warning) is enforced
//     during the build by build/build-marker.js. Here it means the output of
//     a finished build is complete: every declared page is emitted.
//   - Comments are removed from vite.config.js before the base check:
//     /* ... */ blocks, and // to the end of the line when the // starts the
//     line or follows whitespace, so "https://" inside a string survives.
//     Every base property found must be './'; finding none is a violation.
//   - asset-url matches any attribute name ending in src or href (data-src
//     and xlink:href included), quoted or unquoted, one finding per match.
//   - Any git failure, including main without public/CNAME, uses the
//     fallback; the note carries git's first error line. git looks for the
//     repository at repoRoot only (GIT_CEILING_DIRECTORIES), so a temporary
//     folder inside another repository never borrows that repository's main.
//   - A missing public/CNAME or dist CNAME is a violation of its rule.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

import { pages as manifestPages } from '../site.manifest.js';
import { listFiles } from './lib/resolve.js';

export const RULES = Object.freeze({
  HTML_EXTRA: 'html-extra', // Requirement 13.4, Property 25
  HTML_MISSING: 'html-missing', // Requirements 12.5, 13.4, 13.7, 14.1, Property 25
  REQUIRED_FILE: 'required-file', // Requirements 12.5, 13.7
  CONFIG_BASE: 'config-base', // Requirement 13.5
  ASSET_URL: 'asset-url', // Requirement 13.5
  CNAME_SOURCE: 'cname-source', // Requirements 13.5, 15.7
  CNAME_DIST: 'cname-dist', // Requirements 13.5, 15.7
});

export const REQUIRED_HTML = Object.freeze(['privacy.html', '404.html']);
export const BASE_VALUE = './';
export const CNAME_FALLBACK = 'kuisytihar.com\n';
export const CNAME_FALLBACK_SOURCE = 'README.md, section "Deploy"';
export const MAIN_CNAME = 'main:public/CNAME';

const REPO_ROOT = resolve(import.meta.dirname, '..');

// A base property: not part of a longer name (database:) or a member access
// (config.base:), then its value up to the next comma, brace or newline.
const BASE_PROPERTY = /(?<![\w$.])base\s*:\s*([^,}\n]*)/g;
const BASE_LITERAL = /^(['"])\.\/\1$/;
// A src or href attribute whose value starts with /assets/.
const ROOT_ASSET = /\b((?:[\w:-]*)(?:src|href))\s*=\s*["']?(\/assets\/[^"'\s>]*)/gi;

function finding(page, element, value, message) {
  return { page, element, value, message };
}

// ---------------------------------------------------------------------------
// Rules: html-extra, html-missing (Property 25)

// The .html paths in a file list, sorted.
export function htmlFiles(files) {
  return [...files].filter((file) => file.endsWith('.html')).sort();
}

// The built paths the manifest declares, sorted.
export function expectedHtml(pages) {
  return [...new Set(pages.map((page) => page.outPath))].sort();
}

// Compares the emitted .html set with the manifest outPaths.
// Returns { extra, missing }, each a list of findings.
export function emittedSetFindings(files, pages) {
  const emitted = new Set(htmlFiles(files));
  const expected = new Set(expectedHtml(pages));
  const extra = [...emitted]
    .filter((file) => !expected.has(file))
    .map((file) => finding(file, 'file', file, 'HTML file in the build output that no manifest page declares'));
  const missing = [...expected]
    .filter((file) => !emitted.has(file))
    .map((file) => finding(file, 'file', file, 'manifest page not emitted by the build'));
  return { extra, missing };
}

// ---------------------------------------------------------------------------
// Rule: required-file

export function requiredFileFindings(files, required = REQUIRED_HTML) {
  const present = new Set(files);
  return required
    .filter((file) => !present.has(file))
    .map((file) => finding(file, 'file', file, `dist/${file} must exist`));
}

// ---------------------------------------------------------------------------
// Rule: config-base

// Removes /* */ comments and // line comments (see the header for the limits).
export function stripComments(text) {
  return String(text)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1');
}

// The raw values of every base property in a config source, trimmed.
export function baseValues(configText) {
  return [...stripComments(configText).matchAll(BASE_PROPERTY)].map((match) => match[1].trim());
}

export function configBaseFindings(configText, file = 'vite.config.js') {
  if (configText === null || configText === undefined) {
    return [finding(file, 'file', '', `${file} not found`)];
  }
  const values = baseValues(configText);
  if (values.length === 0) {
    return [finding(file, 'base', '', `${file} has no base property; it must be base: '${BASE_VALUE}'`)];
  }
  return values
    .filter((value) => !BASE_LITERAL.test(value))
    .map((value) => finding(file, 'base', value, `base must be the literal '${BASE_VALUE}'`));
}

// ---------------------------------------------------------------------------
// Rule: asset-url

// Findings for every src or href value that starts with /assets/ in one page.
export function assetUrlFindings(html, page = '') {
  return [...String(html).matchAll(ROOT_ASSET)].map((match) =>
    finding(page, `${match[1].toLowerCase()}=`, match[2], 'root-absolute asset URL; base \'./\' needs relative asset URLs'),
  );
}

// ---------------------------------------------------------------------------
// Rules: cname-source, cname-dist

function asBuffer(value) {
  if (value === null || value === undefined) return null;
  return Buffer.isBuffer(value) ? value : Buffer.from(String(value));
}

// expected: the reference bytes. source: where they came from, for messages.
// worktree, dist: the bytes of public/CNAME and of the dist CNAME, or null
// when the file is missing. Returns { source, dist }, each a list of findings.
export function cnameFindings({ expected, source = MAIN_CNAME, worktree, dist }) {
  const want = asBuffer(expected);
  const shown = JSON.stringify(want.toString('utf8'));
  const check = (bytes, page, label) => {
    const have = asBuffer(bytes);
    if (have === null) return [finding(page, 'file', '', `${label} not found; expected ${shown} from ${source}`)];
    if (have.equals(want)) return [];
    return [finding(page, 'bytes', have.toString('utf8'), `${label} differs from ${source}; expected ${shown}`)];
  };
  return {
    source: check(worktree, 'public/CNAME', 'public/CNAME'),
    dist: check(dist, 'CNAME', 'dist/CNAME'),
  };
}

// Counts violations per rule, every rule listed, in RULES order.
export function countByRule(violations) {
  const counts = Object.fromEntries(Object.values(RULES).map((rule) => [rule, 0]));
  for (const v of violations) if (v.rule in counts) counts[v.rule] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Runner entry point

function readOrNull(path, encoding) {
  return existsSync(path) ? readFileSync(path, encoding) : null;
}

// The reference CNAME bytes: main's copy, or the fallback with a note.
function referenceCname(repoRoot) {
  try {
    const bytes = execFileSync('git', ['show', MAIN_CNAME], {
      cwd: repoRoot,
      env: { ...process.env, GIT_CEILING_DIRECTORIES: dirname(repoRoot) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { expected: bytes, source: MAIN_CNAME, note: null };
  } catch (error) {
    const reason = String(error.stderr || error.message).trim().split('\n')[0];
    const note = `CNAME fallback used: git show ${MAIN_CNAME} failed (${reason}); compared with ${JSON.stringify(CNAME_FALLBACK)} from ${CNAME_FALLBACK_SOURCE}`;
    return { expected: Buffer.from(CNAME_FALLBACK), source: `the fallback (${CNAME_FALLBACK_SOURCE})`, note };
  }
}

// Context, passed by the audit runner. Every field has a default so the audit
// also runs on its own:
//   distDir   path to the built site, default <repoRoot>/dist
//   pages     PageRecord[], default the pages in site.manifest.js
//   files     Set of dist-relative posix paths, default listFiles(distDir)
//   repoRoot  where vite.config.js, public/CNAME and the git repository are,
//             default the folder above audits/
//   log       where the per-rule counts and the CNAME note go, default
//             console.log
// siteOrigin and frozenPages are accepted and unused (frozen pages are not
// exempt). Returns { violations, exempt, notes }.
export function run(context = {}) {
  const repoRoot = resolve(context.repoRoot ?? REPO_ROOT);
  const { pages = manifestPages, log = console.log } = context;
  const distDir = resolve(context.distDir ?? join(repoRoot, 'dist'));
  const files = context.files ?? (existsSync(distDir) ? listFiles(distDir) : new Set());

  const violations = [];
  const add = (rule, items) => {
    for (const item of items) violations.push({ ...item, rule });
  };

  const emitted = emittedSetFindings(files, pages);
  add(RULES.HTML_EXTRA, emitted.extra);
  add(RULES.HTML_MISSING, emitted.missing);
  add(RULES.REQUIRED_FILE, requiredFileFindings(files));
  add(RULES.CONFIG_BASE, configBaseFindings(readOrNull(join(repoRoot, 'vite.config.js'), 'utf8')));
  for (const file of htmlFiles(files)) {
    const html = readOrNull(join(distDir, file), 'utf8');
    if (html !== null) add(RULES.ASSET_URL, assetUrlFindings(html, file));
  }

  const reference = referenceCname(repoRoot);
  const cname = cnameFindings({
    expected: reference.expected,
    source: reference.source,
    worktree: readOrNull(join(repoRoot, 'public', 'CNAME')),
    dist: readOrNull(join(distDir, 'CNAME')),
  });
  add(RULES.CNAME_SOURCE, cname.source);
  add(RULES.CNAME_DIST, cname.dist);

  const notes = reference.note ? [reference.note] : [];
  for (const note of notes) log(`  WARN  build-output: ${note}`);
  const counts = countByRule(violations);
  log(`  build-output per rule: ${Object.entries(counts).map(([rule, count]) => `${rule} ${count}`).join(', ')}`);
  return { violations, exempt: [], notes };
}
