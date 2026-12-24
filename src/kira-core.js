// Kira lubang: where did each chat stop? Pure functions, no DOM.
export const BIJI = 36;
export const TAHAP = [
  { id: 'chat', nama: 'chat', kos: 'chat', lubang: 3 },
  { id: 'dibalas', nama: 'dibalas', kos: 'chat yang dibalas', lubang: 4 },
  { id: 'menjawab', nama: 'masih menjawab', kos: 'lead yang masih menjawab', lubang: 5 },
  { id: 'book', nama: 'book', kos: 'book', lubang: 6 },
  { id: 'datang', nama: 'datang', kos: 'orang yang datang', lubang: 7 },
];
const HILANG = {
  4: (n) => `${n} chat tak dibalas.`,
  5: (n) => `${n} lead senyap selepas dibalas.`,
  6: (n) => `${n} lead tak jadi book.`,
  7: (n) => `${n} orang book tapi tak datang.`,
};
export const CONTOH = { chat: 96, dibalas: 51, menjawab: 32, book: 12, datang: 9, belanja: 1500 };
export const MULA = { 4: 20, 5: 8, 6: 4, 7: 2, rumah: 2 };

export function nombor(teks) {
  const t = String(teks ?? '').replace(/[\s,]/g, '');
  if (t === '') return null;
  if (!/^\d{1,9}$/.test(t)) return NaN;
  return Number(t);
}
export const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const rm = (x) => (x >= 100 ? fmt(x) : x.toFixed(2));

// Split `jumlah` seeds over the amounts, largest remainder, at least one seed
// for every amount above zero.
export function bahagi(amaun, jumlah = BIJI) {
  const total = amaun.reduce((a, b) => a + b, 0);
  if (total <= 0) return amaun.map(() => 0);
  const raw = amaun.map((a) => (a * jumlah) / total);
  const out = raw.map((r, i) => (amaun[i] > 0 ? Math.max(1, Math.floor(r)) : 0));
  let beza = jumlah - out.reduce((a, b) => a + b, 0);
  const ikut = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; beza > 0; k = (k + 1) % ikut.length) {
    const i = ikut[k][1];
    if (amaun[i] > 0) { out[i] += 1; beza -= 1; }
  }
  while (beza < 0) {
    const i = out.indexOf(Math.max(...out));
    out[i] -= 1; beza += 1;
  }
  return out;
}

export function kira(nilai = {}, belanja = null) {
  const v = TAHAP.map((t) => (nilai[t.id] === undefined ? null : nilai[t.id]));
  if (v.some((x) => Number.isNaN(x)) || Number.isNaN(belanja)) return { status: 'ralat', mesej: 'Guna angka sahaja, tanpa huruf atau titik.' };
  const isi = v.map((x, i) => (x === null ? -1 : i)).filter((i) => i >= 0);
  if (isi.length < 2) return { status: 'mula', biji: { ...MULA }, mati: 4 };
  if (v[isi[0]] === 0) return { status: 'ralat', mesej: `Nombor ${TAHAP[isi[0]].nama} mesti lebih daripada 0.` };
  for (let k = 1; k < isi.length; k += 1) {
    if (v[isi[k]] > v[isi[k - 1]]) {
      return { status: 'ralat', mesej: `Nombor ${TAHAP[isi[k]].nama} lebih besar daripada nombor ${TAHAP[isi[k - 1]].nama}. Semak dua nombor itu.` };
    }
  }
  const awal = isi[0];
  const akhir = isi[isi.length - 1];
  const orang = { 4: 0, 5: 0, 6: 0, 7: 0, rumah: 0 };
  const kabur = {};
  for (let k = 1; k < isi.length; k += 1) {
    const a = isi[k - 1];
    const b = isi[k];
    orang[TAHAP[b].lubang] = v[a] - v[b];
    if (b - a > 1) kabur[TAHAP[b].lubang] = [TAHAP[a + 1].lubang, TAHAP[b].lubang];
  }
  const hidup = akhir === 4 ? 'rumah' : TAHAP[akhir + 1].lubang; // where the survivors sit
  orang[hidup] = v[akhir];
  const kunci = [4, 5, 6, 7, 'rumah'];
  const bj = bahagi(kunci.map((k) => orang[k]));
  const biji = Object.fromEntries(kunci.map((k, i) => [k, bj[i]]));
  let mati = null;
  for (const h of [4, 5, 6, 7]) {
    if (h === hidup || orang[h] === 0) continue;
    if (mati === null || orang[h] > orang[mati]) mati = h;
  }
  const belum = TAHAP.filter((t, i) => v[i] === null).map((t) => t.nama);
  const pecahan = [4, 5, 6, 7].filter((h) => h !== hidup && orang[h] > 0).map((h) => ({
    lubang: kabur[h] ? `${kabur[h][0]} hingga ${kabur[h][1]}` : String(h),
    mati: h === mati,
    teks: kabur[h]
      ? `${fmt(orang[h])} orang hilang di antara lubang ${kabur[h][0]} dan ${kabur[h][1]}.`
      : HILANG[h](fmt(orang[h])),
  }));
  const hidupTeks = hidup === 'rumah'
    ? `${fmt(v[akhir])} datang.`
    : `${fmt(v[akhir])} ${TAHAP[akhir].nama}. Selepas itu belum diukur.`;
  let tajuk = 'Tiada yang hilang.';
  let ayat = 'Semua orang sampai ke lubang terakhir yang anda isi.';
  let nota = '';
  if (mati !== null) {
    tajuk = kabur[mati] ? `Lubang ${kabur[mati][0]} hingga ${kabur[mati][1]}.` : `Lubang ${mati}.`;
    ayat = pecahan.find((p) => p.mati).teks;
    if (kabur[mati]) nota = 'Belum tahu di lubang mana, sebab nombor di tengah belum diukur.';
  }
  const ringkas = `Dari ${fmt(v[awal])} ${TAHAP[awal].nama}, ${fmt(v[akhir])} ${TAHAP[akhir].nama}.`;
  const kos = [];
  if (belanja > 0) {
    kos.push(`Kos setiap ${TAHAP[awal].kos}: RM${rm(belanja / v[awal])}.`);
    if (v[akhir] > 0) kos.push(`Kos setiap ${TAHAP[akhir].kos}: RM${rm(belanja / v[akhir])}.`);
  }
  const senarai = TAHAP.map((t, i) => `${t.nama} ${v[i] === null ? 'belum diukur' : fmt(v[i])}`).join(', ');
  const ringkasan = `${senarai.charAt(0).toUpperCase()}${senarai.slice(1)}.${belanja > 0 ? ` Belanja iklan RM${fmt(belanja)}.` : ''}${mati !== null ? ` Paling ramai hilang: ${ayat.split('.')[0].toLowerCase()}.` : ''}`;
  return { status: 'kira', orang, biji, mati, hidup, hidupTeks, kabur, belum, pecahan, tajuk, ayat, nota, ringkas, kos, ringkasan, asas: v[awal], namaAsas: TAHAP[awal].nama, sampai: v[akhir], namaSampai: TAHAP[akhir].nama };
}

// One row of 36 seeds: which hole and which slot each seed takes.
export function susun(biji, baris) {
  const out = [];
  for (const k of [4, 5, 6, 7, 'rumah']) {
    for (let j = 0; j < biji[k]; j += 1) {
      out.push(k === 'rumah' ? { kunci: 'rumah', slot: j * 2 + (baris === 'b' ? 1 : 0), lubang: k } : { kunci: baris + k, slot: j, lubang: k });
    }
  }
  return out;
}
