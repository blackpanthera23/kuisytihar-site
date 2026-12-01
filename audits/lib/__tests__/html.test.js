// Unit tests for audits/lib/html.js (task 6.1). The copy and content audits
// (tasks 6.2, 6.4) and their property tests build on these helpers.

import { describe, expect, test } from 'vitest';
import { normalizeWhitespace, parseDocument, visibleText, visibleTextFromHtml } from '../html.js';

const doc = (body, head = '') =>
  `<!doctype html><html lang="ms"><head>${head}</head><body>${body}</body></html>`;

describe('normalizeWhitespace', () => {
  test('collapses runs of whitespace and trims', () => {
    expect(normalizeWhitespace('  a\n\t b   c ')).toBe('a b c');
  });

  test('treats non-breaking and other Unicode spaces as whitespace', () => {
    expect(normalizeWhitespace('a\u00a0b\u2003c')).toBe('a b c');
  });
});

describe('visibleText', () => {
  test('reads body text and normalizes whitespace', () => {
    expect(visibleTextFromHtml(doc('<h1>Tajuk</h1>\n  <p>Satu  dua\n tiga</p>'))).toBe('Tajuk Satu dua tiga');
  });

  test('excludes the head, so the title is not visible text', () => {
    expect(visibleTextFromHtml(doc('<p>badan</p>', '<title>Tajuk head</title>'))).toBe('badan');
  });

  test('excludes script, style and template content', () => {
    const html = doc(
      '<style>.x{color:red}</style>' +
        '<p>nampak</p>' +
        '<script>const banned = "unlock";</script>' +
        '<template><p>tersembunyi</p></template>',
    );
    expect(visibleTextFromHtml(html)).toBe('nampak');
  });

  test('includes noscript content (shown to visitors without JavaScript)', () => {
    expect(visibleTextFromHtml(doc('<noscript><a href="consulting.html">Tempah</a></noscript>'))).toBe('Tempah');
  });

  test('includes image alt text, padded so it does not fuse with neighbours', () => {
    expect(visibleTextFromHtml(doc('sebelum<img src="x.webp" alt="papan tanda">selepas'))).toBe(
      'sebelum papan tanda selepas',
    );
  });

  test('skips HTML comments', () => {
    expect(visibleTextFromHtml(doc('<p>a<!-- unlock seamless -->b</p>'))).toBe('ab');
  });

  test('does not split an inline run across elements', () => {
    expect(visibleTextFromHtml(doc('<p>Hel<strong>lo</strong></p>'))).toBe('Hello');
  });

  test('decodes HTML entities through the parser', () => {
    expect(visibleTextFromHtml(doc('<p>A&nbsp;&amp;&nbsp;B</p>'))).toBe('A & B');
  });

  test('accepts an element, not only a document', () => {
    const document = parseDocument(doc('<section><p>x</p></section><p>y</p>'));
    expect(visibleText(document.querySelector('section'))).toBe('x');
  });

  test('returns an empty string for empty input', () => {
    expect(visibleTextFromHtml('')).toBe('');
  });
});
