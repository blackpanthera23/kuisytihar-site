// Unit tests for audits/lib/resolve.js (task 6.1). The link audit (task 7.1)
// and its property tests build on resolveUrl and listFiles.

import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { SITE_ORIGIN } from '../../../site.manifest.js';
import { listFiles, resolveUrl } from '../resolve.js';

// A built site that mirrors the real one: extensionless /consulting, the
// book/ directory, a file whose name contains a space, and a nested page.
const FILES = new Set([
  'index.html',
  'consulting.html',
  'about.html',
  'book/index.html',
  'assets/main-abc.js',
  'a b.html',
  'guides/deep.html',
]);

const from = (fromOutPath, ref) => resolveUrl(ref, { fromOutPath, files: FILES });

describe('resolveUrl: GitHub Pages file mapping', () => {
  test('an extensionless path maps to the .html file', () => {
    expect(from('index.html', 'consulting')).toMatchObject({ kind: 'internal', target: 'consulting.html', exists: true });
  });

  test('a directory with a trailing slash maps to index.html', () => {
    expect(from('index.html', 'book/')).toMatchObject({ kind: 'internal', target: 'book/index.html', exists: true });
  });

  test('a directory without a trailing slash maps to index.html too', () => {
    expect(from('index.html', 'book')).toMatchObject({ kind: 'internal', target: 'book/index.html', exists: true });
  });

  test('a trailing slash on a file does not fall back to the .html file', () => {
    expect(from('index.html', 'consulting/')).toMatchObject({ kind: 'internal', target: null, exists: false });
  });

  test('the site root maps to index.html', () => {
    expect(from('index.html', '/')).toMatchObject({ kind: 'internal', target: 'index.html', rootAbsolute: true });
  });

  test('an existing file is used directly', () => {
    expect(from('index.html', 'assets/main-abc.js')).toMatchObject({ kind: 'internal', target: 'assets/main-abc.js' });
  });

  test('an unknown path resolves to no target', () => {
    expect(from('index.html', 'nope')).toMatchObject({ kind: 'internal', target: null, exists: false });
  });
});

describe('resolveUrl: relative and root-absolute references', () => {
  test('relative references resolve against the referring directory', () => {
    expect(from('book/index.html', '../consulting')).toMatchObject({ kind: 'internal', target: 'consulting.html' });
  });

  test('a root-absolute path resolves from the site root and is flagged', () => {
    expect(from('guides/deep.html', '/about.html')).toMatchObject({
      kind: 'internal',
      target: 'about.html',
      rootAbsolute: true,
    });
  });

  test('a path that climbs above the site root is rejected as an escape', () => {
    expect(from('index.html', '../secret')).toMatchObject({ kind: 'invalid', reason: 'escapes-dist' });
  });
});

describe('resolveUrl: query, fragment and encoding', () => {
  test('the query string and fragment are stripped before resolution', () => {
    expect(from('index.html', 'consulting?utm=x#top')).toMatchObject({
      kind: 'internal',
      target: 'consulting.html',
      fragment: 'top',
    });
  });

  test('a cross-page fragment resolves the page and keeps the fragment', () => {
    expect(from('consulting.html', 'index.html#servis')).toMatchObject({
      kind: 'internal',
      target: 'index.html',
      fragment: 'servis',
    });
  });

  test('percent-encoding is decoded before the file is matched', () => {
    expect(from('index.html', 'a%20b.html')).toMatchObject({ kind: 'internal', target: 'a b.html' });
  });

  test('a fragment-only reference is an in-page anchor on the current page', () => {
    expect(from('consulting.html', '#tempah')).toMatchObject({
      kind: 'fragment',
      target: 'consulting.html',
      fragment: 'tempah',
    });
  });
});

describe('resolveUrl: absolute URLs and non-http schemes', () => {
  test('a same-origin absolute URL resolves to the local file', () => {
    expect(resolveUrl(`${SITE_ORIGIN}/consulting`, { files: FILES })).toMatchObject({
      kind: 'internal',
      target: 'consulting.html',
      absolute: true,
      origin: SITE_ORIGIN,
    });
  });

  test('another origin is external, including http:// and www. of the same host', () => {
    expect(resolveUrl('https://example.com/x', { files: FILES })).toMatchObject({ kind: 'external' });
    expect(resolveUrl('http://kuisytihar.com/consulting', { files: FILES })).toMatchObject({ kind: 'external' });
    expect(resolveUrl('https://www.kuisytihar.com/consulting', { files: FILES })).toMatchObject({ kind: 'external' });
  });

  test('a protocol-relative URL is external', () => {
    expect(resolveUrl('//cdn.example.com/x.js', { files: FILES })).toMatchObject({ kind: 'external' });
  });

  test('mailto, tel and javascript are reported by scheme', () => {
    expect(resolveUrl('mailto:akmal@kuisytihar.com', { files: FILES })).toMatchObject({ kind: 'scheme', scheme: 'mailto' });
    expect(resolveUrl('tel:+60123', { files: FILES })).toMatchObject({ kind: 'scheme', scheme: 'tel' });
    expect(resolveUrl('javascript:void(0)', { files: FILES })).toMatchObject({ kind: 'scheme', scheme: 'javascript' });
  });

  test('an empty reference is reported as empty', () => {
    expect(resolveUrl('   ', { files: FILES })).toMatchObject({ kind: 'empty' });
  });
});

describe('listFiles', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  test('lists every file as a posix path relative to the directory', () => {
    dir = mkdtempSync(join(tmpdir(), 'kdh-listfiles-'));
    for (const rel of ['index.html', 'book/index.html', 'assets/main.js']) {
      const full = join(dir, rel);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, 'x');
    }
    expect(listFiles(dir)).toEqual(new Set(['index.html', 'book/index.html', 'assets/main.js']));
  });
});
