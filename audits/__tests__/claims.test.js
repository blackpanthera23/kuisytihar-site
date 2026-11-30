// Unit tests for the claim register check, audits/claims.js, and its commit
// mode CLI, scripts/claims-check.mjs (task 12.1; Requirements 3.1, 3.4 to
// 3.8, 14.8). The property tests are tasks 12.2 and 12.3.
//
// Every claim, page and Source_Record here is synthetic.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { parse as parseYaml } from 'yaml';

import {
  checkCommit,
  checkRange,
  claimTextHash,
  diffClaims,
  extractClaims,
  isSourcePagePath,
  numberWarnings,
  parseRange,
  parseRegistry,
  reconcileClaims,
  registerFindings,
  REGISTRY_FILE,
  RULES,
  run,
  sourceLeakFindings,
  sourceLocationProblem,
  WARNING_RULES,
} from '../claims.js';
import { normalizeSentence, sha256Hex } from '../copy.js';
import { pages as manifestPages } from '../../site.manifest.js';
import { main as claimsCheck, parseArgs } from '../../scripts/claims-check.mjs';

const REPO_ROOT = resolve(import.meta.dirname, '..', '..');

const temps = [];
function tempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'kdh-claims-'));
  temps.push(dir);
  return dir;
}
afterEach(() => {
  while (temps.length > 0) rmSync(temps.pop(), { recursive: true, force: true });
});

function writeTree(root, files) {
  for (const [path, content] of Object.entries(files)) {
    const full = join(root, path);
    if (content === null) {
      rmSync(full, { force: true });
      continue;
    }
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
}

function page(body) {
  return `<!doctype html><html><head><title>t 2025</title></head><body>${body}</body></html>`;
}

function entry(fields = {}) {
  return { id: 'c-one', page: 'facts', text_hash: claimTextHash('Alpha beta gamma'), source_record: 'claims/sources/one.yaml', confirmed: '2026-12-01', ...fields };
}

// ---------------------------------------------------------------------------
// Claims in HTML

describe('claimTextHash and extractClaims', () => {
  test('hashes the normalised text with the copy audit helpers, 12 hex characters', () => {
    expect(claimTextHash('Alpha  Beta, gamma!')).toBe(sha256Hex(normalizeSentence('alpha beta gamma')).slice(0, 12));
    expect(claimTextHash('x')).toMatch(/^[0-9a-f]{12}$/);
    expect(claimTextHash('Alpha beta')).not.toBe(claimTextHash('Alpha beta delta'));
  });

  test('finds every data-claim element with its id, element and hash', () => {
    const claims = extractClaims(page('<p>Intro <span data-claim=" c-one ">Alpha beta gamma</span></p><td data-claim="c-two">16 March 2025</td>'));
    expect(claims.map((c) => [c.id, c.element, c.hash])).toEqual([
      ['c-one', '<span>', claimTextHash('Alpha beta gamma')],
      ['c-two', '<td>', claimTextHash('16 March 2025')],
    ]);
    expect(extractClaims(page('<p>No claims here</p>'))).toEqual([]);
  });
});

describe('numberWarnings', () => {
  test('flags dates, percentages, currency and digits outside data-claim, by kind', () => {
    const html = page('<p>Fee RM 150, 20% off from 3 March 2025, ref 0123.</p><p data-claim="c">16 March 2025 and 99</p>');
    const found = numberWarnings(html, 'x.html').map((w) => [w.kind, w.value]);
    expect(found).toEqual([
      ['currency', 'RM 150'],
      ['percentage', '20%'],
      ['date', '3 March 2025'],
      ['digits', '0123'],
    ]);
    expect(numberWarnings(html, 'x.html').every((w) => w.rule === WARNING_RULES.NUMBER && w.page === 'x.html')).toBe(true);
  });

  test('ignores head text and a page whose numbers all sit in claims', () => {
    expect(numberWarnings(page('<p>Words only.</p><p data-claim="c">2025-09-25</p>'))).toEqual([]);
    expect(numberWarnings(page('<p>PLATFORM 5</p>')).map((w) => w.kind)).toEqual(['digits']);
  });
});

// ---------------------------------------------------------------------------
// The register

describe('parseRegistry', () => {
  test('reads entries as trimmed strings and treats a missing confirmed as empty', () => {
    const { entries, problems } = parseRegistry('claims:\n  - id: c-one\n    page: facts\n    text_hash: "0123456789ab"\n    source_record: claims/sources/one.yaml\n    confirmed:\n');
    expect(problems).toEqual([]);
    expect(entries).toEqual([{ id: 'c-one', page: 'facts', text_hash: '0123456789ab', source_record: 'claims/sources/one.yaml', confirmed: '' }]);
  });

  test('reports a malformed file, field or duplicate id', () => {
    expect(parseRegistry('claims: [').problems[0].message).toMatch(/does not parse/);
    expect(parseRegistry('other: 1').problems[0].message).toMatch(/no "claims" list/);
    const { entries, problems } = parseRegistry(
      'claims:\n  - id: a\n    page: facts\n    text_hash: 123456789012\n    confirmed: "1 Dec"\n  - id: a\n    page: facts\n  - page: facts\n',
    );
    expect(entries.map((e) => e.id)).toEqual(['a']);
    const messages = problems.map((p) => p.message);
    expect(messages).toContain('text_hash must be a quoted string');
    expect(messages).toContain('confirmed must be an ISO date (yyyy-mm-dd) or empty');
    expect(messages).toContain('id is listed more than once');
    expect(messages).toContain('entry has no id');
  });
});

describe('sourceLocationProblem and registerFindings', () => {
  test('rejects Source_Record paths under dist/ or public/, absolute or outside the repository', () => {
    for (const path of ['dist/a.yaml', 'public/a.yaml', './public/a.yaml', 'claims/../dist/a.yaml', 'Public/a.yaml']) {
      expect(sourceLocationProblem(path)).toMatch(/under (dist|public)\//);
    }
    expect(sourceLocationProblem('/tmp/a.yaml')).toMatch(/relative/);
    expect(sourceLocationProblem('../a.yaml')).toMatch(/leaves the repository/);
    expect(sourceLocationProblem('claims/sources/a.yaml')).toBeNull();
  });

  test('fails a missing Source_Record, a bad location, an empty confirmed date and an unknown page', () => {
    const options = { pageIds: new Set(['facts']), existingSources: new Set(['claims/sources/one.yaml']) };
    expect(registerFindings([entry()], options)).toEqual([]);
    const rules = (fields) => registerFindings([entry(fields)], options).map((v) => v.rule);
    expect(rules({ source_record: 'claims/sources/missing.yaml' })).toEqual([RULES.MISSING_SOURCE]);
    expect(rules({ source_record: '' })).toEqual([RULES.MISSING_SOURCE]);
    expect(rules({ source_record: 'public/one.yaml' })).toEqual([RULES.SOURCE_LOCATION]);
    expect(rules({ confirmed: '' })).toEqual([RULES.UNCONFIRMED]);
    expect(rules({ page: 'nowhere' })).toEqual([RULES.REGISTER]);
  });
});

// ---------------------------------------------------------------------------
// Reconciliation and Source_Record leaks

describe('reconcileClaims', () => {
  const claimsOn = (body, pageId = 'facts') => [{ page: `${pageId}.html`, pageId, claims: extractClaims(page(body)) }];

  test('passes a registered claim with a matching hash and page', () => {
    expect(reconcileClaims(claimsOn('<p data-claim="c-one">Alpha beta gamma</p>'), [entry()])).toEqual({ violations: [], warnings: [] });
  });

  test('fails a missing entry, an empty id, a changed text, a wrong page and a duplicate id', () => {
    const rules = (body, entries = [entry()], pageId) => reconcileClaims(claimsOn(body, pageId), entries).violations.map((v) => v.rule);
    expect(rules('<p data-claim="c-new">Alpha</p>')).toEqual([RULES.MISSING_ENTRY]);
    expect(rules('<p data-claim="">Alpha</p>')).toEqual([RULES.MISSING_ENTRY]);
    expect(rules('<p data-claim="c-one">Alpha beta delta</p>')).toEqual([RULES.TEXT_HASH]);
    expect(rules('<p data-claim="c-one">Alpha beta gamma</p>', [entry()], 'about')).toEqual([RULES.PAGE_MISMATCH]);
    expect(rules('<p data-claim="c-one">Alpha beta gamma</p><p data-claim="c-one">Alpha beta gamma</p>')).toEqual([RULES.DUPLICATE_CLAIM]);
  });

  test('warns, without failing, on a register entry not marked in the build', () => {
    const result = reconcileClaims(claimsOn('<p>None</p>'), [entry()]);
    expect(result.violations).toEqual([]);
    expect(result.warnings.map((w) => [w.rule, w.element])).toEqual([[WARNING_RULES.UNPUBLISHED, 'claim c-one']]);
  });
});

describe('sourceLeakFindings', () => {
  const source = { path: 'claims/sources/one.yaml', content: 'claim_ids: [c-one]\nnote: >-\n  A synthetic private note that is long enough to count as content.\n' };

  test('passes a build that holds no Source_Record content', () => {
    expect(sourceLeakFindings([source], [{ path: 'index.html', content: page('<p>c-one</p>') }])).toEqual([]);
  });

  test('fails when a long string, the whole file or a claims/ file reaches the build', () => {
    const note = page('<p>A synthetic private note that is long enough to count as content.</p>');
    expect(sourceLeakFindings([source], [{ path: 'index.html', content: note }]).map((v) => v.rule)).toEqual([RULES.SOURCE_IN_BUILD]);
    expect(sourceLeakFindings([source], [{ path: 'x.txt', content: source.content }]).length).toBeGreaterThan(0);
    expect(sourceLeakFindings([], [{ path: 'claims/sources/one.yaml', content: '' }]).map((v) => v.rule)).toEqual([RULES.SOURCE_IN_BUILD]);
  });
});

// ---------------------------------------------------------------------------
// run() on a temporary repository root and dist/

describe('run', () => {
  const pages = [
    { id: 'facts', outPath: 'facts.html', group: 'verification', frozen: false },
    { id: 'book', outPath: 'book/index.html', group: 'utility', frozen: false },
    { id: 'frozen', outPath: 'frozen.html', group: 'utility', frozen: true },
  ];
  const register = (confirmed) =>
    `claims:\n  - id: c-one\n    page: facts\n    text_hash: "${claimTextHash('Alpha beta gamma')}"\n    source_record: claims/sources/one.yaml\n    confirmed: "${confirmed}"\n`;

  function fixture({ confirmed = '2026-12-01', body = '<p data-claim="c-one">Alpha beta gamma</p><p>Open 9 days.</p>' } = {}) {
    const root = tempDir();
    writeTree(root, {
      [REGISTRY_FILE]: register(confirmed),
      'claims/sources/one.yaml': 'claim_ids: [c-one]\ndocument: synthetic test record\nnote: a synthetic note\n',
      'dist/facts.html': page(body),
    });
    return run({ distDir: join(root, 'dist'), repoRoot: root, pages, log: () => {} });
  }

  test('passes a registered, sourced and confirmed claim, warns on the stray number and reports exemptions', () => {
    const result = fixture();
    expect(result.violations).toEqual([]);
    expect(result.warnings.map((w) => [w.kind, w.value])).toEqual([['digits', '9']]);
    expect(result.exempt.map((e) => e.page)).toEqual(['book/index.html', 'frozen.html']);
  });

  test('fails an unconfirmed entry and an unregistered claim', () => {
    expect(fixture({ confirmed: '' }).violations.map((v) => v.rule)).toEqual([RULES.UNCONFIRMED]);
    const rules = fixture({ body: '<p data-claim="c-one">Alpha beta gamma</p><p data-claim="c-two">New</p>' }).violations.map((v) => v.rule);
    expect(rules).toEqual([RULES.MISSING_ENTRY]);
  });

  test('fails when the register is missing', () => {
    const root = tempDir();
    writeTree(root, { 'dist/facts.html': page('<p>x</p>') });
    const result = run({ distDir: join(root, 'dist'), repoRoot: root, pages, log: () => {} });
    expect(result.violations.map((v) => v.rule)).toEqual([RULES.REGISTER]);
  });
});

describe('the committed claims files', () => {
  test('the register parses, its pages and Source_Records exist, and only the confirmations are pending', () => {
    const { entries, problems } = parseRegistry(readFileSync(join(REPO_ROOT, REGISTRY_FILE), 'utf8'));
    expect(problems).toEqual([]);
    const existingSources = new Set(entries.map((e) => e.source_record).filter((p) => readFileSync(join(REPO_ROOT, p), 'utf8') !== ''));
    const pageIds = new Set(manifestPages.map((page) => page.id));
    const rules = registerFindings(entries, { pageIds, existingSources }).map((v) => v.rule);
    expect(new Set(rules)).toEqual(new Set([RULES.UNCONFIRMED]));
  });

  test('every facts.yaml value appears verbatim in README.md and CLAUDE.md', () => {
    const facts = parseYaml(readFileSync(join(REPO_ROOT, 'claims/facts.yaml'), 'utf8')).facts;
    const docs = ['README.md', 'CLAUDE.md'].map((file) => readFileSync(join(REPO_ROOT, file), 'utf8').replace(/\s+/g, ' '));
    expect(facts.length).toBe(5);
    for (const fact of facts) for (const doc of docs) expect(doc).toContain(fact.value);
  });
});

// ---------------------------------------------------------------------------
// Commit mode

describe('commit mode, pure parts', () => {
  test('isSourcePagePath keeps pages and partials and skips build and tooling folders', () => {
    expect(['index.html', 'book/index.html', 'partials/footer.html', 'public/404.html', 'x.hbs'].every(isSourcePagePath)).toBe(true);
    expect(['dist/index.html', '.backups/a.html', 'node_modules/a.html', 'main.js'].some(isSourcePagePath)).toBe(false);
  });

  test('diffClaims reports added, removed and changed ids', () => {
    const claims = (body) => extractClaims(page(body));
    const changes = diffClaims(claims('<p data-claim="a">One</p><p data-claim="b">Two</p>'), claims('<p data-claim="a">Uno</p><p data-claim="c">Three</p>'));
    expect(changes.map((c) => [c.id, c.change])).toEqual([['a', 'changed'], ['c', 'added'], ['b', 'removed']]);
  });

  test('checkCommit treats a root commit as starting from no claims', () => {
    const read = () => page('<p data-claim="a">One</p>');
    expect(checkCommit({ sha: 'abcdef1234', parent: null, changedPaths: ['index.html'], read }).violations.map((v) => v.value)).toEqual(['a']);
    expect(checkCommit({ sha: 'abcdef1234', parent: null, changedPaths: ['index.html', REGISTRY_FILE], read }).violations).toEqual([]);
  });

  test('parseRange and parseArgs accept <base>..<head> only', () => {
    expect(parseRange('main..HEAD')).toEqual({ base: 'main', head: 'HEAD' });
    expect(parseRange('v1.0..HEAD')).toEqual({ base: 'v1.0', head: 'HEAD' });
    for (const bad of ['main', 'main...HEAD', '..HEAD', 'main..', '-x..HEAD', 'main..--all']) expect(parseRange(bad)).toBeNull();
    expect(parseArgs(['--range', 'a..b'])).toBe('a..b');
    expect(parseArgs(['--range=a..b'])).toBe('a..b');
    expect(parseArgs([])).toBeNull();
  });
});

// These tests build real git repositories; under the parallel full suite they can pass the 5 s default.
describe('commit mode on a temporary git repository', { timeout: 30000 }, () => {
  const ENV = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.invalid',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.invalid',
  };
  const git = (dir, args) => execFileSync('git', args, { cwd: dir, env: ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const commit = (dir, files, message) => {
    writeTree(dir, files);
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-q', '-m', message]);
    return git(dir, ['rev-parse', 'HEAD']);
  };

  function history() {
    const dir = tempDir();
    git(dir, ['init', '-q']);
    const shas = {};
    shas.root = commit(dir, { 'facts.html': page('<p data-claim="c-one">Alpha beta gamma</p>'), [REGISTRY_FILE]: 'claims: []\n' }, 'root');
    shas.textOnly = commit(dir, { 'facts.html': page('<p data-claim="c-one">Alpha beta delta</p>') }, 'claim text, no register');
    shas.withRegister = commit(dir, { 'facts.html': page('<p data-claim="c-one">Alpha beta omega</p>'), [REGISTRY_FILE]: 'claims: [] # v2\n' }, 'claim text and register');
    shas.newPartial = commit(dir, { 'partials/footer.html': '<footer data-claim="c-two">Footer claim</footer>' }, 'new partial, no register');
    shas.removedPage = commit(dir, { 'facts.html': null, [REGISTRY_FILE]: 'claims: [] # v3\n' }, 'page removed with register');
    shas.plainText = commit(dir, { 'partials/footer.html': '<footer data-claim="c-two">Footer claim</footer><p>More words</p>' }, 'non-claim text');
    return { dir, shas };
  }

  test('fails each commit that changes a claim without the register, naming the claim', () => {
    const { dir, shas } = history();
    const result = checkRange(`${shas.root}..${shas.plainText}`, { cwd: dir });
    expect(result.commits).toHaveLength(5);
    expect(result.violations.map((v) => [v.value, v.element])).toEqual([
      ['c-one', `commit ${shas.textOnly.slice(0, 7)}`],
      ['c-two', `commit ${shas.newPartial.slice(0, 7)}`],
    ]);
    expect(result.violations[0].message).toMatch(/claim "c-one" text changed in facts\.html, but claims\/registry\.yaml is unchanged/);
    expect(result.violations[1].message).toMatch(/claim "c-two" added in partials\/footer\.html/);
  });

  test('passes a claim change made together with a register change, and the CLI exit codes match', () => {
    const { dir, shas } = history();
    expect(checkRange(`${shas.textOnly}..${shas.withRegister}`, { cwd: dir }).violations).toEqual([]);
    const quiet = { cwd: dir, log: () => {}, error: () => {} };
    expect(claimsCheck(['--range', `${shas.textOnly}..${shas.withRegister}`], quiet)).toBe(0);
    expect(claimsCheck(['--range', `${shas.root}..${shas.textOnly}`], quiet)).toBe(1);
    expect(claimsCheck([], quiet)).toBe(2);
    expect(claimsCheck(['--range', 'nope..HEAD'], quiet)).toBe(2);
  });
});
