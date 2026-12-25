// Unit tests for the content audit, audits/content.js (task 6.4;
// Requirements 1.7, 1.8, 2.9, 2.10, 4.3, 4.6). The property tests are tasks
// 6.5 to 6.7.
//
// Every sentence here is synthetic. No text from the old pages is copied into
// this file (CONTENT-GUIDE.md, "The repository is public").
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';

import {
  auditPage,
  averageSentenceLength,
  bodyCopyBlocks,
  checkHomeOrder,
  checkLayoutVariety,
  checkSectionHeadings,
  checkServiceBlock,
  checkServices,
  contentRoot,
  countWords,
  findRepeatedSections,
  findSections,
  HOME_SECTION_ORDER,
  homeOrderProblem,
  isSentence,
  layoutVariety,
  pageSectionTexts,
  run,
  sectionHeading,
  withinSentenceBudget,
} from '../content.js';
import { parseDocument } from '../lib/html.js';

const HOME = { id: 'home', outPath: 'index.html', lang: 'ms', group: 'core' };
const CONSULTING = { id: 'consulting', outPath: 'consulting.html', lang: 'ms', group: 'core' };
const ABOUT = { id: 'about', outPath: 'about.html', lang: 'en', group: 'verification' };

function page(main, { header = '<header><a href="index.html">KDH</a><nav><a href="about.html">About</a></nav></header>' } = {}) {
  return `<!doctype html><html><head><title>t</title></head><body>${header}<main id="main">${main}</main><footer><p>Footer text that every page shares and the audit must ignore here.</p></footer></body></html>`;
}

function doc(main, options) {
  return parseDocument(page(main, options));
}

function sentenceOf(words, end = '.') {
  return `${Array.from({ length: words }, (_, i) => `kata${i + 1}`).join(' ')}${end}`;
}

function service(name, overrides = {}) {
  const parts = {
    for: 'Untuk pemilik SME yang sudah beriklan.',
    do: 'Saya semak setiap langkah funnel anda.',
    provide: 'Anda beri akses baca ke akaun iklan.',
    receive: 'Anda terima senarai pembaikan bertulis.',
    next: 'Kita tetapkan langkah pertama bersama.',
    ...overrides,
  };
  const inner = Object.entries(parts)
    .filter(([, text]) => text !== null)
    .map(([part, text]) => `<p data-part="${part}">${text}</p>`)
    .join('');
  return `<article data-service="${name}"><h3>Servis ${name}</h3>${inner}</article>`;
}

// A home page that passes every check.
function goodHome() {
  const layouts = ['split', 'stack', 'split', 'steps', 'stack', 'band'];
  const sections = HOME_SECTION_ORDER.map((name, i) => {
    const body =
      name === 'services'
        ? `${service('lead')}${service('tiktok')}${service('shopee')}${service('threads')}${service('audit')}`
        : `<p>Bahagian ${name} ini menerangkan satu perkara khusus untuk anda.</p>`;
    return `<section data-section="${name}" data-layout="${layouts[i]}"><h${i === 0 ? 1 : 2}>Tajuk ${name} yang jelas</h${i === 0 ? 1 : 2}>${body}</section>`;
  });
  return page(sections.join(''));
}

// ---------------------------------------------------------------------------
// Words and sentences

describe('countWords', () => {
  test('splits on whitespace after NFKC; BM reduplication and numbers are one word each', () => {
    expect(countWords('Kanak-kanak suka follow-up  RM1,500\tsebulan')).toBe(5);
    expect(countWords('Sesi 30 minit di Google Meet.')).toBe(6);
  });

  test('a lone dash, arrow or emoji is not a word', () => {
    expect(countWords('iklan \u2013 klik \u2192 booking \u{1F600}')).toBe(3);
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
  });
});

describe('isSentence', () => {
  test('terminated pieces count; short unterminated labels do not; long run-ons do', () => {
    expect(isSentence('Saya Akmal.')).toBe(true);
    expect(isSentence('Betul ke?')).toBe(true);
    expect(isSentence('"Ya."')).toBe(true);
    expect(isSentence('Tempah sesi 30 minit')).toBe(false);
    expect(isSentence(sentenceOf(8, ''))).toBe(true);
    expect(isSentence('...')).toBe(false);
  });
});

describe('averageSentenceLength', () => {
  test('averages words over sentences and splits each block on its own', () => {
    const stats = averageSentenceLength([`${sentenceOf(10)} ${sentenceOf(20)}`, sentenceOf(30, '!')]);
    expect(stats).toMatchObject({ sentences: 3, words: 60, longest: 30, average: 20, labels: 0 });
    expect(withinSentenceBudget(stats)).toBe(true);
  });

  test('an average of 21 words fails the budget', () => {
    const stats = averageSentenceLength(`${sentenceOf(21)} ${sentenceOf(21)}`);
    expect(stats.average).toBe(21);
    expect(withinSentenceBudget(stats)).toBe(false);
  });

  test('short labels are skipped and reported, so they cannot pull the average down', () => {
    const stats = averageSentenceLength([sentenceOf(24), 'Tempah sesi', 'Isnin', 'RM 30']);
    expect(stats).toMatchObject({ sentences: 1, average: 24, labels: 3 });
    expect(withinSentenceBudget(stats)).toBe(false);
  });

  test('no sentences gives a null average, which is never within budget', () => {
    const stats = averageSentenceLength(['Label', '']);
    expect(stats.average).toBeNull();
    expect(withinSentenceBudget(stats)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Main content and sections

describe('contentRoot and bodyCopyBlocks', () => {
  test('uses <main>, so the site header and footer are excluded; nav inside main is dropped', () => {
    const d = doc('<p>Ayat utama di sini.</p><nav><a href="#a">Lompat ke bahagian</a></nav>');
    expect(contentRoot(d).localName).toBe('main');
    expect(bodyCopyBlocks(d)).toEqual(['Ayat utama di sini.']);
  });

  test('without <main>, drops the page-level header and footer but keeps a section header', () => {
    const html =
      '<!doctype html><html><body><header>Logo</header><section><header><h2>Tajuk</h2></header><p>Isi.</p></section><footer>Kaki</footer></body></html>';
    const root = contentRoot(parseDocument(html));
    expect(root.localName).toBe('body');
    expect(root.querySelectorAll('header').length).toBe(1);
    expect(bodyCopyBlocks(parseDocument(html))).toEqual(['Isi.']);
  });

  test('headings, buttons and alt text are not body copy', () => {
    const d = doc('<h2>Tajuk panjang</h2><p>Satu ayat.</p><button type="submit">Hantar</button><img src="a.webp" alt="Rajah funnel">');
    expect(bodyCopyBlocks(d)).toEqual(['Satu ayat.']);
  });

  test('does not change the parsed document', () => {
    const d = doc('<nav>n</nav><p>x</p>');
    contentRoot(d);
    expect(d.querySelectorAll('nav').length).toBe(2);
  });
});

describe('findSections', () => {
  test('finds outermost <section> and [data-section] elements in main, not nested ones', () => {
    const d = doc('<section id="a"><section id="inner"></section></section><div data-section="b"><section id="c"></section></div><p>loose</p>');
    expect(findSections(d).map((s) => s.id || s.getAttribute('data-section'))).toEqual(['a', 'b']);
  });

  test('ignores sections in the site header and footer', () => {
    const d = doc('<section id="only"></section>', { header: '<header><section id="banner"></section></header>' });
    expect(findSections(d).map((s) => s.id)).toEqual(['only']);
  });
});

// ---------------------------------------------------------------------------
// Section headings

describe('section headings', () => {
  test('a section with its own heading passes, including one inside a section header', () => {
    const d = doc('<section><h2>Satu</h2><p>x</p></section><section><header><h2>Dua</h2></header></section>');
    expect(checkSectionHeadings(d)).toEqual([]);
  });

  test('a section whose only heading sits in a nested article fails', () => {
    const d = doc('<section id="kerja"><article><h3>Projek</h3><p>Isi projek.</p></article></section>');
    const [section] = findSections(d);
    expect(sectionHeading(section)).toBeNull();
    const violations = checkSectionHeadings(d);
    expect(violations).toHaveLength(1);
    expect(violations[0].element).toBe('<section id="kerja"> #1');
    expect(violations[0].message).toMatch(/Requirement 1\.7/);
  });

  test('an empty heading does not count', () => {
    expect(checkSectionHeadings(doc('<section><h2>  </h2><p>Isi.</p></section>'))).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Layout variety

describe('layout variety', () => {
  test('fewer than four sections need no markers', () => {
    expect(layoutVariety([null, null, null]).ok).toBe(true);
    expect(checkLayoutVariety(doc('<section><h2>a</h2></section>'.repeat(3)))).toEqual([]);
  });

  test('four sections with two distinct values pass, even with an unmarked section', () => {
    expect(layoutVariety(['split', 'stack', 'split', null])).toMatchObject({ applies: true, ok: true, distinct: ['split', 'stack'] });
  });

  test('four sections with one value fail', () => {
    const d = doc('<section data-layout="split"><h2>a</h2></section>'.repeat(4));
    const [violation] = checkLayoutVariety(d);
    expect(violation.message).toMatch(/only one data-layout value/);
    expect(violation.value).toBe('split');
  });

  test('four sections without any marker fail with a clear message', () => {
    const [violation] = checkLayoutVariety(doc('<section><h2>a</h2></section>'.repeat(4)));
    expect(violation.message).toMatch(/4 sections and no data-layout markers/);
  });
});

// ---------------------------------------------------------------------------
// Service blocks

function block(html) {
  return parseDocument(`<!doctype html><html><body>${html}</body></html>`).querySelector('[data-service]');
}

describe('checkServiceBlock', () => {
  test('a block with all five parts is complete', () => {
    expect(checkServiceBlock(block(service('lead')))).toEqual({ complete: true, missing: [], empty: [] });
  });

  test('reports missing and empty parts', () => {
    const result = checkServiceBlock(block(service('lead', { provide: null, next: ' ' })));
    expect(result).toEqual({ complete: false, missing: ['provide'], empty: ['next'] });
  });

  test('parts of a nested service block do not count for the outer block', () => {
    const outer = `<section data-service="outer"><h2>Luar</h2>${service('inner')}</section>`;
    expect(checkServiceBlock(block(outer)).missing).toEqual(['for', 'do', 'provide', 'receive', 'next']);
  });
});

describe('checkServices', () => {
  test('one violation per missing or empty part, naming the block', () => {
    const violations = checkServices(doc(service('threads', { for: null, receive: '' })));
    expect(violations.map((v) => [v.element, v.value])).toEqual([
      ['<article data-service="threads">', 'data-part="for"'],
      ['<article data-service="threads">', 'data-part="receive"'],
    ]);
  });

  test('with a required count, no markers and the wrong count both fail', () => {
    expect(checkServices(doc('<section><h2>Servis</h2></section>'), { requiredCount: 3 })[0].message).toMatch(/no data-service markers/);
    expect(checkServices(doc(service('a') + service('b')), { requiredCount: 3 })[0].message).toMatch(/2 data-service blocks; expected 3/);
    expect(checkServices(doc(service('a') + service('b') + service('c')), { requiredCount: 3 })).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Home section order

describe('home section order', () => {
  test('the exact order passes', () => {
    expect(homeOrderProblem([...HOME_SECTION_ORDER])).toBeNull();
  });

  test('a swapped, missing, extra or unmarked section fails', () => {
    const swapped = ['positioning', 'work', 'services', 'process', 'fit', 'booking'];
    expect(homeOrderProblem(swapped)).toMatch(/order is positioning, work, services/);
    expect(homeOrderProblem(HOME_SECTION_ORDER.slice(0, 5))).not.toBeNull();
    expect(homeOrderProblem([...HOME_SECTION_ORDER, 'faq'])).not.toBeNull();
    expect(homeOrderProblem(['positioning', null, 'work', 'process', 'fit', 'booking'])).toMatch(/\(unmarked\)/);
  });

  test('no markers at all gets its own message', () => {
    expect(homeOrderProblem([null, null])).toMatch(/no data-section markers on its 2 top-level section/);
    expect(homeOrderProblem([])).toMatch(/no data-section markers/);
  });

  test('checkHomeOrder reads data-section from the sections of a document', () => {
    const ordered = HOME_SECTION_ORDER.map((name) => `<section data-section="${name}"><h2>${name}</h2></section>`).join('');
    expect(checkHomeOrder(doc(ordered))).toEqual([]);
    expect(checkHomeOrder(doc('<section><h2>x</h2></section>'))).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Cross-page repetition

describe('findRepeatedSections', () => {
  const block8 = 'Saya semak funnel anda dari iklan hingga booking.';

  test('identical text on two pages is reported on each page', () => {
    const repeats = findRepeatedSections({ 'index.html': [block8], 'consulting.html': ['Lain sama sekali.', block8] });
    expect(repeats.map((r) => [r.page, r.otherPage, r.otherElement])).toEqual([
      ['index.html', 'consulting.html', 'section #2'],
      ['consulting.html', 'index.html', 'section #1'],
    ]);
  });

  test('case and punctuation are ignored, and a block inside a bigger section is caught', () => {
    const bigger = `Mula di sini. ${block8.toUpperCase().replace('.', '!')} Kemudian kita bincang langkah seterusnya.`;
    const repeats = findRepeatedSections(new Map([['a.html', [{ element: '<section> #1', text: block8 }]], ['b.html', [{ element: '<section> #3', text: bigger }]]]));
    expect(repeats).toHaveLength(1);
    expect(repeats[0]).toMatchObject({ page: 'a.html', element: '<section> #1', otherPage: 'b.html', otherElement: '<section> #3', words: 8 });
  });

  test('text under eight words, repeats on the same page and partial words are not reported', () => {
    expect(findRepeatedSections({ 'a.html': ['Tempah sesi 30 minit.'], 'b.html': ['Tempah sesi 30 minit.'] })).toEqual([]);
    expect(findRepeatedSections({ 'a.html': [block8, block8] })).toEqual([]);
    expect(findRepeatedSections({ 'a.html': [block8], 'b.html': [`${block8.replace('Saya', 'Kesaya')}`] })).toEqual([]);
  });
});

describe('pageSectionTexts', () => {
  test('leaves headings out of each section text', () => {
    const texts = pageSectionTexts(doc('<section id="s"><h2>Tajuk Berbeza</h2><p>Isi, sama.</p></section>'));
    expect(texts).toEqual([{ element: '<section id="s"> #1', text: 'isi sama' }]);
  });

  test('a page with no sections is one block, its whole main content', () => {
    expect(pageSectionTexts(doc('<h1>Tajuk</h1><p>Satu.</p><p>Dua.</p>'))).toEqual([{ element: '<main>', text: 'satu dua' }]);
  });
});

// ---------------------------------------------------------------------------
// One page

describe('auditPage', () => {
  test('a well-formed home page has no violations', () => {
    const result = auditPage(HOME, goodHome());
    expect(result.violations).toEqual([]);
    expect(result.stats.sections).toBe(6);
    expect(result.stats.sentences.average).toBeLessThanOrEqual(20);
  });

  test('a BM Core_Page over the sentence budget fails; an English page is not measured', () => {
    const long = `<section><h2>Tajuk</h2><p>${sentenceOf(25)} ${sentenceOf(25)}</p></section>`;
    const bm = auditPage(CONSULTING, page(long));
    expect(bm.violations.map((v) => v.message)).toEqual([expect.stringMatching(/average sentence length is over 20 words/)]);
    expect(bm.violations[0].page).toBe('consulting.html');
    expect(auditPage(ABOUT, page(long)).violations).toEqual([]);
  });

  test('a BM Core_Page with no sentences fails loudly', () => {
    const result = auditPage(CONSULTING, page('<h1>Tajuk sahaja</h1>'));
    expect(result.violations[0].message).toMatch(/no body copy found/);
  });

  test('an old-style home page without markers reports each missing marker', () => {
    const sections = '<section><h2>Bahagian</h2><p>Satu ayat pendek.</p></section>'.repeat(4);
    const messages = auditPage(HOME, page(sections)).violations.map((v) => v.message);
    expect(messages).toEqual([
      expect.stringMatching(/no data-layout markers/),
      expect.stringMatching(/no data-service markers/),
      expect.stringMatching(/home page has no data-section markers/),
    ]);
  });
});

// ---------------------------------------------------------------------------
// run()

describe('run', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  test('audits in-scope pages, reports repetition across pages, and lists exempt and missing pages', () => {
    dir = mkdtempSync(join(tmpdir(), 'kdh-content-'));
    const distDir = join(dir, 'dist');
    mkdirSync(distDir);
    const shared = '<p>Blok ini disalin terus dari laman utama ke halaman lain.</p>';
    writeFileSync(join(distDir, 'index.html'), goodHome().replace('</main>', `<section data-section="extra"><h2>Tambahan</h2>${shared}</section></main>`));
    writeFileSync(join(distDir, 'consulting.html'), page(`<section><h1>Sesi</h1><p>Sesi ini 30 minit.</p></section><section><h2>Lain</h2>${shared}</section>`));
    writeFileSync(join(distDir, 'start-here.html'), page('<section><p>Tiada tajuk di sini.</p></section>'));

    const pages = [
      HOME,
      CONSULTING,
      { id: 'portfolio', outPath: 'portfolio.html', lang: 'ms', group: 'core' },
      { id: 'book', outPath: 'book/index.html', lang: 'ms', group: 'utility' },
      { id: 'start-here', outPath: 'start-here.html', lang: 'ms', group: 'utility', frozen: true },
    ];
    const lines = [];
    const result = run({ distDir, pages, frozenPages: ['start-here.html'], log: (line) => lines.push(line) });

    expect(result.exempt.map((e) => e.page)).toEqual(['book/index.html', 'start-here.html']);
    const summary = result.violations.map((v) => `${v.page} ${v.message.split(';')[0]}`);
    expect(summary).toEqual([
      expect.stringMatching(/^index\.html home data-section order is .*extra/),
      expect.stringMatching(/^portfolio\.html .*does not exist/),
      expect.stringMatching(/^index\.html section text \(\d+ words\) repeats on consulting\.html/),
      expect.stringMatching(/^consulting\.html section text \(\d+ words\) repeats on index\.html/),
    ]);
    expect(lines.some((line) => line.includes('index.html: 7 section(s)'))).toBe(true);
  });
});
