// Kira kebocoran (partials/kira.html, src/kira-core.js, src/kira-paip.js,
// src/kira.js).
//
// What these tests hold:
//   - the arithmetic: people are never lost or invented, and the marked leak
//     is the one with the largest loss (properties);
//   - the drawing: the pipe and the leaks share one scale, and only the
//     largest leak is marked;
//   - the wording for the example a visitor gets from "Guna contoh";
//   - the static example in partials/kira.html is what lukisPaip() draws for
//     CONTOH, and it is always labelled as an example;
//   - the enhancement in a DOM: the form appears, typing redraws the pipe.
//
// Properties use sifat.prop() from @fast-check/vitest. Fixed examples must use
// Vitest's own test(): the @fast-check/vitest one repeats a plain test numRuns
// times (100, set in tests/setup.js), so every DOM test here built 100 pages
// and ran past the 5 second limit on a busy machine.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, test } from 'vitest';
import { test as sifat, fc } from '@fast-check/vitest';
import { Window } from 'happy-dom';

import { CONTOH, TAHAP, fmt, kira, nombor } from '../src/kira-core.js';
import { PAPAN, lukisPaip, sebutPaip } from '../src/kira-paip.js';
import { enhanceKira } from '../src/kira.js';

const PARTIAL = readFileSync(resolve(import.meta.dirname, '../partials/kira.html'), 'utf8').replace(/\{\{!--[\s\S]*?--\}\}/g, '');
const SVG = /<svg class="paip"([^>]*)>([\s\S]*?)<\/svg>/.exec(PARTIAL);
const jumlah = (senarai) => senarai.reduce((a, b) => a + b, 0);
const { belanja: BELANJA, ...NILAI } = CONTOH;

// A funnel that only shrinks, with any stages left blank, at least two filled
// and the first filled stage above zero: everything kira() accepts.
const funnel = fc
  .tuple(
    fc.integer({ min: 1, max: 200000 }),
    fc.array(fc.double({ min: 0, max: 1, noNaN: true }), { minLength: 4, maxLength: 4 }),
    fc.array(fc.boolean(), { minLength: 5, maxLength: 5 }),
  )
  .map(([chat, pecahan, ada]) => {
    const v = [chat];
    for (const f of pecahan) v.push(Math.floor(v[v.length - 1] * f));
    const nilai = {};
    TAHAP.forEach((tahap, i) => {
      if (ada[i]) nilai[tahap.id] = v[i];
    });
    return nilai;
  })
  .filter((nilai) => {
    const isi = TAHAP.filter((tahap) => nilai[tahap.id] !== undefined);
    return isi.length >= 2 && nilai[isi[0].id] > 0;
  });

describe('kira-core: arithmetic', () => {
  sifat.prop([funnel])('nobody is lost or invented: the leaks and the people left add up to the first number', (nilai) => {
    const k = kira(nilai);
    expect(k.status).toBe('kira');
    expect(k.paip.map((p) => p.n)).toEqual(TAHAP.filter((t) => nilai[t.id] !== undefined).map((t) => nilai[t.id]));
    expect(k.bocor).toHaveLength(k.paip.length - 1);
    expect(jumlah(k.bocor.map((b) => b.n)) + k.paip.at(-1).n).toBe(k.paip[0].n);
  });

  sifat.prop([funnel])('the marked leak has the largest loss, and nothing is marked when nobody is lost', (nilai) => {
    const k = kira(nilai);
    const terbesar = Math.max(...k.bocor.map((b) => b.n));
    if (terbesar === 0) expect(k.besar).toBe(null);
    else expect(k.bocor[k.besar].n).toBe(terbesar);
    expect(k.pecahan.filter((p) => p.besar)).toHaveLength(terbesar === 0 ? 0 : 1);
  });

  sifat.prop([funnel])('a leak across a blank stage is not pinned on one stage', (nilai) => {
    const k = kira(nilai);
    const isi = TAHAP.map((t, i) => (nilai[t.id] === undefined ? -1 : i)).filter((i) => i >= 0);
    k.bocor.forEach((b, i) => expect(b.kabur).toBe(isi[i + 1] - isi[i] > 1));
  });

  sifat.prop([fc.integer({ min: 0, max: 3 }), fc.integer({ min: 1, max: 5000 }), fc.integer({ min: 1, max: 5000 })])(
    'a later stage larger than the one before it is refused, not drawn',
    (i, asas, lebih) => {
      const k = kira({ [TAHAP[i].id]: asas, [TAHAP[i + 1].id]: asas + lebih });
      expect(k.status).toBe('ralat');
      expect(k.mesej).toContain(TAHAP[i + 1].nama);
    },
  );

  test('fewer than two numbers waits for more, and letters are refused', () => {
    expect(kira({}).status).toBe('mula');
    expect(kira({ chat: 40 }).status).toBe('mula');
    expect(kira({ chat: NaN, book: 3 }).status).toBe('ralat');
    expect(kira({ chat: 0, book: 0 }).status).toBe('ralat');
  });

  test('nombor() reads what people type', () => {
    expect(nombor('')).toBe(null);
    expect(nombor('  ')).toBe(null);
    expect(nombor('1,200')).toBe(1200);
    expect(nombor('1 200')).toBe(1200);
    expect(nombor('12a')).toBeNaN();
    expect(nombor('1.5')).toBeNaN();
  });
});

describe('kira-core: wording', () => {
  test('the "Guna contoh" numbers', () => {
    const k = kira(NILAI, BELANJA);
    expect(k.tajuk).toBe('45 chat tak dibalas.');
    expect(k.ayat).toBe('Di sini paling ramai lead anda hilang.');
    expect(k.ringkas).toBe('Dari 96 chat, 9 datang.');
    expect(k.kos).toEqual(['Kos setiap chat: RM15.63.', 'Kos setiap orang yang datang: RM167.']);
    expect(k.pecahan.map((p) => p.teks)).toEqual([
      '45 chat tak dibalas.',
      '19 lead senyap selepas dibalas.',
      '20 lead tak jadi book.',
      '3 orang book tapi tak datang.',
    ]);
    expect(k.belum).toEqual([]);
  });

  test('a blank stage is named as not measured', () => {
    const k = kira({ chat: 240, book: 30, datang: 21 });
    expect(k.tajuk).toBe('210 orang hilang antara chat dan book.');
    expect(k.ayat).toContain('belum diukur');
    expect(k.bocor[0].label).toBe('belum pasti');
    expect(k.belum).toEqual(['dibalas', 'masih menjawab']);
  });

  test('nobody lost is said plainly, and no spend means no cost line', () => {
    expect(kira({ chat: 9, datang: 9 }).tajuk).toBe('Tiada yang bocor.');
    expect(kira({ chat: 96, datang: 9 }).kos).toEqual([]);
  });
});

describe('kira-paip: the drawing', () => {
  const nombor1 = (teks) => [...teks.matchAll(/-?[\d.]+/g)].map((m) => Number(m[0]));

  sifat.prop([funnel])('the collars are as wide as the people left, on one scale', (nilai) => {
    const k = kira(nilai);
    const lebar = [...lukisPaip(k).matchAll(/class="paip__kolar"[^>]* width="([\d.]+)"/g)].map((m) => Number(m[1]) - 24);
    expect(lebar).toHaveLength(k.paip.length);
    k.paip.forEach((p, i) => expect(Math.abs(lebar[i] - (p.n / k.paip[0].n) * 150)).toBeLessThan(0.11));
  });

  sifat.prop([funnel])('each leak that lost people is drawn once with its number, and only the largest is marked', (nilai) => {
    const k = kira(nilai);
    const svg = lukisPaip(k);
    const ada = k.bocor.filter((b) => b.n > 0);
    expect(svg.match(/<g class="paip__bocor"/g) ?? []).toHaveLength(ada.length);
    expect(svg.match(/data-besar/g) ?? []).toHaveLength(ada.length ? 1 : 0);
    if (ada.length) expect(/data-besar>[\s\S]*?class="paip__n"[^>]*>([^<]+)</.exec(svg)[1]).toBe(fmt(k.bocor[k.besar].n));
  });

  sifat.prop([funnel])('nothing is drawn outside the frame', (nilai) => {
    for (const [, d] of lukisPaip(kira(nilai)).matchAll(/ d="([^"]+)"/g)) {
      expect(d).not.toMatch(/NaN|Infinity/);
      for (const n of nombor1(d)) {
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(PAPAN.tinggi);
      }
    }
  });
});

describe('partials/kira.html: the picture without JavaScript', () => {
  const contoh = kira(NILAI);

  test('the static pipe is what the script draws for the example', () => {
    expect(SVG[2]).toBe(lukisPaip(contoh));
    expect(SVG[1]).toContain(`viewBox="0 0 ${PAPAN.lebar} ${PAPAN.tinggi}"`);
  });

  test('the made-up numbers are labelled as an example, in the note and in the picture label', () => {
    expect(PARTIAL).toContain('<figcaption data-kira-nota>Contoh sahaja, bukan data pelanggan.</figcaption>');
    expect(SVG[1]).toContain(`aria-label="Contoh. ${sebutPaip(contoh)}"`);
  });

  test('outside the picture there is no digit', () => {
    expect(PARTIAL.replace(SVG[0], '').replace(/<[^>]*>/g, ' ')).not.toMatch(/\d/);
  });

  test('the form and the result start hidden, and the block makes no claim', () => {
    expect(PARTIAL).toMatch(/<form class="kira-isian" data-kira-borang hidden>/);
    expect(PARTIAL).toMatch(/data-kira-hasil data-plane="night" aria-live="polite" hidden>/);
    expect(PARTIAL).not.toContain('data-claim');
  });
});

describe('kira.js: enhancement in a DOM', () => {
  function halaman() {
    const window = new Window();
    const { document } = window;
    document.body.innerHTML = `<main><section class="hero">${PARTIAL.replace('{{site.businessEmail}}', 'akmal@example.test')}</section></main>`;
    return { window, document, blok: enhanceKira(document) };
  }
  const taip = (ctx, nama, nilai) => {
    const input = ctx.document.querySelector(`input[name="${nama}"]`);
    input.value = nilai;
    input.dispatchEvent(new ctx.window.Event('input', { bubbles: true }));
  };
  const teks = (ctx, kunci) => ctx.document.querySelector(`[data-k="${kunci}"]`).textContent;
  const nota = (ctx) => ctx.document.querySelector('[data-kira-nota]').textContent;
  const label = (ctx) => ctx.document.querySelector('[data-kira-paip]').getAttribute('aria-label');
  const nombor2 = (ctx) => [...ctx.document.querySelectorAll('[data-kira-paip] .paip__n')].map((t) => t.textContent);

  test('shows the form and the result, once, with the example still labelled', () => {
    const ctx = halaman();
    expect(ctx.blok).not.toBe(null);
    expect(ctx.document.querySelector('[data-kira-borang]').hidden).toBe(false);
    expect(ctx.document.querySelector('[data-kira-hasil]').hidden).toBe(false);
    expect(teks(ctx, 'tajuk')).toBe('Giliran anda.');
    expect(nota(ctx)).toBe('Contoh sahaja, bukan data pelanggan.');
    expect(enhanceKira(ctx.document)).toBe(null);
  });

  test('typing two numbers redraws the pipe with them and says whose they are', () => {
    const ctx = halaman();
    taip(ctx, 'chat', '80');
    taip(ctx, 'dibalas', '50');
    expect(teks(ctx, 'tajuk')).toBe('30 chat tak dibalas.');
    expect(nombor2(ctx).sort()).toEqual(['30', '50', '80']);
    expect(nota(ctx)).toBe('Rajah ini ikut nombor yang anda isi.');
    expect(label(ctx)).toBe('Paip bocor: chat masuk 80, dibalas 50. Bocor paling besar: 30 chat tak dibalas.');
    expect(ctx.document.querySelector('[data-kira-bawa]').hidden).toBe(false);
  });

  test('"Guna contoh" fills the fields, keeps the label, and the email link carries the summary', () => {
    const ctx = halaman();
    ctx.document.querySelector('[data-action="kira-contoh"]').click();
    expect(ctx.document.querySelector('input[name="datang"]').value).toBe('9');
    expect(teks(ctx, 'ringkas')).toBe('Dari 96 chat, 9 datang. Kos setiap chat: RM15.63. Kos setiap orang yang datang: RM167.');
    expect(nota(ctx)).toBe('Contoh sahaja, bukan data pelanggan.');
    expect(label(ctx)).toMatch(/^Contoh\. /);
    const href = ctx.document.querySelector('[data-kira-emel]').getAttribute('href');
    expect(href.startsWith('mailto:akmal@example.test?subject=')).toBe(true);
    expect(decodeURIComponent(href.split('&body=')[1])).toBe(teks(ctx, 'ringkasan'));
  });

  test('a mistake says what to check and keeps the pipe as it was', () => {
    const ctx = halaman();
    taip(ctx, 'chat', '96');
    taip(ctx, 'dibalas', '51');
    const sebelum = ctx.document.querySelector('[data-kira-paip]').innerHTML;
    taip(ctx, 'book', '900');
    expect(teks(ctx, 'tajuk')).toBe('Semak nombor.');
    expect(teks(ctx, 'ayat')).toContain('Semak dua nombor itu.');
    expect(ctx.document.querySelector('[data-kira-paip]').innerHTML).toBe(sebelum);
    expect(ctx.document.querySelector('[data-kira-bawa]').hidden).toBe(true);
  });

  test('"Kosongkan" returns to the labelled example', () => {
    const ctx = halaman();
    taip(ctx, 'chat', '80');
    taip(ctx, 'dibalas', '50');
    ctx.document.querySelector('[data-action="kira-kosong"]').click();
    expect(teks(ctx, 'tajuk')).toBe('Giliran anda.');
    expect(nombor2(ctx)).toContain('96');
    expect(nota(ctx)).toBe('Contoh sahaja, bukan data pelanggan.');
    expect(ctx.document.querySelector('[data-kira-emel]').getAttribute('href')).toBe('mailto:akmal@example.test');
  });
});
