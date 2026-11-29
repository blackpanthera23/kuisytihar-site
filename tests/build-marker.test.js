// Build marker and output checks (task 9.1).
import { execFileSync } from 'node:child_process';
import { describe, expect, test } from 'vitest';
import { MISSING_ASSET, findTemplateTokens, insertBuildCommit, resolveCommit } from '../build/build-marker.js';

const SHA = 'a'.repeat(40);
const git = () => execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' });

describe('resolveCommit', () => {
  test('uses GITHUB_SHA when set', () => {
    expect(resolveCommit({ GITHUB_SHA: SHA }, git)).toBe(SHA);
  });

  test('falls back to git rev-parse HEAD', () => {
    expect(resolveCommit({}, git)).toBe(git().trim());
    expect(resolveCommit({}, git)).toMatch(/^[0-9a-f]{40}$/);
  });

  test('fails on a GITHUB_SHA that is not a SHA', () => {
    expect(() => resolveCommit({ GITHUB_SHA: 'main' }, git)).toThrow('not a 40-character hex SHA');
  });
});

describe('insertBuildCommit', () => {
  const page = '<!doctype html>\n<html>\n<head>\n  <title>T</title>\n</head>\n<body></body>\n</html>\n';

  test('adds the marker as its own line before </head> and changes nothing else', () => {
    const out = insertBuildCommit(page, SHA);
    const lines = out.split('\n');
    expect(lines).toContain(`  <meta name="build-commit" content="${SHA}">`);
    expect(lines.filter((line) => !line.includes('build-commit')).join('\n')).toBe(page);
  });

  test('replaces an existing marker instead of adding a second', () => {
    const once = insertBuildCommit(page, SHA);
    const twice = insertBuildCommit(once, 'b'.repeat(40));
    expect(twice.match(/build-commit/g)).toHaveLength(1);
    expect(twice).toContain(`content="${'b'.repeat(40)}"`);
  });
});

describe('output checks', () => {
  test('findTemplateTokens reports each line holding {{ or }}', () => {
    expect(findTemplateTokens('<p>ok</p>\n  {{> header }}\n<p>{"a":{"b":1}}</p>')).toEqual([
      { line: 2, text: '{{> header }}' },
      { line: 3, text: '<p>{"a":{"b":1}}</p>' },
    ]);
    expect(findTemplateTokens('<p>{ single braces }</p>')).toEqual([]);
  });

  test('MISSING_ASSET matches Vite missing-asset warnings only', () => {
    expect(MISSING_ASSET.test('\n/img/x.webp referenced in /src/style.css didn\'t resolve at build time, it will remain unchanged to be resolved at runtime')).toBe(true);
    expect(MISSING_ASSET.test('\n/src/gone.css doesn\'t exist at build time, it will remain unchanged to be resolved at runtime')).toBe(true);
    expect(MISSING_ASSET.test('(!) Some chunks are larger than 500 kB after minification.')).toBe(false);
  });
});
