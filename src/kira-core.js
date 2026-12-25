// Kira kebocoran: where did the leads stop? Pure functions, no DOM.
export const TAHAP = [
  { id: 'chat', nama: 'chat', label: 'Chat masuk', kos: 'chat' },
  { id: 'dibalas', nama: 'dibalas', label: 'Dibalas', kos: 'chat yang dibalas', bocor: 'tak dibalas', hilang: (n) => `${n} chat tak dibalas.` },
  { id: 'menjawab', nama: 'masih menjawab', label: 'Menjawab', kos: 'lead yang masih menjawab', bocor: 'terus senyap', hilang: (n) => `${n} lead senyap selepas dibalas.` },
  { id: 'book', nama: 'book', label: 'Book', kos: 'book', bocor: 'tak jadi book', hilang: (n) => `${n} lead tak jadi book.` },
  { id: 'datang', nama: 'datang', label: 'Datang', kos: 'orang yang datang', bocor: 'tak datang', hilang: (n) => `${n} orang book tapi tak datang.` },
];
// Made-up numbers, approved as an example by Akmal on 2026-12-24
// (acceptance/owner-decisions.md). They are never shown without "contoh".
export const CONTOH = { chat: 96, dibalas: 51, menjawab: 32, book: 12, datang: 9, belanja: 1500 };

export function nombor(teks) {
  const t = String(teks ?? '').replace(/[\s,]/g, '');
  if (t === '') return null;
  if (!/^\d{1,9}$/.test(t)) return NaN;
  return Number(t);
}
export const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const rm = (x) => (x >= 100 ? fmt(x) : x.toFixed(2));

export function kira(nilai = {}, belanja = null) {
  const v = TAHAP.map((t) => (nilai[t.id] === undefined ? null : nilai[t.id]));
  if (v.some((x) => Number.isNaN(x)) || Number.isNaN(belanja)) return { status: 'ralat', mesej: 'Guna angka sahaja, tanpa huruf atau titik.' };
  const isi = v.map((x, i) => (x === null ? -1 : i)).filter((i) => i >= 0);
  if (isi.length < 2) return { status: 'mula' };
  if (v[isi[0]] === 0) return { status: 'ralat', mesej: `Nombor ${TAHAP[isi[0]].nama} mesti lebih daripada 0.` };
  for (let k = 1; k < isi.length; k += 1) {
    if (v[isi[k]] > v[isi[k - 1]]) {
      return { status: 'ralat', mesej: `Nombor ${TAHAP[isi[k]].nama} lebih besar daripada nombor ${TAHAP[isi[k - 1]].nama}. Semak dua nombor itu.` };
    }
  }
  const awal = isi[0];
  const akhir = isi[isi.length - 1];
  // The pipe: one row per number given, and one leak between two rows. A leak
  // that skips a blank stage cannot be pinned on one stage, so it says so.
  const paip = isi.map((i) => ({ id: TAHAP[i].id, label: TAHAP[i].label, n: v[i] }));
  const bocor = [];
  for (let k = 1; k < isi.length; k += 1) {
    const [a, b] = [isi[k - 1], isi[k]];
    const n = v[a] - v[b];
    const kabur = b - a > 1;
    bocor.push({
      n,
      kabur,
      label: kabur ? 'belum pasti' : TAHAP[b].bocor,
      teks: kabur ? `${fmt(n)} orang hilang antara ${TAHAP[a].nama} dan ${TAHAP[b].nama}.` : TAHAP[b].hilang(fmt(n)),
    });
  }
  const terbesar = Math.max(...bocor.map((b) => b.n));
  const besar = terbesar > 0 ? bocor.findIndex((b) => b.n === terbesar) : null;

  const belum = TAHAP.filter((t, i) => v[i] === null).map((t) => t.nama);
  const pecahan = bocor.map((b, i) => ({ teks: b.teks, besar: i === besar, n: b.n })).filter((b) => b.n > 0);
  const sampaiTeks = akhir === TAHAP.length - 1
    ? `${fmt(v[akhir])} datang.`
    : `${fmt(v[akhir])} ${TAHAP[akhir].nama}. Selepas itu belum diukur.`;
  let tajuk = 'Tiada yang bocor.';
  let ayat = 'Semua orang sampai ke tahap terakhir yang anda isi.';
  if (besar !== null) {
    tajuk = bocor[besar].teks;
    ayat = bocor[besar].kabur
      ? 'Di sini paling ramai hilang, tetapi tahapnya belum pasti sebab nombor di tengah belum diukur.'
      : 'Di sini paling ramai lead anda hilang.';
  }
  const ringkas = `Dari ${fmt(v[awal])} ${TAHAP[awal].nama}, ${fmt(v[akhir])} ${TAHAP[akhir].nama}.`;
  const kos = [];
  if (belanja > 0) {
    kos.push(`Kos setiap ${TAHAP[awal].kos}: RM${rm(belanja / v[awal])}.`);
    if (v[akhir] > 0) kos.push(`Kos setiap ${TAHAP[akhir].kos}: RM${rm(belanja / v[akhir])}.`);
  }
  const senarai = TAHAP.map((t, i) => `${t.nama} ${v[i] === null ? 'belum diukur' : fmt(v[i])}`).join(', ');
  const ringkasan = `${senarai.charAt(0).toUpperCase()}${senarai.slice(1)}.${belanja > 0 ? ` Belanja iklan RM${fmt(belanja)}.` : ''}${besar !== null ? ` Bocor paling besar: ${tajuk}` : ''}`;
  return { status: 'kira', paip, bocor, besar, belum, pecahan, sampaiTeks, tajuk, ayat, ringkas, kos, ringkasan };
}
