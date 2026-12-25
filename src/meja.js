// The measuring puzzle on the home page (index.html, [data-meja]). Four pairs,
// one after the other, and in every pair the two things are the same size: the
// table is Shepard's, the chairs stand on a floor in perspective, the bananas
// are Jastrow's and the kuih sit on two plates.
// Progressive enhancement: without this script the page shows the tables and
// their answer in a <noscript>. With it, the visitor answers first, one piece
// then moves onto the other, and a button brings the next pair.
//
// Choices stated here:
//   - The state is one attribute, data-terjawab on the figure; the stylesheet
//     does the drawing and the movement, and drops the movement under reduced
//     motion (--motion-ukur in src/tokens.css).
//   - Both answers get the same reply. It does not mark the visitor wrong.
//   - Nothing advances by itself: the next pair waits for a click.
//   - The reply sits in a role="status" element, so it is read out, and the
//     buttons are a group named by the question.
//   - Pictures after the first load only when the visitor is one step away.
export const TEKA = [
  { id: 'meja', soal: 'Meja mana lagi panjang?', pilihan: ['Kiri', 'Kanan'], jawapan: 'Sama panjang, sama lebar. Meja kiri muat ngam di atas meja kanan.' },
  { id: 'kerusi', soal: 'Kerusi mana lagi besar?', pilihan: ['Kiri', 'Kanan'], jawapan: 'Sama besar. Lantai yang buat kerusi kanan nampak besar.' },
  { id: 'pisang', soal: 'Pisang mana lagi panjang?', pilihan: ['Atas', 'Bawah'], jawapan: 'Sama panjang. Tengok garisan di kedua-dua hujung.' },
  { id: 'kuih', soal: 'Kuih mana lagi besar?', pilihan: ['Kiri', 'Kanan'], jawapan: 'Sama besar. Pinggan besar buat kuih kiri nampak kecil.' },
];

export function enhanceMeja(root = document) {
  const rajah = root.querySelector('[data-meja]');
  if (!rajah || rajah.hasAttribute('data-meja-enhanced')) return null;
  const soal = rajah.querySelector('[data-meja-soal]');
  const jawab = rajah.querySelector('[data-meja-jawab]');
  const kiraan = rajah.querySelector('[data-meja-kiraan]');
  const pilih = [...rajah.querySelectorAll('[data-action="meja-jawab"]')];
  const lain = rajah.querySelector('[data-action="meja-lain"]');
  const ulang = rajah.querySelector('[data-action="meja-ulang"]');
  const kumpulan = rajah.querySelector('[data-meja-pilih]');
  const papan = TEKA.map((teka) => rajah.querySelector(`[data-teka="${teka.id}"]`));
  if (!soal || !jawab || !lain || !ulang || !kumpulan || pilih.length !== 2 || papan.includes(null)) return null;

  let kini = 0;
  const berikut = () => (kini + 1) % TEKA.length;
  const tunjuk = (terjawab) => {
    const teka = TEKA[kini];
    rajah.toggleAttribute('data-terjawab', terjawab);
    papan.forEach((satu, i) => { satu.hidden = i !== kini; });
    soal.textContent = teka.soal;
    if (kiraan) kiraan.textContent = `Teka ${kini + 1} dari ${TEKA.length}`;
    jawab.textContent = terjawab ? teka.jawapan : '';
    pilih.forEach((butang, i) => {
      butang.textContent = teka.pilihan[i];
      butang.hidden = terjawab;
    });
    lain.textContent = berikut() === 0 ? 'Mula semula' : `Cuba ${TEKA[berikut()].id}`;
    lain.hidden = !terjawab;
    ulang.hidden = !terjawab;
  };

  for (const butang of pilih) {
    butang.addEventListener('click', () => {
      tunjuk(true);
      papan[berikut()].querySelector('img')?.setAttribute('loading', 'eager');
      lain.focus({ preventScroll: true });
    });
  }
  lain.addEventListener('click', () => {
    kini = berikut();
    tunjuk(false);
    pilih[0].focus({ preventScroll: true });
  });
  ulang.addEventListener('click', () => {
    tunjuk(false);
    pilih[0].focus({ preventScroll: true });
  });

  tunjuk(false);
  kumpulan.hidden = false;
  rajah.setAttribute('data-meja-enhanced', '');
  return rajah;
}
