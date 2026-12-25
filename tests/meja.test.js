// The measuring puzzle on the home page (index.html, src/meja.js).
//
// What these tests hold:
//   - the drawing: in each of the four pairs the outline of one piece, moved
//     by the transform in src/ukur-pages.css, lands on the other piece, and the
//     tapes have the size of what they measure. So "same size" is shown, not
//     only said;
//   - the page without JavaScript is the first pair of TEKA;
//   - the enhancement: answer, reply, next object, look again, with focus kept
//     on a button.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { beforeEach, describe, expect, test } from 'vitest';
import { Window } from 'happy-dom';

import { TEKA, enhanceMeja } from '../src/meja.js';

const akar = resolve(import.meta.dirname, '..');
const baca = (path) => readFileSync(resolve(akar, path), 'utf8');
const RAJAH = /<figure class="meja"[\s\S]*?<\/figure>/.exec(baca('index.html'))[0];
const CSS = baca('src/ukur-pages.css');
const papan = (id) => new RegExp(`<div class="meja__papan" data-teka="${id}"[\\s\\S]*?</svg>`).exec(RAJAH)[0];
const jarak = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);

const [LEBAR, TINGGI] = [1030.5, 586.5];
const pindah = (id) => {
  const nilai = new RegExp(`\\[data-teka="${id}"\\] \\.meja__garis \\{ transform: ([^;]+);`).exec(CSS)[1];
  const [, x, y] = /translate\((-?[\d.]+)%, (-?[\d.]+)%\)/.exec(nilai).map(Number);
  return { x: (x / 100) * LEBAR, y: (y / 100) * TINGGI, sudut: Number(/rotate\(([\d.]+)deg\)/.exec(nilai)?.[1] ?? 0) };
};
const kotak = (titik) => {
  const [xs, ys] = [titik.map((t) => t[0]), titik.map((t) => t[1])];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
const titikGaris = (id) => [...(/ d="([^"]+)"/.exec(papan(id))[1]).matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
const pita = (id) => [...papan(id).matchAll(/<rect width="([\d.]+)"/g)].map((m) => Number(m[1]));

test('every pair shares one frame, and its pictures exist', () => {
  for (const { id } of TEKA) {
    expect(papan(id)).toContain(`viewBox="0 0 ${LEBAR} ${TINGGI}"`);
    for (const lebar of [720, 1200, 2061]) {
      expect(papan(id)).toContain(`img/ukur/${id}-${lebar}.webp`);
      expect(existsSync(resolve(akar, `public/img/ukur/${id}-${lebar}.webp`))).toBe(true);
    }
  }
  expect(CSS).not.toMatch(/\.meja__garis[^}]*scale/);
});

describe('the tables', () => {
  const sudut = /points="([^"]+)"/.exec(papan('meja'))[1].split(' ').map((p) => p.split(',').map(Number));
  // Far corners of the right table's top, measured from the lime pixels of
  // public/img/ukur/meja-2061.webp, in viewBox units.
  const BUCU_KANAN = { atas: [851, 120], tepi: [955, 302.5] };

  test('two tapes have the long edge and two have the short edge', () => {
    const [p1, p2, l1, l2] = pita('meja');
    expect(pita('meja')).toHaveLength(4);
    for (const p of [p1, p2]) expect(Math.abs(p - jarak(sudut[0], sudut[1]))).toBeLessThan(1);
    for (const l of [l1, l2]) expect(Math.abs(l - jarak(sudut[1], sudut[2]))).toBeLessThan(1);
  });

  test('the outline keeps its size and lands on the right table', () => {
    expect(jarak(sudut[0], sudut[1])).toBeCloseTo(jarak(sudut[2], sudut[3]), 0);
    expect(jarak(sudut[1], sudut[2])).toBeCloseTo(jarak(sudut[3], sudut[0]), 0);
    const gerak = pindah('meja');
    const asal = /transform-origin: ([\d.]+)% ([\d.]+)%/.exec(CSS);
    const [ox, oy] = [(Number(asal[1]) / 100) * LEBAR, (Number(asal[2]) / 100) * TINGGI];
    const a = (gerak.sudut * Math.PI) / 180;
    const sampai = sudut.map(([x, y]) => [
      ox + gerak.x + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a),
      oy + gerak.y + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a),
    ]);
    expect(jarak(sampai[1], BUCU_KANAN.atas)).toBeLessThan(4);
    expect(jarak(sampai[2], BUCU_KANAN.tepi)).toBeLessThan(4);
  });
});

describe('the chairs, the bananas and the kuih', () => {
  // Boxes of the same lime part on both pieces, measured from the pixels of the
  // 2061 px pictures, in viewBox units: [left, top, right, bottom].
  const UKURAN = {
    kerusi: { asal: [95, 388, 269, 455.5], sasaran: [685, 131, 859, 198.5] },
    pisang: { asal: [107, 20, 876, 251], sasaran: [107, 240, 876, 471] },
    kuih: { asal: [183, 174, 407, 398], sasaran: [698, 174, 922, 398] },
  };

  test.each(Object.entries(UKURAN))('%s: same size, and the move goes from one to the other', (id, { asal, sasaran }) => {
    expect(sasaran[2] - sasaran[0]).toBeCloseTo(asal[2] - asal[0], 5);
    expect(sasaran[3] - sasaran[1]).toBeCloseTo(asal[3] - asal[1], 5);
    const gerak = pindah(id);
    expect(gerak.sudut).toBe(0);
    [gerak.x, gerak.y, gerak.x, gerak.y].forEach((d, i) => expect(Math.abs(asal[i] + d - sasaran[i])).toBeLessThan(1));
  });

  test('the outline goes round the piece that moves', () => {
    for (const id of ['pisang', 'kuih']) {
      const garis = kotak(titikGaris(id));
      const { asal } = UKURAN[id];
      expect(Math.abs(garis[0] - asal[0])).toBeLessThan(2);
      expect(Math.abs(garis[1] - asal[1])).toBeLessThan(2);
    }
  });

  test('the chair tapes are as tall as the chair, and the guide lines touch both ends', () => {
    const kerusi = kotak(titikGaris('kerusi'));
    expect(pita('kerusi')).toHaveLength(2);
    for (const p of pita('kerusi')) expect(Math.abs(p - (kerusi[3] - kerusi[1]))).toBeLessThan(1);

    const pisang = kotak(titikGaris('pisang'));
    const [, kiri, kanan] = /meja__had" d="M([\d.]+) 10V570M([\d.]+) 10V570"/.exec(papan('pisang')).map(Number);
    expect(Math.abs(kiri - pisang[0])).toBeLessThan(1);
    expect(Math.abs(kanan - pisang[2])).toBeLessThan(1);

    const kuih = kotak(titikGaris('kuih'));
    const [, atas, bawah] = /meja__had" d="M20 ([\d.]+)H1010M20 ([\d.]+)H1010"/.exec(papan('kuih')).map(Number);
    expect(Math.abs(atas - kuih[1])).toBeLessThan(1);
    expect(Math.abs(bawah - kuih[3])).toBeLessThan(1);
  });
});

describe('enhanceMeja', () => {
  let document;
  beforeEach(() => {
    document = new Window().document;
    document.body.innerHTML = RAJAH;
  });
  const butang = (nama) => [...document.querySelectorAll(`[data-action="${nama}"]`)];
  const teks = (nama) => document.querySelector(`[data-meja-${nama}]`).textContent;
  const nampak = () => [...document.querySelectorAll('[data-teka]')].filter((p) => !p.hidden).map((p) => p.dataset.teka);

  test('without the script the page shows the first pair, and its answer is in a noscript', () => {
    expect(document.querySelector('[data-meja-pilih]').hidden).toBe(true);
    expect(nampak()).toEqual([TEKA[0].id]);
    expect(teks('soal')).toBe(TEKA[0].soal);
    expect(butang('meja-jawab').map((b) => b.textContent)).toEqual(TEKA[0].pilihan);
    expect(RAJAH).toMatch(/<noscript><p>Sama panjang, sama lebar\./);
  });

  test('shows the two answers and no reply at first', () => {
    enhanceMeja(document);
    expect(document.querySelector('[data-meja-pilih]').hidden).toBe(false);
    expect(butang('meja-jawab').map((b) => b.hidden)).toEqual([false, false]);
    expect(butang('meja-ulang')[0].hidden).toBe(true);
    expect(butang('meja-lain')[0].hidden).toBe(true);
    expect(teks('jawab')).toBe('');
    expect(teks('kiraan')).toBe('Teka 1 dari 4');
  });

  test('either answer gives the same reply, and "Tengok lagi" asks the same pair again', () => {
    const rajah = enhanceMeja(document);
    for (const pilihan of [0, 1]) {
      butang('meja-jawab')[pilihan].click();
      expect(rajah.hasAttribute('data-terjawab')).toBe(true);
      expect(teks('jawab')).toBe(TEKA[0].jawapan);
      expect(butang('meja-jawab').every((b) => b.hidden)).toBe(true);
      expect(document.activeElement).toBe(butang('meja-lain')[0]);

      butang('meja-ulang')[0].click();
      expect(rajah.hasAttribute('data-terjawab')).toBe(false);
      expect(nampak()).toEqual([TEKA[0].id]);
      expect(teks('jawab')).toBe('');
      expect(document.activeElement).toBe(butang('meja-jawab')[0]);
    }
  });

  test('after an answer the next object comes, one at a time, and the last leads back to the first', () => {
    const rajah = enhanceMeja(document);
    TEKA.forEach((teka, i) => {
      expect(nampak()).toEqual([teka.id]);
      expect(teks('soal')).toBe(teka.soal);
      expect(teks('kiraan')).toBe(`Teka ${i + 1} dari ${TEKA.length}`);
      expect(butang('meja-jawab').map((b) => b.textContent)).toEqual(teka.pilihan);

      butang('meja-jawab')[1].click();
      expect(teks('jawab')).toBe(teka.jawapan);
      const seterusnya = TEKA[i + 1];
      expect(butang('meja-lain')[0].textContent).toBe(seterusnya ? `Cuba ${seterusnya.id}` : 'Mula semula');
      if (seterusnya) expect(document.querySelector(`[data-teka="${seterusnya.id}"] img`).getAttribute('loading')).toBe('eager');

      butang('meja-lain')[0].click();
      expect(rajah.hasAttribute('data-terjawab')).toBe(false);
      expect(document.activeElement).toBe(butang('meja-jawab')[0]);
    });
    expect(nampak()).toEqual([TEKA[0].id]);
  });

  test('runs once, and does nothing on a page without the puzzle', () => {
    enhanceMeja(document);
    expect(enhanceMeja(document)).toBeNull();
    document.body.innerHTML = '<p>x</p>';
    expect(enhanceMeja(document)).toBeNull();
  });
});
