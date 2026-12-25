// The two tables on the home page (index.html, src/meja.js).
//
// What these tests hold:
//   - the drawing: the outline and the tapes have the size of the left table's
//     long edge, and the move in src/ukur-pages.css puts the left outline on
//     the right table's corners, so "same length" is shown, not only said;
//   - the enhancement: answer, reply, look again, with focus kept on a button.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { beforeEach, describe, expect, test } from 'vitest';
import { Window } from 'happy-dom';

import { JAWAPAN, enhanceMeja } from '../src/meja.js';

const baca = (path) => readFileSync(resolve(import.meta.dirname, '..', path), 'utf8');
const RAJAH = /<figure class="meja"[\s\S]*?<\/figure>/.exec(baca('index.html'))[0];
const CSS = baca('src/ukur-pages.css');

// Far corners of the right table's top, measured from the lime pixels of
// public/img/ukur/meja-2061.webp, in viewBox units.
const BUCU_KANAN = { atas: [851, 120], tepi: [955, 302.5] };
const jarak = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);

describe('the drawing', () => {
  const [, w, h] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(RAJAH).map(Number);
  const sudut = /points="([^"]+)"/.exec(RAJAH)[1].split(' ').map((p) => p.split(',').map(Number));

  test('the tapes are as long as the left table', () => {
    const panjang = jarak(sudut[0], sudut[1]);
    const pita = [...RAJAH.matchAll(/<rect width="(\d+)"/g)].map((m) => Number(m[1]));
    expect(pita).toHaveLength(2);
    for (const p of pita) expect(Math.abs(p - panjang)).toBeLessThan(1);
  });

  test('the outline keeps its size and lands on the right table', () => {
    expect(jarak(sudut[0], sudut[1])).toBeCloseTo(jarak(sudut[2], sudut[3]), 0);
    expect(jarak(sudut[1], sudut[2])).toBeCloseTo(jarak(sudut[3], sudut[0]), 0);
    const gerak = /translate\(([\d.]+)%, ([\d.]+)%\) rotate\(([\d.]+)deg\)/.exec(CSS);
    expect(gerak).not.toBeNull();
    expect(CSS).not.toMatch(/\.meja__garis[^}]*scale/);

    const asal = /transform-origin: ([\d.]+)% ([\d.]+)%/.exec(CSS);
    const [ox, oy] = [(Number(asal[1]) / 100) * w, (Number(asal[2]) / 100) * h];
    const [tx, ty] = [(Number(gerak[1]) / 100) * w, (Number(gerak[2]) / 100) * h];
    const a = (Number(gerak[3]) * Math.PI) / 180;
    const pindah = sudut.map(([x, y]) => [
      ox + tx + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a),
      oy + ty + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a),
    ]);
    expect(jarak(pindah[1], BUCU_KANAN.atas)).toBeLessThan(4);
    expect(jarak(pindah[2], BUCU_KANAN.tepi)).toBeLessThan(4);
  });
});

describe('enhanceMeja', () => {
  let document;
  beforeEach(() => {
    document = new Window().document;
    document.body.innerHTML = RAJAH;
  });
  const butang = (nama) => [...document.querySelectorAll(`[data-action="${nama}"]`)];

  test('without the script the buttons stay hidden and the answer is in a noscript', () => {
    expect(document.querySelector('[data-meja-pilih]').hidden).toBe(true);
    expect(RAJAH).toMatch(/<noscript><p>Sama panjang, sama lebar\./);
  });

  test('shows the two answers and no reply at first', () => {
    enhanceMeja(document);
    expect(document.querySelector('[data-meja-pilih]').hidden).toBe(false);
    expect(butang('meja-jawab').map((b) => b.hidden)).toEqual([false, false]);
    expect(butang('meja-ulang')[0].hidden).toBe(true);
    expect(document.querySelector('[data-meja-jawab]').textContent).toBe('');
  });

  test('either answer gives the same reply, and "Tengok lagi" starts again', () => {
    const rajah = enhanceMeja(document);
    for (const pilihan of [0, 1]) {
      butang('meja-jawab')[pilihan].click();
      expect(rajah.hasAttribute('data-terjawab')).toBe(true);
      expect(document.querySelector('[data-meja-jawab]').textContent).toBe(JAWAPAN);
      expect(butang('meja-jawab').every((b) => b.hidden)).toBe(true);
      expect(document.activeElement).toBe(butang('meja-ulang')[0]);

      butang('meja-ulang')[0].click();
      expect(rajah.hasAttribute('data-terjawab')).toBe(false);
      expect(document.querySelector('[data-meja-jawab]').textContent).toBe('');
      expect(document.activeElement).toBe(butang('meja-jawab')[0]);
    }
  });

  test('runs once, and does nothing on a page without the tables', () => {
    enhanceMeja(document);
    expect(enhanceMeja(document)).toBeNull();
    document.body.innerHTML = '<p>x</p>';
    expect(enhanceMeja(document)).toBeNull();
  });
});
