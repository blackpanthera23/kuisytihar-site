// Unit tests for the audit runner, audits/run.js (task 6.1). The runner is
// exercised against a fake audits directory in a temporary folder so the test
// controls exactly which audits exist and what they return.

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { discoverAuditNames, main, parseArgs } from '../run.js';

// A passing audit returns no violations; a failing one returns a single
// violation; a crashing one throws; a bad one returns the wrong shape.
const AUDITS = {
  pass: 'export function run() { return { violations: [], exempt: [] }; }\n',
  fail: 'export function run() { return { violations: [{ page: "index.html", element: "<a>", value: "#", message: "dead link" }], exempt: [] }; }\n',
  boom: 'export function run() { throw new Error("kaboom"); }\n',
  bad: 'export function run() { return { nope: true }; }\n',
  norun: 'export const notRun = true;\n',
  // Reports the release-date flag it receives in context.flags, if any.
  flags:
    'export function run(c) { const d = c.flags && c.flags["release-date"]; return { violations: d ? [{ page: "changelog.html", element: "flag", value: d, message: "seen" }] : [], exempt: [] }; }\n',
  // A subdirectory module and a test file must be ignored by discovery.
};

function makeAuditsDir(names) {
  const dir = mkdtempSync(join(tmpdir(), 'kdh-run-'));
  // A package.json so Node loads the .js audit files as ES modules.
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ type: 'module' }));
  for (const name of names) writeFileSync(join(dir, `${name}.js`), AUDITS[name]);
  // Decoys that discovery must skip.
  writeFileSync(join(dir, 'pass.test.js'), 'export function run() { throw new Error("test file ran"); }\n');
  mkdirSync(join(dir, 'lib'), { recursive: true });
  writeFileSync(join(dir, 'lib', 'helper.js'), 'export function run() { throw new Error("lib ran"); }\n');
  return dir;
}

function silent() {
  const lines = [];
  return { log: (line) => lines.push(line), error: (line) => lines.push(line), lines };
}

describe('discoverAuditNames', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  test('lists top-level .js audits, sorted, and skips tests, config and subdirectories', () => {
    dir = makeAuditsDir(['pass', 'fail']);
    writeFileSync(join(dir, 'run.js'), '// not an audit\n');
    writeFileSync(join(dir, 'thing.config.js'), '// config\n');
    expect(discoverAuditNames(dir)).toEqual(['fail', 'pass']);
  });
});

describe('main exit codes', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  const run = (argv, extra) => {
    const io = silent();
    return main(argv, { auditsDir: dir, distDir: dir, pages: [], ...io, ...extra }).then((code) => ({
      code,
      output: io.lines.join('\n'),
    }));
  };

  test('exits 0 when every audit passes', async () => {
    dir = makeAuditsDir(['pass']);
    const { code, output } = await run([]);
    expect(code).toBe(0);
    expect(output).toMatch(/no violations/);
  });

  test('exits 1 and prints the violation when an audit reports one', async () => {
    dir = makeAuditsDir(['pass', 'fail']);
    const { code, output } = await run([]);
    expect(code).toBe(1);
    expect(output).toMatch(/FAIL {2}index\.html <a> "#" {2}dead link/);
    expect(output).toMatch(/1 violation\(s\) across 2 audit\(s\)/);
  });

  test('exits 2 when an audit crashes, even if another audit has violations', async () => {
    dir = makeAuditsDir(['fail', 'boom']);
    const { code, output } = await run([]);
    expect(code).toBe(2);
    expect(output).toMatch(/boom crashed: .*kaboom/);
  });

  test('exits 2 when an audit returns the wrong shape', async () => {
    dir = makeAuditsDir(['bad']);
    const { code } = await run([]);
    expect(code).toBe(2);
  });

  test('exits 2 when dist/ is missing, with a build hint', async () => {
    dir = makeAuditsDir(['pass']);
    const io = silent();
    const code = await main([], { auditsDir: dir, distDir: join(dir, 'no-such-dist'), pages: [], ...io });
    expect(code).toBe(2);
    expect(io.lines.join('\n')).toMatch(/does not exist\. Run npm run build/);
  });

  test('runs one audit by name and exits 2 on an unknown name', async () => {
    dir = makeAuditsDir(['pass', 'fail']);
    const only = await run(['pass']);
    expect(only.code).toBe(0);
    expect(only.output).toMatch(/across 1 audit\(s\)/);

    const unknown = await run(['missing']);
    expect(unknown.code).toBe(2);
    expect(unknown.output).toMatch(/unknown audit missing/);
    expect(unknown.output).toMatch(/available audits: fail, pass/);
  });

  test('always lists frozen pages as exempt so they are never skipped silently', async () => {
    dir = makeAuditsDir(['pass']);
    const frozen = [{ outPath: 'start-here.html', frozen: true }];
    const io = silent();
    const code = await main([], { auditsDir: dir, distDir: dir, pages: frozen, ...io });
    expect(code).toBe(0);
    expect(io.lines.join('\n')).toMatch(/Exempt: frozen pages[\s\S]*start-here\.html/);
  });
});

describe('value flags (task 12.4)', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  const run = (argv) => {
    const io = silent();
    return main(argv, { auditsDir: dir, distDir: dir, pages: [], ...io }).then((code) => ({ code, output: io.lines.join('\n') }));
  };

  test('parseArgs separates audit names from --release-date in both spellings and ignores other flags', () => {
    expect(parseArgs(['verification', '--release-date', '2026-12-01'])).toEqual({
      names: ['verification'],
      flags: { 'release-date': '2026-12-01' },
      errors: [],
    });
    expect(parseArgs(['--release-date=2026-12-01', '--verbose', 'meta']).flags).toEqual({ 'release-date': '2026-12-01' });
    expect(parseArgs(['--verbose', 'meta']).names).toEqual(['meta']);
    expect(parseArgs(['--release-date']).errors).toEqual(['--release-date needs a value']);
    expect(parseArgs(['--release-date', '--verbose']).errors).toEqual(['--release-date needs a value']);
  });

  test('main passes the flag value to the audit and does not treat it as an audit name', async () => {
    dir = makeAuditsDir(['flags']);
    const on = await run(['flags', '--release-date', '2026-12-01']);
    expect(on.code).toBe(1);
    expect(on.output).toMatch(/FAIL {2}changelog\.html flag "2026-12-01" {2}seen/);
    const off = await run(['flags']);
    expect(off.code).toBe(0);
  });

  test('main exits 2 when a value flag has no value', async () => {
    dir = makeAuditsDir(['flags']);
    const { code, output } = await run(['flags', '--release-date']);
    expect(code).toBe(2);
    expect(output).toMatch(/--release-date needs a value/);
  });
});
