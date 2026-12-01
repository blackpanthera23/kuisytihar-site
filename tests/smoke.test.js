import { describe, expect } from 'vitest';
import { test, fc } from '@fast-check/vitest';
import fastCheck from 'fast-check';
import { parseHTML } from 'linkedom';

describe('test tooling smoke test', () => {
  test('the setup file sets fast-check numRuns to 100', () => {
    expect(fastCheck.readConfigureGlobal().numRuns).toBe(100);
    // @fast-check/vitest must share the same fast-check instance.
    expect(fc.readConfigureGlobal().numRuns).toBe(100);
  });

  let runs = 0;
  test.prop([fc.integer()])('test.prop runs the configured number of cases', (n) => {
    runs += 1;
    expect(Number.isInteger(n)).toBe(true);
  });

  test('the previous property ran exactly 100 cases', () => {
    expect(runs).toBe(100);
  });

  test('linkedom parses a small HTML string', () => {
    const { document } = parseHTML(
      '<!doctype html><html lang="ms"><head><title>Ujian</title></head>' +
        '<body><a href="consulting.html">Konsultasi</a></body></html>',
    );
    expect(document.documentElement.getAttribute('lang')).toBe('ms');
    expect(document.title).toBe('Ujian');
    expect(document.querySelector('a').getAttribute('href')).toBe('consulting.html');
  });
});
