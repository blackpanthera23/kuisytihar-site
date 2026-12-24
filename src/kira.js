// Kira lubang (booking page; partials/kira.html). Progressive enhancement: the
// page already shows the board with an example. This script shows the form
// and the result, reads the visitor's numbers and moves the seeds to the
// holes where people stopped. src/site.js loads it only when the block is on
// the page.
//
// Choices stated here:
//   - Nothing is sent anywhere: no fetch, no storage. The numbers live in the
//     form fields only.
//   - All arithmetic is in src/kira-core.js (pure, tested). This file only
//     reads fields and writes text, attributes and inline positions.
//   - On a typing mistake (a letter, a later number larger than an earlier
//     one) the board keeps its last state and the result says what to check.
//   - The email link gets the summary as its subject and body, so a visitor
//     can bring the numbers to the session without retyping them.
import { CONTOH, TAHAP, kira, nombor, susun } from './kira-core.js';
import { GEO, SLOTS } from './kira-slots.js';

const MEDAN = ['belanja', ...TAHAP.map((tahap) => tahap.id)];
const TAJUK_EMEL = 'Ringkasan kira lubang';
const UNIT = GEO.lebar / 100;
const SEPARUH = 59; // half the marker width, in board units
const peratus = (nilai) => `${((100 * nilai) / GEO.lebar).toFixed(3)}%`;

// The translate() for one slot. partials/kira.html holds the same values for
// the example; tests/kira.test.js compares the two.
export function tempatBiji(slot) {
  return `translate(${(slot[0] / UNIT).toFixed(3)}cqw, ${((slot[1] + GEO.atas) / UNIT).toFixed(3)}cqw)`;
}

// Which sprite a seed shows: 0 to 3 white, 4 to 7 brick, varied by position.
export function rupaBiji(indeks, baris, merah) {
  return (merah ? 4 : 0) + ((indeks * 7 + baris * 3) % 4);
}

export function enhanceKira(root = document) {
  const blok = root.querySelector('[data-kira]');
  if (!blok || blok.hasAttribute('data-kira-enhanced')) return null;
  const borang = blok.querySelector('[data-kira-borang]');
  const hasil = blok.querySelector('[data-kira-hasil]');
  if (!borang || !hasil) return null;

  const doc = blok.ownerDocument;
  const medan = Object.fromEntries(MEDAN.map((nama) => [nama, borang.querySelector(`input[name="${nama}"]`)]));
  const biji = ['t', 'b'].map((baris) => [...blok.querySelectorAll(`.kira-biji[data-baris="${baris}"]`)]);
  const label = [...blok.querySelectorAll('.kira-lubang > li')];
  const gelang = blok.querySelector('[data-kira-gelang]');
  const bawa = blok.querySelector('[data-kira-bawa]');
  const emel = blok.querySelector('[data-kira-emel]');
  const alamat = emel ? (emel.getAttribute('href') ?? '').split('?')[0] : '';
  const tulis = (kunci, teks) => {
    const sasaran = hasil.querySelector(`[data-k="${kunci}"]`);
    if (sasaran) sasaran.textContent = teks;
    return sasaran;
  };

  function papan(bahagian, mati, julat) {
    ['t', 'b'].forEach((baris, r) => {
      susun(bahagian, baris).forEach((letak, i) => {
        const el = biji[r][i];
        const slot = SLOTS[letak.kunci]?.[letak.slot];
        if (!el || !slot) return;
        el.style.transform = tempatBiji(slot);
        el.style.zIndex = String(slot[2]);
        el.setAttribute('data-v', String(rupaBiji(i, r, letak.lubang === mati)));
      });
    });
    label.forEach((li, i) => {
      li.toggleAttribute('data-mati', mati !== null && i + 1 >= julat[0] && i + 1 <= julat[1]);
    });
    if (!gelang) return;
    gelang.hidden = mati === null;
    if (mati === null) return;
    gelang.style.insetInlineStart = peratus(GEO.cx + (julat[0] - 4) * GEO.jarak - SEPARUH);
    gelang.style.inlineSize = peratus((julat[1] - julat[0]) * GEO.jarak + SEPARUH * 2);
  }

  function lukis() {
    const nilai = {};
    for (const tahap of TAHAP) {
      const n = nombor(medan[tahap.id]?.value);
      if (n !== null) nilai[tahap.id] = n;
    }
    const k = kira(nilai, nombor(medan.belanja?.value));
    const siap = k.status === 'kira';
    if (k.status !== 'ralat') {
      const julat = siap && k.mati !== null && k.kabur[k.mati] ? k.kabur[k.mati] : [k.mati, k.mati];
      papan(k.biji, k.mati, julat);
    }

    if (siap) {
      tulis('tajuk', k.tajuk);
      tulis('ayat', k.ayat);
      tulis('ringkas', [k.nota, k.ringkas, ...k.kos].filter(Boolean).join(' '));
    } else if (k.status === 'mula') {
      tulis('tajuk', 'Contoh papan.');
      tulis('ayat', 'Isi sekurang-kurangnya dua nombor, atau tekan Guna contoh.');
      tulis('ringkas', '');
    } else {
      tulis('tajuk', 'Semak nombor.');
      tulis('ayat', k.mesej);
      tulis('ringkas', '');
    }

    const senarai = hasil.querySelector('[data-k="pecahan"]');
    if (senarai) {
      senarai.replaceChildren();
      const baris = siap ? [...k.pecahan.map((p) => [`Lubang ${p.lubang}: ${p.teks}`, p.mati]), [`Rumah: ${k.hidupTeks}`, false]] : [];
      for (const [teks, mati] of baris) {
        const li = doc.createElement('li');
        li.textContent = teks;
        if (mati) li.setAttribute('data-mati', '');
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
