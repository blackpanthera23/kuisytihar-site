// Entry for /semak: style Satah Ukur and the website check.
//
// The address goes to the Worker in workers/semak/ in the body of a POST. A
// result is shared as /semak#kedai.com: browsers keep the part after "#" to
// themselves, so the address reaches no server log through a URL. Everything
// from the checked site is set as text, never as HTML.
import './ukur.css';
import './semak.css';
import './site.js';

export const ENDPOINT = import.meta.env?.DEV ? 'http://127.0.0.1:8799/' : 'https://semak.kuisytihar.com/';
export const TIMEOUT_MS = 20_000;
const TANDA = { ada: 'Ada', baiki: 'Baiki', taksure: 'Tak pasti' };

function buat(tag, { teks, kelas } = {}, ...anak) {
  const node = document.createElement(tag);
  if (teks !== undefined) node.textContent = teks;
  if (kelas) node.className = kelas;
  node.append(...anak);
  return node;
}

const senaraiBaiki = (items) => buat('ol', {}, ...items.map((item) => {
  const isi = buat('div', {}, buat('strong', { teks: item.nama }));
  if (item.buat) isi.append(buat('span', { teks: item.buat }));
  return buat('li', {}, isi);
}));

export function lukis(data, root = document) {
  const $ = (name) => root.querySelector(`[data-h="${name}"]`);
  $('url').textContent = data.url;
  const n = data.baiki.length;
  const blok = buat('span', { kelas: 'blok' }, buat('span', { teks: n === 0 ? 'Tiada yang perlu dibaiki' : `${n} benda nak dibaiki` }));
  // A long name breaks at its dots, not inside a word.
  const nama = data.host.split('.').flatMap((part, i) => (i === 0 ? [part] : [document.createElement('wbr'), `.${part}`]));
  $('host').replaceChildren(...nama, ' ', blok);

  const dulu = $('dulu');
  dulu.replaceChildren();
  if (data.kosong) dulu.append(buat('p', { teks: 'Page ini dilukis oleh JavaScript, jadi alat ini cuma nampak sebahagian. Banyak jawapan di bawah ialah "Tak pasti".' }));
  if (n === 0) dulu.append(buat('p', { kelas: 'lead', teks: data.kosong ? 'Tiada masalah yang boleh disahkan dari luar.' : 'Benda asas dah ada. Sekarang tengok ayat dan offer anda sendiri.' }));
  else {
    dulu.append(buat('p', { kelas: 'lead', teks: n === 1 ? 'Mula dengan yang ini:' : 'Ikut susunan ini, yang paling dekat dengan sale dulu:' }), senaraiBaiki(data.baiki.slice(0, 3)));
    if (n > 3) dulu.append(buat('details', {}, buat('summary', { teks: `Lagi ${n - 3} untuk dibaiki` }), senaraiBaiki(data.baiki.slice(3))));
  }

  $('g-alamat').textContent = data.host;
  for (const [key, value, kosong] of [['g-tajuk', data.google.tajuk, 'Tiada tajuk'], ['g-ayat', data.google.ayat, 'Tiada ayat. Google pilih sendiri dari page anda.']]) {
    $(key).textContent = value || kosong;
    $(key).classList.toggle('tiada', !value);
  }

  $('bahagian').replaceChildren(...data.bahagian.map((b) => buat('li', {},
    buat('h3', { teks: b.nama }),
    buat('ul', {}, ...b.baris.map((r) => buat('li', {},
      buat('div', { kelas: `tanda tanda--${r.status}` }, buat('span', { teks: TANDA[r.status] })),
      buat('div', { kelas: 'perkara' }, buat('strong', { teks: r.nama }), buat('p', { teks: r.kata })))))) ));
}

// The Worker's answer, or { ralat } with a sentence for the visitor.
export async function tanya(alamat, { fetchImpl = globalThis.fetch, timeout = TIMEOUT_MS } = {}) {
  try {
    const response = await fetchImpl(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ alamat }),
      credentials: 'omit',
      referrerPolicy: 'origin',
      signal: AbortSignal.timeout(timeout),
    });
    const data = await response.json();
    if (data?.ralat || Array.isArray(data?.bahagian)) return data;
  } catch {
    // offline, blocked, too slow, or not JSON: one sentence covers them all
  }
  return { ralat: 'Semakan tak dapat dijalankan sekarang. Cuba lagi sekejap.' };
}

// "#kedai.com" -> "kedai.com". The page's own anchors have no dot.
export function alamatDariHash(hash) {
  let text;
  try {
    text = decodeURIComponent(hash.replace(/^#/, ''));
  } catch {
    return null;
  }
  return /^[^\s/]+\.[^\s/]+$/.test(text) ? text : null;
}

export function hidupkan(root = document, { ask = tanya } = {}) {
  const borang = root.querySelector('[data-borang]');
  if (!borang) return;
  const input = borang.querySelector('input');
  const butang = root.querySelector('[data-hantar]');
  const ralat = root.querySelector('[data-ralat]');
  const hasil = root.querySelector('[data-hasil]');
  const belum = root.querySelector('[data-belum]');
  let giliran = 0;

  const tunjuk = (ada) => {
    hasil.hidden = !ada;
    belum.hidden = ada;
  };
  const sibuk = (ya) => {
    butang.textContent = ya ? 'Sedang membaca...' : 'Semak website';
    if (ya) butang.setAttribute('aria-disabled', 'true');
    else butang.removeAttribute('aria-disabled');
  };

  async function semak(alamat, { simpan }) {
    const saya = (giliran += 1);
    ralat.textContent = '';
    input.removeAttribute('aria-invalid');
    sibuk(true);
    const data = await ask(alamat);
    if (saya !== giliran) return; // a newer search has started
    sibuk(false);
    if (data.ralat) {
      ralat.textContent = data.ralat;
      input.setAttribute('aria-invalid', 'true');
      tunjuk(false);
      input.focus();
      return;
    }
    if (simpan) history.pushState(null, '', `#${data.host}`);
    lukis(data, root);
    tunjuk(true);
    const tajuk = root.querySelector('[data-h="host"]');
    tajuk.focus({ preventScroll: true });
    tajuk.closest('section').scrollIntoView({ behavior: 'instant' });
  }

  function dariHash() {
    const alamat = alamatDariHash(location.hash);
    if (alamat) {
      input.value = alamat;
      semak(alamat, { simpan: false });
    } else if (location.hash === '') {
      giliran += 1;
      sibuk(false);
      tunjuk(false);
    }
  }

  borang.addEventListener('submit', (event) => {
    event.preventDefault();
    if (butang.getAttribute('aria-disabled') !== 'true') semak(input.value, { simpan: true });
  });
  addEventListener('popstate', dariHash);
  butang.disabled = false;
  dariHash();
}

hidupkan();
