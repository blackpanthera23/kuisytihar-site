// Unit tests for the copy audit, audits/copy.js, and the hash generator,
// scripts/legacy-hashes.mjs (task 6.2; Requirements 2.1, 2.4 to 2.7, 2.11,
// 3.3, 14.9). The property test is task 6.3.
//
// Every sentence here is synthetic. No text from the old pages is copied into
// this file (CONTENT-GUIDE.md, "The repository is public").
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';

import {
  APPROVED_LEGACY_FILE,
  auditPage,
  BANNED_TERMS,
  CONFIG_DIR,
  checkApprovals,
  countCopy,
  findTerms,
  LEGACY_HASHES_FILE,
  normalizeSentence,
  parseApprovedList,
  parseHashList,
  run,
  sentenceHash,
  sha256Hex,
  splitSentences,
  textBlocks,
} from '../copy.js';
import { collectLegacyHashes, main as legacyHashes, renderHashFile } from '../../scripts/legacy-hashes.mjs';

const BM = { outPath: 'index.html', lang: 'ms' };
const EN = { outPath: 'about.html', lang: 'en' };

function page(body) {
  // The em dash in the title checks that head text is not counted.
  return `<!doctype html><html><head><title>t \u2014 t</title></head><body>${body}</body></html>`;
}

// ---------------------------------------------------------------------------
// The three counts

describe('em dashes', () => {
  test('counts every U+2014, including the &mdash; entity', () => {
    expect(countCopy('one \u2014 two\u2014three').emDashes).toBe(2);
    expect(auditPage(BM, page('<p>Satu &mdash; dua</p>')).counts.emDashes).toBe(1);
  });

  test('ignores en dashes, hyphens and text in the head', () => {
    expect(countCopy('a \u2013 b - c').emDashes).toBe(0);
    expect(auditPage(BM, page('<p>Tiada apa.</p>')).counts.emDashes).toBe(0);
  });
});

describe('banned words', () => {
  const variants = (term) => {
    const capitalized = term[0].toUpperCase() + term.slice(1);
    return [term, term.toUpperCase(), capitalized, `(${term})`, `"${term},"`, `${capitalized}!`, `...${term}.`, `\u201C${term}\u201D`];
  };

  test.each(BANNED_TERMS)('"%s" counts once in any case and next to any punctuation', (term) => {
    for (const text of variants(term)) {
      expect(countCopy(`Ayat ${text} di sini`).banned, text).toBe(1);
    }
  });

  test('hyphenated terms also match with a space or a dash between the parts', () => {
    expect(countCopy('cutting edge, Game\u2013Changing, one stop').banned).toBe(3);
  });

  test('inflected forms are not counted but are flagged for review', () => {
    const text = 'unlocked seamlessly empowering solusinya elevated';
    expect(countCopy(text).banned).toBe(0);
    const { counts, warnings, violations } = auditPage(EN, page(`<p>${text}</p>`));
    expect(counts.banned).toBe(0);
    expect(violations).toEqual([]);
    expect(warnings.map((w) => w.message.match(/^"([^"]+)"/)[1])).toEqual([
      'unlocked',
      'seamlessly',
      'empowering',
      'solusinya',
      'elevated',
    ]);
  });

  test('words that only contain a banned term inside them do not match', () => {
    expect(countCopy('reunlock elevator empowerless? no: unempower').banned).toBe(0);
  });
});

describe('placeholders', () => {
  test.each([
    ['lorem', 'Lorem ipsum dolor'],
    ['TODO', 'TODO: tulis ayat'],
    ['todo', 'nota todo.'],
    ['coming soon', 'Coming Soon!'],
    ['coming  soon', 'coming\n soon'],
    ['xxx', 'RM XXX sebulan'],
    ['xxxx', 'Nombor xxxx.'],
  ])('%s counts once', (_name, text) => {
    expect(countCopy(text).placeholders).toBe(1);
  });

  test('look-alikes do not count', () => {
    expect(countCopy('xx, toddler, soon coming, lorems, to-do list').placeholders).toBe(0);
  });

  test('benign text gives three zero counts', () => {
    expect(countCopy('Saya semak funnel anda dalam 30 minit.')).toEqual({ emDashes: 0, banned: 0, placeholders: 0 });
  });
});

// ---------------------------------------------------------------------------
// Register

describe('register: aku and kau', () => {
  test('fail on a BM page as whole words, next to punctuation, in any case', () => {
    const { violations } = auditPage(BM, page('<p>Aku tahu. Kau, (kau) dan "AKU".</p>'));
    expect(violations).toHaveLength(4);
    expect(violations.every((v) => v.message.includes('"saya" register'))).toBe(true);
  });

  test('do not match inside other words', () => {
    const { violations } = auditPage(BM, page('<p>Kaunter akaun, akun, pakaian, kaum, engkau dan kaulah.</p>'));
    expect(violations).toEqual([]);
  });

  test('are not checked on an English page', () => {
    expect(auditPage(EN, page('<p>aku kau</p>')).violations).toEqual([]);
  });
});

describe('review flags', () => {
  test('team words and superlatives are warnings, never violations', () => {
    const { violations, warnings } = auditPage(BM, page('<p>Kami, pasukan, We, our team, terbaik, paling, nombor satu, best, #1.</p>'));
    expect(violations).toEqual([]);
    expect(warnings.map((w) => w.message.match(/^"([^"]+)"/)[1])).toEqual([
      'Kami',
      'pasukan',
      'We',
      'our team',
      'terbaik',
      'paling',
      'nombor satu',
      'best',
      '#1',
    ]);
  });

  test('look-alikes are not flagged', () => {
    expect(auditPage(BM, page('<p>website, kamiran, bestari, #10, wee.</p>')).warnings).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Blocks, sentences and the normalizer

describe('textBlocks and splitSentences', () => {
  test('a heading and the paragraph under it are separate blocks; script, style and template are skipped', () => {
    const html = page('<h2>Tajuk</h2><p>Satu <b>dua</b>.<br>Tiga</p><img alt="Gambar meja"><script>x()</script><style>p{}</style><template><p>t</p></template>');
    expect(textBlocks(html)).toEqual([
      { element: '<h2>', text: 'Tajuk' },
      { element: '<p>', text: 'Satu dua.' },
      { element: '<p>', text: 'Tiga' },
      { element: '<img>', text: 'Gambar meja' },
    ]);
  });

  test('splits after . ! ? and an ellipsis, keeping decimals and domains whole', () => {
    expect(splitSentences('Satu dua. Tiga 3.5 empat! "Lima?" enam\u2026 kdh.com tujuh')).toEqual([
      'Satu dua.',
      'Tiga 3.5 empat!',
      '"Lima?"',
      'enam\u2026',
      'kdh.com tujuh',
    ]);
  });

  test('normalizeSentence ignores case, whitespace and all punctuation', () => {
    expect(normalizeSentence('  \u201CSaya  SEMAK\u201D \u2014 funnel, anda!  ')).toBe('saya semak funnel anda');
    expect(sentenceHash('Saya semak funnel anda.')).toBe(sentenceHash('saya, semak \u2014 FUNNEL anda'));
  });

  test('sentences under four words are not hashed', () => {
    expect(sentenceHash('Hubungi saya sekarang.')).toBeNull();
    expect(sentenceHash('Hubungi saya sekarang juga.')).toBe(sha256Hex('hubungi saya sekarang juga'));
  });
});

// ---------------------------------------------------------------------------
// Legacy sentences

describe('legacy sentences', () => {
  const OLD = 'Ini ayat lama yang tidak boleh kekal.';
  const legacy = new Set([sentenceHash(OLD)]);

  test('a sentence whose normalized hash is listed fails, whatever its case or punctuation', () => {
    const { violations } = auditPage(BM, page('<p>Ayat baharu di sini. INI ayat lama, yang tidak boleh kekal!</p>'), { legacyHashes: legacy });
    expect(violations).toHaveLength(1);
    expect(violations[0]).toMatchObject({ page: 'index.html', element: '<p>', value: 'INI ayat lama, yang tidak boleh kekal!' });
    expect(violations[0].message).toContain(sentenceHash(OLD).slice(0, 12));
  });

  test('an approved hash passes', () => {
    const { violations } = auditPage(BM, page(`<p>${OLD}</p>`), { legacyHashes: legacy, approvedHashes: legacy });
    expect(violations).toEqual([]);
  });

  test('an approval counts only when owner-decisions.md quotes the full hash', () => {
    const hash = sentenceHash(OLD);
    const { entries, problems } = parseApprovedList(`# header\n\n${hash}  home, opening line\n`);
    expect(problems).toEqual([]);
    expect(entries).toEqual([{ line: 3, hash, label: 'home, opening line' }]);

    expect(checkApprovals(entries, `Akmal approved ${hash.toUpperCase()} on 2026-12-01.`).approved).toEqual(new Set([hash]));
    const missing = checkApprovals(entries, 'No approvals yet.');
    expect(missing.approved.size).toBe(0);
    expect(missing.problems).toHaveLength(1);
    expect(checkApprovals(entries, null).approved.size).toBe(0);
  });

  test('config parsers report malformed lines', () => {
    expect(parseHashList('# c\nnot-a-hash\n').problems).toHaveLength(1);
    expect(parseApprovedList(`${'a'.repeat(64)}\n`).problems).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Committed config files

describe('committed config files', () => {
  test('the hash file holds only a comment header and sorted, unique SHA-256 lines', () => {
    const lines = readFileSync(join(CONFIG_DIR, LEGACY_HASHES_FILE), 'utf8').trimEnd().split('\n');
    const header = lines.filter((line) => line.startsWith('#'));
    const body = lines.filter((line) => !line.startsWith('#'));
    expect(header.length).toBeGreaterThan(0);
    expect(lines.slice(0, header.length)).toEqual(header);
    expect(body.length).toBeGreaterThan(0);
    expect(body.every((line) => /^[0-9a-f]{64}$/.test(line))).toBe(true);
    expect(body).toEqual([...new Set(body)].sort());
  });

  // One sentence only: a new approval must change this test as well as the list.
  test('the approved list holds the booking button label and nothing else', () => {
    const { entries, problems } = parseApprovedList(readFileSync(join(CONFIG_DIR, APPROVED_LEGACY_FILE), 'utf8'));
    expect(problems).toEqual([]);
    expect(entries.map((entry) => entry.hash)).toEqual([sentenceHash('Tempah sesi 30 minit')]);
  });
});

// ---------------------------------------------------------------------------
// Generator

describe('scripts/legacy-hashes.mjs', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  const quiet = () => {
    const lines = [];
    return { log: (line) => lines.push(line), error: (line) => lines.push(line), lines };
  };

  test('hashes the old pages with the audit functions and renders hashes only', () => {
    const readFile = (_ref, file) => page(`<p>Halaman ${file} ada ayat ini.</p><p>Ayat sama di semua halaman.</p><p>Pendek.</p>`);
    const hashes = collectLegacyHashes({ files: ['a.html', 'b.html'], readFile });
    expect(hashes).toEqual(new Set([
      sentenceHash('Halaman a.html ada ayat ini.'),
      sentenceHash('Halaman b.html ada ayat ini.'),
      sentenceHash('Ayat sama di semua halaman.'),
    ]));

    const file = renderHashFile([...hashes, ...hashes]);
    const body = file.trimEnd().split('\n').filter((line) => !line.startsWith('#'));
    expect(body).toEqual([...hashes].sort());
    expect(file).not.toMatch(/Halaman|Ayat/);
  });

  test('writes, then --check passes; --check fails on a stale file without writing', () => {
    dir = mkdtempSync(join(tmpdir(), 'kdh-legacy-'));
    const outPath = join(dir, LEGACY_HASHES_FILE);
    const readFile = () => page('<p>Satu dua tiga empat.</p>');
    const out = quiet();
    expect(legacyHashes([], { outPath, readFile, ...out })).toBe(0);
    expect(legacyHashes(['--check'], { outPath, readFile, ...out })).toBe(0);
    writeFileSync(outPath, '# stale\n');
    expect(legacyHashes(['--check'], { outPath, readFile, ...out })).toBe(1);
    expect(readFileSync(outPath, 'utf8')).toBe('# stale\n');
  });

  test('--hash prints the hash of one sentence and refuses short ones', () => {
    const out = quiet();
    expect(legacyHashes(['--hash', 'Satu dua tiga empat.'], out)).toBe(0);
    expect(out.lines).toEqual([sentenceHash('satu dua tiga empat')]);
    expect(legacyHashes(['--hash', 'Terlalu pendek.'], quiet())).toBe(2);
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

  const PAGES = [
    { outPath: 'index.html', lang: 'ms', group: 'core', frozen: false },
    { outPath: 'about.html', lang: 'en', group: 'verification', frozen: false },
    { outPath: 'book/index.html', lang: 'ms', group: 'utility', frozen: false },
    { outPath: 'start-here.html', lang: 'ms', group: 'utility', frozen: true },
  ];

  function setup({ hashes = [sentenceHash('Ayat lama yang tidak boleh kekal.')], approved = '', decisions = '' } = {}) {
    dir = mkdtempSync(join(tmpdir(), 'kdh-copy-'));
    const distDir = join(dir, 'dist');
    const configDir = join(dir, 'config');
    mkdirSync(join(distDir, 'book'), { recursive: true });
    mkdirSync(configDir);
    writeFileSync(join(distDir, 'index.html'), page('<h1>Satu \u2014 dua</h1><p>Seamless. Ayat lama yang tidak boleh kekal. Kami di sini.</p>'));
    writeFileSync(join(distDir, 'about.html'), page('<p>TODO and lorem.</p>'));
    writeFileSync(join(distDir, 'book', 'index.html'), page('<p>Unlock \u2014 skipped.</p>'));
    writeFileSync(join(distDir, 'start-here.html'), page('<p>Frozen \u2014 aku.</p>'));
    if (hashes !== null) writeFileSync(join(configDir, LEGACY_HASHES_FILE), renderHashFile(hashes));
    writeFileSync(join(configDir, APPROVED_LEGACY_FILE), approved);
    const ownerDecisionsPath = join(dir, 'owner-decisions.md');
    writeFileSync(ownerDecisionsPath, decisions);
    const lines = [];
    return { distDir, configDir, ownerDecisionsPath, pages: PAGES, frozenPages: ['start-here.html'], log: (line) => lines.push(line), lines };
  }

  test('prints exactly three counts and reports frozen and utility pages as exempt', () => {
    const context = setup();
    const result = run(context);
    expect(result.counts).toEqual({ emDashes: 1, banned: 1, placeholders: 2 });
    expect(context.lines.slice(0, 4)).toEqual([
      '  copy counts over the Core_Pages and content pages:',
      '    em dashes (U+2014): 1',
      '    banned words and phrases: 1',
      '    placeholders: 2',
    ]);
    expect(context.lines.filter((line) => /: \d+$/.test(line))).toHaveLength(3);
    expect(result.exempt.map((entry) => entry.page)).toEqual(['book/index.html', 'start-here.html']);
    // em dash, banned word, legacy sentence, two placeholders
    expect(result.violations).toHaveLength(5);
    expect(result.warnings).toHaveLength(1);
    expect(context.lines.some((line) => line.startsWith('  REVIEW  index.html <p> '))).toBe(true);
  });

  test('an approved legacy sentence passes only with the owner-decisions record', () => {
    const hash = sentenceHash('Ayat lama yang tidak boleh kekal.');
    const legacyCount = (result) => result.violations.filter((v) => v.message.startsWith('sentence from the old')).length;

    expect(legacyCount(run(setup({ approved: `${hash}  home, test line\n`, decisions: `approved ${hash}` })))).toBe(0);
    rmSync(dir, { recursive: true, force: true });

    const unrecorded = run(setup({ approved: `${hash}  home, test line\n` }));
    expect(legacyCount(unrecorded)).toBe(1);
    expect(unrecorded.violations.some((v) => v.page === `audits/config/${APPROVED_LEGACY_FILE}`)).toBe(true);
  });

  test('a missing or empty hash file is a violation, never a silent pass', () => {
    const missing = run(setup({ hashes: null }));
    expect(missing.violations.some((v) => v.page === `audits/config/${LEGACY_HASHES_FILE}` && v.message.includes('missing'))).toBe(true);
    rmSync(dir, { recursive: true, force: true });

    const empty = run(setup({ hashes: [] }));
    expect(empty.violations.some((v) => v.page === `audits/config/${LEGACY_HASHES_FILE}` && v.message.includes('no hashes'))).toBe(true);
  });
});

test('findTerms returns matches in text order', () => {
  expect(findTerms('b unlock a SEAMLESS', BANNED_TERMS).map((hit) => hit.match)).toEqual(['unlock', 'SEAMLESS']);
});
