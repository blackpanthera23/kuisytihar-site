// Kira kebocoran (booking page; partials/kira.html). Progressive enhancement:
// the page already shows the pipe with an example. This script shows the form
// and the result, reads the visitor's numbers and redraws the pipe from them.
// src/site.js loads it only when the block is on the page.
//
// Choices stated here:
//   - Nothing is sent anywhere: no fetch, no storage. The numbers live in the
//     form fields only.
//   - All arithmetic is in src/kira-core.js and the drawing in
//     src/kira-paip.js (both pure, tested). This file only reads fields and
//     writes text, attributes and the drawing.
//   - On a typing mistake (a letter, a later number larger than an earlier
//     one) the pipe keeps its last state and the result says what to check.
//   - The note under the pipe says whose numbers it shows, so the example is
//     never mistaken for the visitor's own or for a client's.
//   - The email link gets the summary as its subject and body, so a visitor
//     can bring the numbers to the session without retyping them.
import { CONTOH, TAHAP, kira, nombor } from './kira-core.js';
import { lukisPaip, sebutPaip } from './kira-paip.js';

const MEDAN = ['belanja', ...TAHAP.map((tahap) => tahap.id)];
const TAJUK_EMEL = 'Ringkasan kira kebocoran';
const NOTA_CONTOH = 'Contoh sahaja, bukan data pelanggan.';
const NOTA_ANDA = 'Rajah ini ikut nombor yang anda isi.';

export function enhanceKira(root = document) {
  const blok = root.querySelector('[data-kira]');
  if (!blok || blok.hasAttribute('data-kira-enhanced')) return null;
  const borang = blok.querySelector('[data-kira-borang]');
  const hasil = blok.querySelector('[data-kira-hasil]');
  if (!borang || !hasil) return null;

  const doc = blok.ownerDocument;
  const medan = Object.fromEntries(MEDAN.map((nama) => [nama, borang.querySelector(`input[name="${nama}"]`)]));
  const paip = blok.querySelector('[data-kira-paip]');
  const nota = blok.querySelector('[data-kira-nota]');
  const contoh = kira(Object.fromEntries(TAHAP.map((tahap) => [tahap.id, CONTOH[tahap.id]])));
  const bawa = blok.querySelector('[data-kira-bawa]');
  const emel = blok.querySelector('[data-kira-emel]');
  const alamat = emel ? (emel.getAttribute('href') ?? '').split('?')[0] : '';
  const tulis = (kunci, teks) => {
    const sasaran = hasil.querySelector(`[data-k="${kunci}"]`);
    if (sasaran) sasaran.textContent = teks;
    return sasaran;
  };

  // `k` is a result of kira(). The example numbers stay labelled as an example
  // when the visitor fills the form with "Guna contoh".
  function rajah(k, iniContoh) {
    if (paip) {
      paip.innerHTML = lukisPaip(k);
      paip.setAttribute('aria-label', `${iniContoh ? 'Contoh. ' : ''}${sebutPaip(k)}`);
    }
    if (nota) nota.textContent = iniContoh ? NOTA_CONTOH : NOTA_ANDA;
  }

  function lukis() {
    const nilai = {};
    for (const tahap of TAHAP) {
      const n = nombor(medan[tahap.id]?.value);
      if (n !== null) nilai[tahap.id] = n;
    }
    const k = kira(nilai, nombor(medan.belanja?.value));
    const siap = k.status === 'kira';
    const samaContoh = TAHAP.every((tahap) => nilai[tahap.id] === CONTOH[tahap.id]);
    if (siap) rajah(k, samaContoh);
    else if (k.status === 'mula') rajah(contoh, true);

    if (siap) {
      tulis('tajuk', k.tajuk);
      tulis('ayat', k.ayat);
      tulis('ringkas', [k.ringkas, ...k.kos].join(' '));
    } else if (k.status === 'mula') {
      tulis('tajuk', 'Giliran anda.');
      tulis('ayat', 'Isi sekurang-kurangnya dua nombor untuk nampak bocor anda sendiri.');
      tulis('ringkas', '');
    } else {
      tulis('tajuk', 'Semak nombor.');
      tulis('ayat', k.mesej);
      tulis('ringkas', '');
    }

    const senarai = hasil.querySelector('[data-k="pecahan"]');
    if (senarai) {
      senarai.replaceChildren();
      const baris = siap ? [...k.pecahan.map((p) => [p.teks, p.besar]), [k.sampaiTeks, false]] : [];
      for (const [teks, besar] of baris) {
        const li = doc.createElement('li');
        li.textContent = teks;
        if (besar) li.setAttribute('data-besar', '');
        senarai.append(li);
      }
    }
    tulis('belum', siap && k.belum.length ? `Belum diukur: ${k.belum.join(', ')}.` : '');
    tulis('ringkasan', siap ? k.ringkasan : '');
    tulis('disalin', '');
    if (bawa) bawa.hidden = !siap;
    if (emel) {
      const ekor = siap ? `?subject=${encodeURIComponent(TAJUK_EMEL)}&body=${encodeURIComponent(k.ringkasan)}` : '';
      emel.setAttribute('href', `${alamat}${ekor}`);
    }
    return k;
  }

  const isi = (nilai) => {
    for (const nama of MEDAN) if (medan[nama]) medan[nama].value = nilai[nama] === undefined ? '' : String(nilai[nama]);
    lukis();
  };

  borang.addEventListener('input', lukis);
  borang.addEventListener('submit', (event) => event.preventDefault());
  blok.querySelector('[data-action="kira-contoh"]')?.addEventListener('click', () => isi(CONTOH));
  blok.querySelector('[data-action="kira-kosong"]')?.addEventListener('click', () => isi({}));
  blok.querySelector('[data-action="kira-salin"]')?.addEventListener('click', () => {
    const teks = hasil.querySelector('[data-k="ringkasan"]')?.textContent ?? '';
    const gagal = () => tulis('disalin', 'Pilih teks di atas dan salin.');
    const klip = doc.defaultView?.navigator?.clipboard;
    if (!klip?.writeText) {
      gagal();
      return;
    }
    klip.writeText(teks).then(() => tulis('disalin', 'Disalin.'), gagal);
  });

  borang.hidden = false;
  hasil.hidden = false;
  blok.setAttribute('data-kira-enhanced', '');
  lukis();
  return blok;
}
