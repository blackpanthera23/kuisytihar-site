// Kira lubang (partials/kira.html, src/kira-core.js, src/kira.js).
//
// What these tests hold:
//   - the arithmetic: seeds always add up, people are never lost or invented,
//     the marked hole is the one with the largest loss (properties);
//   - the wording for the example a visitor gets from "Guna contoh";
//   - the static example in partials/kira.html agrees with src/kira-slots.js
//     and MULA, so the picture without JavaScript and the script cannot drift;
//   - the enhancement in a DOM: the form appears, typing moves the result.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect } from 'vitest';
import { test, fc } from '@fast-check/vitest';
import { Window } from 'happy-dom';

import { BIJI, CONTOH, MULA, TAHAP, bahagi, kira, nombor, susun } from '../src/kira-core.js';
import { GEO, SLOTS } from '../src/kira-slots.js';
import { enhanceKira, rupaBiji, tempatBiji } from '../src/kira.js';

const PARTIAL = readFileSync(resolve(import.meta.dirname, '../partials/kira.html'), 'utf8');
const LUBANG = [4, 5, 6, 7, 'rumah'];
const jumlah = (senarai) => senarai.reduce((a, b) => a + b, 0);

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
  test.prop([funnel])('each row always holds 36 seeds, and a hole has seeds exactly when it has people', (nilai) => {
    const k = kira(nilai);
    expect(k.status).toBe('kira');
    expect(jumlah(LUBANG.map((h) => k.biji[h]))).toBe(BIJI);
    for (const h of LUBANG) expect(k.biji[h] > 0).toBe(k.orang[h] > 0);
  });

  test.prop([funnel])('nobody is lost or invented: the holes add up to the first number given', (nilai) => {
    const k = kira(nilai);
    expect(jumlah(LUBANG.map((h) => k.orang[h]))).toBe(k.asas);
  });

  test.prop([funnel])('the marked hole has the largest loss, and never is the hole where the survivors sit', (nilai) => {
    const k = kira(nilai);
    const hilang = [4, 5, 6, 7].filter((h) => h !== k.hidup);
    const terbesar = Math.max(...hilang.map((h) => k.orang[h]));
    if (terbesar === 0) expect(k.mati).toBe(null);
    else {
      expect(k.mati).not.toBe(k.hidup);
      expect(k.orang[k.mati]).toBe(terbesar);
    }
  });

  test.prop([funnel])('every seed lands in a slot that exists on the board', (nilai) => {
    const k = kira(nilai);
    for (const baris of ['t', 'b']) {
      const letak = susun(k.biji, baris);
      expect(letak).toHaveLength(BIJI);
      for (const z of letak) expect(SLOTS[z.kunci][z.slot]).toBeDefined();
    }
  });

  test.prop([fc.array(fc.integer({ min: 0, max: 100000 }), { minLength: 1, maxLength: 6 })])(
    'bahagi() shares the seeds out fully and gives every non-zero amount at least one',
    (amaun) => {
      const keluar = bahagi(amaun);
      if (jumlah(amaun) === 0) expect(jumlah(keluar)).toBe(0);
      else expect(jumlah(keluar)).toBe(BIJI);
      amaun.forEach((a, i) => expect(keluar[i] > 0).toBe(a > 0));
    },
  );

  test.prop([fc.integer({ min: 0, max: 3 }), fc.integer({ min: 1, max: 5000 }), fc.integer({ min: 1, max: 5000 })])(
    'a later stage larger than the one before it is refused, not drawn',
    (i, asas, lebih) => {
      const k = kira({ [TAHAP[i].id]: asas, [TAHAP[i + 1].id]: asas + lebih });
      expect(k.status).toBe('ralat');
      expect(k.mesej).toContain(TAHAP[i + 1].nama);
    },
  );

  test('fewer than two numbers shows the example, and letters are refused', () => {
    expect(kira({}).status).toBe('mula');
    expect(kira({ chat: 40 }).biji).toEqual(MULA);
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
    const { belanja, ...nilai } = CONTOH;
    const k = kira(nilai, belanja);
    expect(k.tajuk).toBe('Lubang 4.');
    expect(k.ayat).toBe('45 chat tak dibalas.');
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

  test('a blank stage is named as not measured, and the loss is not pinned on one hole', () => {
    const k = kira({ chat: 240, book: 30, datang: 21 });
    expect(k.tajuk).toBe('Lubang 4 hingga 6.');
    expect(k.ayat).toBe('210 orang hilang di antara lubang 4 dan 6.');
    expect(k.nota).toContain('belum diukur');
    expect(k.belum).toEqual(['dibalas', 'masih menjawab']);
  });

  test('no outside benchmark: with no spend given there is no cost line', () => {
    expect(kira({ chat: 96, datang: 9 }).kos).toEqual([]);
  });
});

describe('partials/kira.html: the picture without JavaScript', () => {
  const corak = /<span class="kira-biji" data-baris="([tb])" data-v="(\d)" style="transform: translate\(([\d.]+)cqw, ([\d.]+)cqw\); z-index: (\d+)"><\/span>/g;
  const statik = [...PARTIAL.matchAll(corak)].map((m) => ({ baris: m[1], v: Number(m[2]), x: Number(m[3]), y: Number(m[4]), z: Number(m[5]) }));

  test('36 seeds in each row', () => {
    expect(statik.filter((s) => s.baris === 't')).toHaveLength(BIJI);
    expect(statik.filter((s) => s.baris === 'b')).toHaveLength(BIJI);
  });

  test('the static seeds sit where the script would put the example', () => {
    ['t', 'b'].forEach((baris, r) => {
      const dalamFail = statik.filter((s) => s.baris === baris);
      susun(MULA, baris).forEach((letak, i) => {
        const slot = SLOTS[letak.kunci][letak.slot];
        const [, x, y] = tempatBiji(slot).match(/translate\(([\d.]+)cqw, ([\d.]+)cqw\)/);
        expect(dalamFail[i].x).toBeCloseTo(Number(x), 2);
        expect(dalamFail[i].y).toBeCloseTo(Number(y), 2);
        expect(dalamFail[i].z).toBe(slot[2]);
        expect(dalamFail[i].v).toBe(rupaBiji(i, r, letak.lubang === 4));
      });
    });
  });

  test('no digit in the visible text, so the claims audit has nothing to warn about', () => {
    const teks = PARTIAL.replace(/\{\{!--[\s\S]*?--\}\}/g, '').replace(/<[^>]*>/g, ' ');
    expect(teks).not.toMatch(/\d/);
  });

  test('the form and the result start hidden, and the block makes no claim', () => {
    expect(PARTIAL).toMatch(/<form class="kira-isian" data-kira-borang hidden>/);
    expect(PARTIAL).toMatch(/data-kira-hasil data-plane="night" aria-live="polite" hidden>/);
    expect(PARTIAL.replace(/\{\{!--[\s\S]*?--\}\}/g, '')).not.toContain('data-claim');
  });
});

describe('kira.js: enhancement in a DOM', () => {
  function halaman() {
    const window = new Window();
    const { document } = window;
    const html = PARTIAL.replace(/\{\{!--[\s\S]*?--\}\}/g, '').replace('{{site.businessEmail}}', 'akmal@example.test');
    document.body.innerHTML = `<main><section class="hero">${html}</section></main>`;
    return { window, document, blok: enhanceKira(document) };
  }
  const taip = (ctx, nama, nilai) => {
    const input = ctx.document.querySelector(`input[name="${nama}"]`);
    input.value = nilai;
    input.dispatchEvent(new ctx.window.Event('input', { bubbles: true }));
  };
  const teks = (ctx, kunci) => ctx.document.querySelector(`[data-k="${kunci}"]`).textContent;

  test('shows the form and the result, once', () => {
    const ctx = halaman();
    expect(ctx.blok).not.toBe(null);
    expect(ctx.document.querySelector('[data-kira-borang]').hidden).toBe(false);
    expect(ctx.document.querySelector('[data-kira-hasil]').hidden).toBe(false);
    expect(teks(ctx, 'tajuk')).toBe('Contoh papan.');
    expect(enhanceKira(ctx.document)).toBe(null);
  });

  test('typing two numbers names the hole and marks its label', () => {
    const ctx = halaman();
    taip(ctx, 'chat', '96');
    taip(ctx, 'dibalas', '51');
    expect(teks(ctx, 'tajuk')).toBe('Lubang 4.');
    expect(teks(ctx, 'ayat')).toBe('45 chat tak dibalas.');
    const label = [...ctx.document.querySelectorAll('.kira-lubang > li')];
    expect(label.map((li) => li.hasAttribute('data-mati'))).toEqual([false, false, false, true, false, false, false]);
    expect(ctx.document.querySelector('[data-kira-bawa]').hidden).toBe(false);
  });

  test('"Guna contoh" fills the fields; the email link carries the summary', () => {
    const ctx = halaman();
    ctx.document.querySelector('[data-action="kira-contoh"]').click();
    expect(ctx.document.querySelector('input[name="datang"]').value).toBe('9');
    expect(teks(ctx, 'ringkas')).toBe('Dari 96 chat, 9 datang. Kos setiap chat: RM15.63. Kos setiap orang yang datang: RM167.');
    const href = ctx.document.querySelector('[data-kira-emel]').getAttribute('href');
    expect(href.startsWith('mailto:akmal@example.test?subject=')).toBe(true);
    expect(decodeURIComponent(href.split('&body=')[1])).toBe(teks(ctx, 'ringkasan'));
  });

  test('a mistake says what to check and keeps the board as it was', () => {
    const ctx = halaman();
    taip(ctx, 'chat', '96');
    taip(ctx, 'dibalas', '51');
    const sebelum = [...ctx.document.querySelectorAll('.kira-biji')].map((el) => el.getAttribute('style'));
    taip(ctx, 'book', '900');
    expect(teks(ctx, 'tajuk')).toBe('Semak nombor.');
    expect(teks(ctx, 'ayat')).toContain('Semak dua nombor itu.');
    expect([...ctx.document.querySelectorAll('.kira-biji')].map((el) => el.getAttribute('style'))).toEqual(sebelum);
    expect(ctx.document.querySelector('[data-kira-bawa]').hidden).toBe(true);
  });

  test('"Kosongkan" returns to the example', () => {
    const ctx = halaman();
    ctx.document.querySelector('[data-action="kira-contoh"]').click();
    ctx.document.querySelector('[data-action="kira-kosong"]').click();
    expect(teks(ctx, 'tajuk')).toBe('Contoh papan.');
    expect(ctx.document.querySelector('[data-kira-emel]').getAttribute('href')).toBe('mailto:akmal@example.test');
  });

  test('the board geometry the script uses matches the stylesheet values', () => {
    expect(GEO).toEqual({ lebar: 1080, atas: 62, cx: 472, jarak: 119 });
  });
});
