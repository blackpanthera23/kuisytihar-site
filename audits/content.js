// Content audit (task 6.4; Requirements 1.7, 1.8, 2.9, 2.10, 4.3 and 4.6;
// design.md "Page templates" and Properties 16, 17 and 18; DESIGN.md
// "Component inventory" for the data-* markers).
//
// The exported check functions are pure: they take text, values or a parsed
// document and return verdicts or violations, with no file I/O. Only run()
// reads files. Tasks 6.5 to 6.7 call the same functions from property tests.
//
// What it checks:
//
//   Sentence length (Requirement 2.9, Property 16)
//     BM Core_Pages only (manifest lang "ms" and a Core_Page group): the
//     average sentence length of the body copy is 20 words or fewer.
//   Section headings (Requirement 1.7)
//     every section has a non-empty h1 to h6 of its own.
//   Layout variety (Requirement 1.8, Property 18)
//     a page with four or more sections uses at least two distinct
//     data-layout values on them.
//   Service blocks (Requirement 2.10, Property 17)
//     every [data-service] element holds the five parts data-part="for",
//     "do", "provide", "receive" and "next", each present and non-empty. The
//     home page has exactly five service blocks: the three of Requirement
//     4.3, plus TikTok Ads and Shopee Ads (Akmal, 2026-12-25;
//     acceptance/owner-decisions.md).
//   Home section order (Requirement 4.3)
//     the home page's sections carry data-section values in exactly this
//     order: positioning, services, work, process, fit, booking.
//   Cross-page repetition (Requirement 4.6)
//     no section's text repeats on another page.
//
// Scope. Sentence length: BM Core_Pages. Home order and the service count:
// the home page (manifest id "home"). Every other check: the Core_Pages and
// the content pages (groups "core", "verification" and "content"). Frozen
// pages and utility pages are reported as exempt with a reason.
//
// Definitions the spec leaves open, stated here:
//
//   Main content. The first <main> element. Without a <main>, the <body>
//   minus its page-level <header> and <footer> (those not inside an article,
//   aside or section, the HTML rule for the banner and contentinfo
//   landmarks). Every <nav> inside the main content is dropped too, so site
//   and in-page navigation never count as copy. The site header and footer
//   sit outside <main>, so they are excluded.
//
//   Section. An element inside the main content that is a <section> or
//   carries a data-section attribute, and has no such ancestor inside the
//   main content. Only these outermost sections count; a <section> nested in
//   another (a service block, say) is part of its parent.
//
//   Heading of a section. An h1 to h6 inside the section with non-empty
//   visible text (alt text counts) and no section, article, aside, nav or
//   [data-section] element between it and the section. A heading that only
//   sits inside a nested article does not give the outer section a heading.
//
//   Words. After NFKC normalization, the text is split on whitespace; a word
//   is a token holding at least one letter or digit. "kanak-kanak",
//   "follow-up" and "RM1,500" count as one word each; a lone dash, arrow or
//   emoji is not a word. The rule needs no dictionary, so it works the same
//   for BM and English.
//
//   Sentences and body copy. The main content is cut into text blocks with
//   textBlocks() from copy.js, so a heading never fuses with the paragraph
//   under it. Headings (h1 to h6), <button> labels, image alt text and <pre>
//   blocks are not body copy and are left out. Every other block is split
//   with splitSentences() from copy.js, the same splitter the legacy-sentence
//   check uses. A piece counts as a sentence when it ends with ".", "!", "?"
//   or "…" (optionally followed by a closing quote or bracket). A piece with
//   no terminal punctuation is a label (a table cell, a caption, a link
//   standing alone) and is skipped, unless it has MIN_UNTERMINATED_WORDS (8)
//   or more words, so a long run-on without a full stop still counts. Without
//   this rule the two- and three-word labels on the old pages halved the
//   average and the check could never fail. A piece with no words is
//   dropped. The average is total words divided by the number of sentences,
//   over the whole page. A BM Core_Page with no sentences at all is a
//   violation, never a silent pass.
//
//   Layout variety. Sections without a data-layout attribute add no layout
//   value; they are not violations themselves. A page with four or more
//   sections and fewer than two distinct non-empty data-layout values fails,
//   and the message says when no section carries the marker at all.
//
//   Service parts. A part belongs to the nearest [data-service] ancestor, so
//   a nested service block does not lend its parts to the outer one. A part
//   is missing when no element carries that data-part value (trimmed, exact
//   case), and empty when every element carrying it has no visible text.
//
//   Home order. The data-section values of the home page's sections, in
//   document order, must equal the six values above exactly: no missing,
//   extra, unmarked, repeated or reordered section.
//
//   Repetition. A section's text is its visible text without headings,
//   normalized with normalizeSentence() from copy.js (NFKC, lower case, every
//   run of punctuation and spaces turned into one space). A section repeats
//   on another page when its normalized text has at least MIN_REPEAT_WORDS
//   (8) words and equals, or appears whole-word inside, the normalized text
//   of a section on that page. Headings are left out so a block copied under
//   a new heading is still caught. A page with no sections is compared as
//   one block, its whole main content. Text outside the sections of a page
//   that has sections is not compared. Each repeating section is reported on
//   its own page, so an identical pair gives one violation on each page.
//
// Violation shape: { page, element, value, message }
//   page     built path such as "index.html"
//   element  the element, e.g. '<section id="servis"> #4' (the 4th section)
//   value    a short excerpt or the measured value
//   message  one sentence for the report

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { isCorePage, pages as manifestPages } from '../site.manifest.js';
import { normalizeSentence, splitSentences, textBlocks } from './copy.js';
import { normalizeWhitespace, parseDocument, visibleText } from './lib/html.js';

export const MAX_AVERAGE_SENTENCE_WORDS = 20;
export const MIN_UNTERMINATED_WORDS = 8;
export const SERVICE_PARTS = Object.freeze(['for', 'do', 'provide', 'receive', 'next']);
export const MIN_SECTIONS_FOR_VARIETY = 4;
export const MIN_DISTINCT_LAYOUTS = 2;
export const HOME_PAGE_ID = 'home';
export const HOME_SECTION_ORDER = Object.freeze(['positioning', 'services', 'work', 'process', 'fit', 'booking']);
export const HOME_SERVICE_COUNT = 5;
export const MIN_REPEAT_WORDS = 8;

// Manifest groups the content audit covers: the Core_Pages and content pages.
export const IN_SCOPE_GROUPS = Object.freeze(['core', 'verification', 'content']);

const SECTION_SELECTOR = 'section, [data-section]';
const SECTIONING_SELECTOR = 'section, article, aside, nav, [data-section]';
const HEADING_SELECTOR = 'h1, h2, h3, h4, h5, h6';
const HEADING_BLOCKS = new Set(['<h1>', '<h2>', '<h3>', '<h4>', '<h5>', '<h6>']);
// Text blocks that are not body copy for the sentence-length average.
const NON_BODY_BLOCKS = new Set([...HEADING_BLOCKS, '<button>', '<img>', '<pre>']);

const WORD_CHAR = /[\p{L}\p{N}]/u;
// The same terminal punctuation and closing marks as copy.js splitSentences().
const TERMINATED = /[.!?\u2026]["'\u2019\u201D\u00BB)\]]*$/u;

// ---------------------------------------------------------------------------
// Small helpers

function shorten(text, max = 80) {
  const value = String(text ?? '');
  return value.length > max ? `${value.slice(0, max - 3)}...` : value;
}

function isDocument(node) {
  return Boolean(node) && typeof node === 'object' && 'documentElement' in node;
}

// The main content of a document (see contentRoot), or the node itself when
// it is already an element.
function rootOf(input) {
  return isDocument(input) ? contentRoot(input) : input ?? null;
}

// True when an element between el (exclusive) and root (exclusive) matches.
function hasAncestorWithin(el, root, selector) {
  for (let node = el.parentElement; node && node !== root; node = node.parentElement) {
    if (node.matches(selector)) return true;
  }
  return false;
}

function wrapBody(html) {
  return `<!doctype html><html><head></head><body>${html}</body></html>`;
}

// The text blocks of one element, from copy.js textBlocks().
function elementBlocks(element) {
  return element ? textBlocks(wrapBody(element.outerHTML)) : [];
}

function attributeValue(el, name) {
  if (!el || !el.hasAttribute(name)) return null;
  const value = String(el.getAttribute(name) ?? '').trim();
  return value === '' ? null : value;
}

const DESCRIBED_ATTRIBUTES = ['id', 'data-section', 'data-layout', 'data-service', 'data-part'];

// '<section id="servis" data-section="services">', for reports.
export function describeElement(el) {
  if (!el) return '';
  const attrs = DESCRIBED_ATTRIBUTES.filter((name) => el.hasAttribute(name)).map(
    (name) => `${name}="${el.getAttribute(name)}"`,
  );
  return `<${[el.localName, ...attrs].join(' ')}>`;
}

function describeSection(section, index) {
  return `${describeElement(section)} #${index + 1}`;
}

// ---------------------------------------------------------------------------
// Words and sentences (Property 16)

// The number of words in text: whitespace-separated tokens, after NFKC, that
// hold at least one letter or digit.
export function countWords(text) {
  const normalized = normalizeWhitespace(String(text ?? '').normalize('NFKC'));
  if (normalized === '') return 0;
  return normalized.split(' ').filter((token) => WORD_CHAR.test(token)).length;
}

// True when a piece of text is a sentence for the average: it ends with
// terminal punctuation, or it has MIN_UNTERMINATED_WORDS or more words.
export function isSentence(piece, words = countWords(piece)) {
  if (words === 0) return false;
  return TERMINATED.test(String(piece).trim()) || words >= MIN_UNTERMINATED_WORDS;
}

// Sentence statistics for text: a string, or an array of block strings that
// are split separately. Returns { sentences, words, longest, average, labels };
// average is null when there are no sentences, and labels counts the short
// unterminated pieces that were skipped.
export function averageSentenceLength(text) {
  const blocks = Array.isArray(text) ? text : [text];
  let sentences = 0;
  let words = 0;
  let longest = 0;
  let labels = 0;
  for (const block of blocks) {
    for (const sentence of splitSentences(block)) {
      const count = countWords(sentence);
      if (count === 0) continue;
      if (!isSentence(sentence, count)) {
        labels += 1;
        continue;
      }
      sentences += 1;
      words += count;
      longest = Math.max(longest, count);
    }
  }
  return { sentences, words, longest, labels, average: sentences === 0 ? null : words / sentences };
}

// True when the statistics are within the budget: at least one sentence and
// an average of max words or fewer.
export function withinSentenceBudget(stats, max = MAX_AVERAGE_SENTENCE_WORDS) {
  return stats.average !== null && stats.average <= max;
}

// ---------------------------------------------------------------------------
// Main content and sections

// A copy of the document's main content with navigation and the page-level
// header and footer removed (see the module comment). Returns null for an
// empty document. The document itself is not changed.
export function contentRoot(document) {
  if (!document) return null;
  const main = document.querySelector('main');
  let source = main;
  if (!source) {
    try {
      source = document.body;
    } catch {
      source = null;
    }
    source = source ?? document.querySelector('body') ?? document.documentElement;
  }
  if (!source) return null;

  const root = source.cloneNode(true);
  for (const nav of [...root.querySelectorAll('nav')]) nav.remove();
  if (!main) {
    for (const landmark of [...root.querySelectorAll('header, footer')]) {
      const scoped = landmark.parentElement && landmark.parentElement.closest('article, aside, section');
      if (!scoped) landmark.remove();
    }
  }
  return root;
}

// The outermost sections of the main content, in document order. Accepts a
// document or an already-extracted content root.
export function findSections(input) {
  const root = rootOf(input);
  if (!root) return [];
  return [...root.querySelectorAll(SECTION_SELECTOR)].filter(
    (el) => !hasAncestorWithin(el, root, SECTION_SELECTOR),
  );
}

// The body-copy text blocks of the main content, as strings (headings,
// buttons, alt text and pre blocks left out).
export function bodyCopyBlocks(input) {
  return elementBlocks(rootOf(input))
    .filter((block) => !NON_BODY_BLOCKS.has(block.element))
    .map((block) => block.text);
}

// ---------------------------------------------------------------------------
// Section headings (Requirement 1.7)

// The first heading that belongs to the section itself, or null.
export function sectionHeading(section) {
  if (!section) return null;
  for (const heading of section.querySelectorAll(HEADING_SELECTOR)) {
    if (hasAncestorWithin(heading, section, SECTIONING_SELECTOR)) continue;
    if (visibleText(heading) !== '') return heading;
  }
  return null;
}

// Violations ({ element, value, message }) for every section without a
// heading of its own.
export function checkSectionHeadings(input) {
  const sections = findSections(input);
  const violations = [];
  sections.forEach((section, index) => {
    if (sectionHeading(section) !== null) return;
    violations.push({
      element: describeSection(section, index),
      value: shorten(elementBlocks(section).map((block) => block.text).join(' ')),
      message: 'section has no heading (h1 to h6) of its own; each section needs a heading that states a specific point (Requirement 1.7)',
    });
  });
  return violations;
}

// ---------------------------------------------------------------------------
// Layout variety (Requirement 1.8, Property 18)

// Verdict for the data-layout values of a page's sections, one entry per
// section (null or "" for a section without the marker). Returns
// { applies, sections, distinct, ok }.
export function layoutVariety(layouts) {
  const values = layouts.map((value) => (typeof value === 'string' ? value.trim() : ''));
  const distinct = [...new Set(values.filter((value) => value !== ''))];
  const applies = values.length >= MIN_SECTIONS_FOR_VARIETY;
  return {
    applies,
    sections: values.length,
    distinct,
    ok: !applies || distinct.length >= MIN_DISTINCT_LAYOUTS,
  };
}

// Violations for a document (or content root) whose sections lack variety.
export function checkLayoutVariety(input) {
  const sections = findSections(input);
  const verdict = layoutVariety(sections.map((section) => attributeValue(section, 'data-layout')));
  if (verdict.ok) return [];
  const message =
    verdict.distinct.length === 0
      ? `page has ${verdict.sections} sections and no data-layout markers; a page with ${MIN_SECTIONS_FOR_VARIETY} or more sections needs at least ${MIN_DISTINCT_LAYOUTS} distinct data-layout values (Requirement 1.8)`
      : `page has ${verdict.sections} sections but only one data-layout value; use at least ${MIN_DISTINCT_LAYOUTS} distinct values (Requirement 1.8)`;
  return [{ element: '<main>', value: verdict.distinct.join(', '), message }];
}

// ---------------------------------------------------------------------------
// Service blocks (Requirement 2.10, Property 17)

// Checks one [data-service] element. Returns { complete, missing, empty },
// listing part names in SERVICE_PARTS order.
export function checkServiceBlock(block) {
  const parts = [...block.querySelectorAll('[data-part]')].filter(
    (el) => el.parentElement && el.parentElement.closest('[data-service]') === block,
  );
  const missing = [];
  const empty = [];
  for (const name of SERVICE_PARTS) {
    const matches = parts.filter((el) => attributeValue(el, 'data-part') === name);
    if (matches.length === 0) missing.push(name);
    else if (matches.every((el) => visibleText(el) === '')) empty.push(name);
  }
  return { complete: missing.length === 0 && empty.length === 0, missing, empty };
}

// Violations for every incomplete service block in a document (or content
// root). With requiredCount, the number of blocks must equal it.
export function checkServices(input, { requiredCount = null } = {}) {
  const root = rootOf(input);
  const blocks = root ? [...root.querySelectorAll('[data-service]')] : [];
  const violations = [];

  if (requiredCount !== null && blocks.length !== requiredCount) {
    violations.push({
      element: '<main>',
      value: `${blocks.length} data-service block(s)`,
      message:
        blocks.length === 0
          ? `page has no data-service markers, so its ${requiredCount} service descriptions cannot be checked (Requirements 2.10, 4.3)`
          : `page has ${blocks.length} data-service blocks; expected ${requiredCount}, one per service (Requirement 4.3)`,
    });
  }

  for (const block of blocks) {
    const { missing, empty } = checkServiceBlock(block);
    const element = describeElement(block);
    for (const name of missing) {
      violations.push({ element, value: `data-part="${name}"`, message: `service block has no data-part="${name}" part (Requirement 2.10)` });
    }
    for (const name of empty) {
      violations.push({ element, value: `data-part="${name}"`, message: `service block part data-part="${name}" is empty (Requirement 2.10)` });
    }
  }
  return violations;
}

// ---------------------------------------------------------------------------
// Home section order (Requirement 4.3)

// The problem with a list of home data-section values (one per section, null
// or "" when unmarked), or null when it equals HOME_SECTION_ORDER exactly.
export function homeOrderProblem(values) {
  const found = values.map((value) => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null));
  const expected = HOME_SECTION_ORDER.join(', ');
  if (found.every((value) => value === null)) {
    return `home page has no data-section markers on its ${found.length} top-level section(s); expected ${expected} (Requirement 4.3)`;
  }
  const same = found.length === HOME_SECTION_ORDER.length && found.every((value, i) => value === HOME_SECTION_ORDER[i]);
  if (same) return null;
  return `home data-section order is ${found.map((value) => value ?? '(unmarked)').join(', ')}; expected ${expected} (Requirement 4.3)`;
}

// Violations for the home page's section order.
export function checkHomeOrder(input) {
  const values = findSections(input).map((section) => attributeValue(section, 'data-section'));
  const problem = homeOrderProblem(values);
  if (problem === null) return [];
  return [{ element: '<main>', value: values.map((value) => value ?? '(unmarked)').join(', '), message: problem }];
}

// ---------------------------------------------------------------------------
// Cross-page repetition (Requirement 4.6)

// A section's text for the repetition check: visible text without headings,
// normalized with normalizeSentence().
export function sectionText(section) {
  return normalizeSentence(
    elementBlocks(section)
      .filter((block) => !HEADING_BLOCKS.has(block.element))
      .map((block) => block.text)
      .join(' '),
  );
}

// The repetition entries of one page: [{ element, text }] per section, or
// one entry for the whole main content when the page has no sections.
export function pageSectionTexts(input) {
  const root = rootOf(input);
  if (!root) return [];
  const sections = findSections(root);
  if (sections.length === 0) return [{ element: `<${root.localName}>`, text: sectionText(root) }];
  return sections.map((section, index) => ({ element: describeSection(section, index), text: sectionText(section) }));
}

// Finds sections whose text repeats on another page. textsByPage is a Map or
// a plain object from page to an array of section texts (strings, or
// { element, text }). Texts are normalized here, so raw text works. Returns
// [{ page, element, text, words, otherPage, otherElement }], one entry per
// repeating section and other page.
export function findRepeatedSections(textsByPage, { minWords = MIN_REPEAT_WORDS } = {}) {
  const entries = textsByPage instanceof Map ? [...textsByPage.entries()] : Object.entries(textsByPage ?? {});
  const items = entries.flatMap(([page, sections]) =>
    (sections ?? []).map((section, index) => {
      const raw = typeof section === 'string' ? section : section?.text;
      const text = normalizeSentence(raw);
      return {
        page,
        element: typeof section === 'string' || !section?.element ? `section #${index + 1}` : section.element,
        text,
        padded: ` ${text} `,
        words: countWords(text),
      };
    }),
  );

  const repeats = [];
  for (const item of items) {
    if (item.words < minWords) continue;
    const reported = new Set();
    for (const other of items) {
      if (other.page === item.page || reported.has(other.page)) continue;
      if (other.padded.includes(item.padded)) {
        reported.add(other.page);
        repeats.push({
          page: item.page,
          element: item.element,
          text: item.text,
          words: item.words,
          otherPage: other.page,
          otherElement: other.element,
        });
      }
    }
  }
  return repeats;
}

// ---------------------------------------------------------------------------
// One page

// True for a BM Core_Page, the scope of the sentence-length check.
export function isBmCorePage(page) {
  return page.lang === 'ms' && isCorePage(page);
}

// Audits one page. page is a PageRecord (outPath, id, lang, group). Returns
// { violations, stats, sectionTexts }; sectionTexts feeds
// findRepeatedSections across pages.
export function auditPage(page, html) {
  const violations = [];
  const add = (list) => {
    for (const v of list) violations.push({ page: page.outPath, ...v });
  };

  const root = contentRoot(parseDocument(html));
  if (!root) {
    add([{ element: 'document', value: '', message: 'page has no body content to audit' }]);
    return { violations, stats: { sections: 0, layouts: [], sentences: null }, sectionTexts: [] };
  }

  const sections = findSections(root);
  const stats = {
    sections: sections.length,
    layouts: layoutVariety(sections.map((section) => attributeValue(section, 'data-layout'))).distinct,
    sentences: null,
  };

  if (isBmCorePage(page)) {
    const sentences = averageSentenceLength(bodyCopyBlocks(root));
    stats.sentences = sentences;
    if (sentences.average === null) {
      add([{ element: '<main>', value: '', message: 'no body copy found in the main content, so the average sentence length cannot be measured (Requirement 2.9)' }]);
    } else if (!withinSentenceBudget(sentences)) {
      add([
        {
          element: '<main>',
          value: `${sentences.average.toFixed(1)} words per sentence over ${sentences.sentences} sentences (longest ${sentences.longest})`,
          message: `average sentence length is over ${MAX_AVERAGE_SENTENCE_WORDS} words on a BM page (Requirement 2.9)`,
        },
      ]);
    }
  }

  add(checkSectionHeadings(root));
  add(checkLayoutVariety(root));
  const isHome = page.id === HOME_PAGE_ID;
  add(checkServices(root, { requiredCount: isHome ? HOME_SERVICE_COUNT : null }));
  if (isHome) add(checkHomeOrder(root));

  return { violations, stats, sectionTexts: pageSectionTexts(root) };
}

function summaryLine(page, stats) {
  const layouts = stats.layouts.length === 0 ? 'none' : stats.layouts.join(', ');
  const sentences =
    stats.sentences === null
      ? `sentence length not checked (lang ${page.lang})`
      : stats.sentences.average === null
        ? 'no sentences'
        : `average sentence ${stats.sentences.average.toFixed(1)} words over ${stats.sentences.sentences} sentences (${stats.sentences.labels} short labels skipped)`;
  return `  ${page.outPath}: ${stats.sections} section(s); data-layout values: ${layouts}; ${sentences}`;
}

// ---------------------------------------------------------------------------
// Runner entry point

// Context, passed by the audit runner (task 6.1). Every field has a default so
// the audit also runs on its own:
//   distDir      path to the built site, default "dist"
//   pages        PageRecord[], default the pages in site.manifest.js
//   frozenPages  outPaths of frozen pages, default from pages
//   log          where the per-page summary goes, default console.log
// Returns { violations, exempt }.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, log = console.log } = context;
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);

  const violations = [];
  const exempt = [];
  const textsByPage = new Map();

  log('  content per page:');
  for (const page of pages) {
    if (frozenPages.includes(page.outPath)) {
      exempt.push({ page: page.outPath, reason: 'frozen, content unchanged per Requirement 13.3' });
      continue;
    }
    if (!IN_SCOPE_GROUPS.includes(page.group)) {
      exempt.push({ page: page.outPath, reason: `${page.group} page; the content audit covers Core_Pages and content pages` });
      continue;
    }
    const path = join(distDir, page.outPath);
    if (!existsSync(path)) {
      violations.push({ page: page.outPath, element: 'file', value: '', message: `${path} does not exist` });
      continue;
    }
    const result = auditPage(page, readFileSync(path, 'utf8'));
    violations.push(...result.violations);
    textsByPage.set(page.outPath, result.sectionTexts);
    log(summaryLine(page, result.stats));
  }

  for (const repeat of findRepeatedSections(textsByPage)) {
    violations.push({
      page: repeat.page,
      element: repeat.element,
      value: shorten(repeat.text),
      message: `section text (${repeat.words} words) repeats on ${repeat.otherPage} ${repeat.otherElement}; each content block belongs to one page (Requirement 4.6)`,
    });
  }

  return { violations, exempt };
}
