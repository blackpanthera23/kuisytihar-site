// The leaking pipe in "Kira kebocoran" (partials/kira.html). Pure: numbers in,
// SVG markup out, so the static example in the partial and the drawing the
// script makes come from one function (tests/kira.test.js compares them).
//
// How to read it: the black pipe is as wide as the number of people still
// there. Between two stages the people who stopped leave to the right and
// thin out into dots. Both use one scale, so a leak is exactly as thick as
// the width the pipe loses. The largest leak is brick.
import { fmt } from './kira-core.js';

export const PAPAN = { lebar: 640, tinggi: 660 };
const X = 172; // left edge of the pipe
const LEBAR = 150; // pipe width for the first number
const Y = 34; // first collar
const LANGKAH = 128; // from one collar to the next
const KOLAR = 16;
const HUJUNG = 462; // where the last dots of a leak sit
const JARAK = 10; // dot pitch
const JEJARI = 6.4; // dot radius next to the pipe: the dots touch
const TEKS = 478;

const b1 = (n) => String(Math.round(n * 10) / 10);
const selamat = (teks) => String(teks).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Dots of one leak: touching next to the pipe, smaller towards the right. Each
// column is one line of round, zero-length dashes, so all its dots share a size.
function titik(x0, y0, tebal) {
  const baris = Math.max(1, Math.round(tebal / JARAK));
  const jarakY = tebal / baris;
  const kecil = Math.min(1, tebal / JARAK / 0.8);
  let lajur = '';
  for (let cx = x0 + JARAK / 2; cx <= HUJUNG; cx += JARAK) {
    const r = JEJARI * kecil * (1 - ((cx - x0) / (HUJUNG - x0)) ** 1.3 * 0.82);
    lajur += `<path stroke-width="${b1(2 * r)}" d="M${b1(cx)} ${b1(y0 + jarakY / 2)}V${b1(y0 + tebal - jarakY / 2 + 0.2)}"/>`;
  }
  return `<g stroke-dasharray="0 ${jarakY.toFixed(3)}">${lajur}</g>`;
}

export function lukisPaip({ paip, bocor, besar }) {
  const skala = LEBAR / paip[0].n;
  const w = paip.map((p) => p.n * skala);
  const y = paip.map((_, i) => Y + i * LANGKAH);
  let keluar = '';
  bocor.forEach((b, i) => {
    if (b.n === 0) return;
    const tebal = b.n * skala;
    const atas = y[i + 1] - LANGKAH / 2 - Math.min(tebal, LANGKAH - 44) / 2;
    const tanda = i === besar ? ' data-besar' : '';
    const tengah = atas + tebal / 2;
    keluar += `<g class="paip__bocor"${tanda}>${titik(X + w[i + 1], atas, tebal)}<text class="paip__n" x="${TEKS}" y="${b1(tengah + 4)}">${fmt(b.n)}</text><text x="${TEKS}" y="${b1(tengah + 32)}">${selamat(b.label)}</text></g>`;
  });
  // The pipe narrows where each leak leaves it.
  let kanan = `M${X} ${y[0]}H${b1(X + w[0])}`;
  bocor.forEach((b, i) => {
    if (b.n === 0) return;
    const tebal = b.n * skala;
    const atas = y[i + 1] - LANGKAH / 2 - Math.min(tebal, LANGKAH - 44) / 2;
    kanan += `V${b1(atas)}H${b1(X + w[i + 1])}`;
  });
  const bawah = y[y.length - 1] + 56;
  const badan = `<path class="paip__badan" d="${kanan}V${bawah}H${X}Z"/>`;
  const kolar = paip.map((p, i) => `<rect class="paip__kolar" x="${X - 12}" y="${y[i]}" width="${b1(w[i] + 24)}" height="${KOLAR}"/><text class="paip__n" x="${X - 28}" y="${y[i] + 20}" text-anchor="end">${fmt(p.n)}</text><text x="${X - 28}" y="${y[i] + 48}" text-anchor="end">${selamat(p.label)}</text>`).join('');
  return `${keluar}${badan}${kolar}`;
}

// The same drawing in words, for the picture's label.
export function sebutPaip({ paip, bocor, besar }) {
  const tahap = paip.map((p) => `${p.label.toLowerCase()} ${fmt(p.n)}`).join(', ');
  return `Paip bocor: ${tahap}. ${besar === null ? 'Tiada yang bocor.' : `Bocor paling besar: ${bocor[besar].teks}`}`;
}
