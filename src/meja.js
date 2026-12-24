// The two tables on the home page (index.html, [data-meja]). Which one is
// longer? Neither: the picture is Shepard's tables, two copies of one top.
// Progressive enhancement: without this script the page shows the picture and
// the answer in a <noscript>. With it, the visitor answers first, then the
// left table's outline moves onto the right one.
//
// Choices stated here:
//   - The state is one attribute, data-terjawab on the figure; the stylesheet
//     does the drawing and the movement, and drops the movement under reduced
//     motion (--motion-ukur in src/tokens.css).
//   - Both answers get the same reply. It does not mark the visitor wrong.
//   - The reply sits in a role="status" element, so it is read out.
export const JAWAPAN = 'Sama panjang, sama lebar. Garisan meja kiri muat ngam di meja kanan.';

export function enhanceMeja(root = document) {
  const rajah = root.querySelector('[data-meja]');
  if (!rajah || rajah.hasAttribute('data-meja-enhanced')) return null;
  const jawab = rajah.querySelector('[data-meja-jawab]');
  const pilih = [...rajah.querySelectorAll('[data-action="meja-jawab"]')];
  const ulang = rajah.querySelector('[data-action="meja-ulang"]');
  const kumpulan = rajah.querySelector('[data-meja-pilih]');
  if (!jawab || !ulang || !kumpulan || pilih.length === 0) return null;

  const tunjuk = (terjawab) => {
    rajah.toggleAttribute('data-terjawab', terjawab);
    jawab.textContent = terjawab ? JAWAPAN : '';
    for (const butang of pilih) butang.hidden = terjawab;
    ulang.hidden = !terjawab;
  };
  for (const butang of pilih) {
    butang.addEventListener('click', () => {
      tunjuk(true);
      ulang.focus({ preventScroll: true });
    });
  }
  ulang.addEventListener('click', () => {
    tunjuk(false);
    pilih[0].focus({ preventScroll: true });
  });

  tunjuk(false);
  kumpulan.hidden = false;
  rajah.setAttribute('data-meja-enhanced', '');
  return rajah;
}
