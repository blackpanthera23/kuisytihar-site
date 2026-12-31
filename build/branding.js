// Data for /branding (branding.html): the Kuisytihar brand guideline 2.0,
// asked for by Akmal on 2026-12-31 (acceptance/owner-decisions.md). The page
// reads this object as `brand` in its Handlebars context.
//
//   - pic: the still pictures, drawn at build time by branding/gambar.js, the
//     same code the browser uses for the interactive ones
//   - downloads and pieces: files under public/, with their real sizes, so a
//     missing file or a wrong size fails the build
//   - prompt: branding/prompt.txt, paragraph by paragraph. The copy button
//     copies the paragraphs as they stand on the page
//
// This file must not import site.manifest.js (build/gallery.js follows the
// same rule).

import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOGO, avatar, bottleneck, congkak, decisionLines, icon, leadField, leakPath, leakScene, nestedCircles, samePair, timeSpiral, wordmark } from '../branding/gambar.js';
import { webpSize } from './gallery.js';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));

function fail(message) {
  throw new Error(`branding: ${message}`);
}

function publicFile(path) {
  const full = join(PUBLIC, path);
  if (!existsSync(full)) fail(`${path} does not exist under public/`);
  return full;
}

// "11 KB", "0.7 MB": rounded, never 0.
function fileSize(path) {
  const bytes = statSync(publicFile(path)).size;
  return bytes < 950_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}

function imageSize(path) {
  const size = webpSize(readFileSync(publicFile(path)));
  if (size === null) fail(`${path} is not a WebP image`);
  return size;
}

// The logo files. `on` is the ground the sample is shown on.
const LOGOS = [
  { label: 'Wordmark, ink', file: 'wordmark-ink' },
  { label: 'Wordmark, white', file: 'wordmark-white' },
  { label: 'With the tagline, ink', file: 'wordmark-line-ink' },
  { label: 'With the tagline, white', file: 'wordmark-line-paper' },
  { label: 'K on lime', file: 'avatar-lime' },
  { label: 'K on ink', file: 'avatar-ink' },
];
const KIT = 'brand/kuisytihar-brand-kit-2.0.zip';

// The finished pieces in the strip, two widths each.
const PIECES = [
  ['cover', [416, 832], 'Cover, on lime: a question in large serif, and one hundred dots of which four turn black.'],
  ['cost-per-patient', [416, 832], 'Concept slide on paper: two crowds of dots side by side, with one price marked in lime.'],
  ['bottleneck', [416, 832], 'Concept slide on paper: a wide path that narrows in the middle, with most of the dots stuck before it.'],
  ['puzzle', [416, 832], 'Monday puzzle: two lime coins, one among large grey coins and one among small ones.'],
  ['congkak', [416, 832], 'Wednesday lesson: a congkak board with the fourth hole filled in lime.'],
  ['decision', [416, 832], 'Friday decision: three pen lines. One stops, one runs on, one splits in two.'],
  ['quote', [416, 832], 'Quote on lime, in four lines of serif.'],
  ['story', [292, 585], 'Story on lime: a question, and the stream of dots under it.'],
  ['report', [368, 735], 'First page of a monthly report: a path that thins from left to right, with the biggest loss in brick.'],
  ['slide-campaign', [924, 1849], 'Presentation slide: two campaigns compared by the cost of one patient.'],
  ['closing', [416, 832], 'Last slide, on ink: a question, one address, and a path that leaks in the middle.'],
];

// The seven holes of the method: the line an owner would say, what to count
// and what to fix first.
const HOLES = [
  ['Nampak', 'Orang tak nampak pun iklan tu.', 'People who saw it, inside the clinic’s area.', 'Check the area, and whether the budget is being spent.'],
  ['Klik', 'Nampak, tapi tak ada siapa klik.', 'Clicks, out of the people who saw it.', 'Change the first line or the first three seconds, and nothing else.'],
  ['Chat', 'Klik masuk, tapi tak ada siapa tanya.', 'Chats, out of the clicks.', 'Put the starting price and one easy question at the top of the page.'],
  ['Dibalas', 'Pesakit tanya, tapi tak ada siapa balas.', 'Chats answered on the same day.', 'One person, at three fixed times: pagi, tengah hari, petang.'],
  ['Follow up', 'Dah balas sekali, lepas tu senyap.', 'Chats that got a second message.', 'Write again on day 1, day 3 and day 7.'],
  ['Temujanji', 'Berminat, tapi tak buat temujanji.', 'Bookings, out of the people still replying.', 'Offer two slots, not “bila free?”.'],
  ['Datang', 'Ada temujanji, tapi tak datang.', 'People who reached the counter.', 'Confirm the day before.'],
];
const FIRST_HOLE = 4;

const COLOURS = [
  { name: 'Paper', hex: '#F7F7F5', share: 60, use: 'Where people read' },
  { name: 'Lime', hex: '#D9F84A', share: 25, use: 'The front door, and the marker' },
  { name: 'Ink', hex: '#0E1015', share: 13, use: 'Words, drawn lines, the last slide' },
  { name: 'Brick', hex: '#A3401A', share: 2, use: 'A loss or an error, nothing else' },
];

const GROUNDS = [
  { id: 'kertas', name: 'Kertas', job: 'Where people read. Concept slides, articles, reports.' },
  { id: 'lime', name: 'Lime', job: 'The front door. Covers, quotes, banners. Never two in a row.' },
  { id: 'malam', name: 'Malam', job: 'Where they act. The last slide and the booking block.' },
];

const ICON_NAMES = [
  ['nampak', 'Nampak'], ['klik', 'Klik'], ['chat', 'Chat'], ['dibalas', 'Dibalas'], ['follow-up', 'Follow up'], ['temujanji', 'Temujanji'],
  ['datang', 'Datang'], ['duit', 'Duit'], ['masa', 'Masa'], ['tutup', 'Tutup'], ['biar', 'Biar'], ['uji', 'Uji'],
];

// The wordmark with the clear space around it, measured with its own K: the K
// stands above and below, and lies down at the sides, so its height is the gap.
function clearSpace() {
  const [, , width] = LOGO.w.vb.split(' ').map(Number);
  const k = LOGO.w.d.slice(0, LOGO.w.d.indexOf('Z') + 1);
  const at = (transform) => `<path transform="${transform}" d="${k}" style="fill:var(--shape-2)"/>`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 ${Math.round(width) + 208} 314" width="100%" role="img" aria-label="The wordmark with one K of empty space above, below, left and right">`,
    at('translate(366 -103.2)'), at('translate(366 103.2)'),
    at(`translate(${Math.round(width) + 104} 8) rotate(90)`), at('translate(1.5 8) rotate(90)'),
    `<path d="${LOGO.w.d}" style="fill:var(--text)"/></svg>`,
  ].join('');
}

// `prefix` is the path from the page to the site root ("" for a top-level page).
export function brandingContext({ prefix = '' } = {}) {
  const hole = HOLES[FIRST_HOLE - 1];
  return {
    pic: {
      pair: samePair({ tone: 'lime', label: 'Two black circles. One sits among large circles, the other among small ones.' }),
      wordmarkInk: wordmark({}),
      clearSpace: clearSpace(),
      wordmarkLime: wordmark({ tone: 'lime' }),
      wordmarkWhite: wordmark({ tone: 'malam' }),
      avatarLime: avatar({}),
      avatarInk: avatar({ ground: 'ink' }),
      field: leadField({ total: 100, won: 4, label: 'One hundred dots. Four of them are marked: the people who came.' }),
      fieldLime: leadField({ total: 30, won: 4, tone: 'lime', label: 'Thirty dots, four of them black.' }),
      bottleneck: bottleneck({ bare: true }),
      circles: nestedCircles({ bare: true }),
      spiral: timeSpiral({ bare: true }),
      leak: leakPath({ bare: true }),
      congkak: congkak({ bare: true, hole: FIRST_HOLE }),
      tables: samePair({ kind: 'meja', label: 'Two lime tables of the same length that look different.' }),
      decisions: decisionLines({ bare: true }),
      leakScene: leakScene({ tone: 'malam' }),
    },
    grounds: GROUNDS.map((ground) => ({ ...ground, field: leadField({ total: 40, won: 8, tone: ground.id, label: 'Forty dots, eight of them marked.' }) })),
    colours: COLOURS,
    icons: ICON_NAMES.map(([name, label]) => ({ label, svg: icon({ name }) })),
    holes: HOLES.map(([name, line, count, fix], index) => ({ n: index + 1, name, line, count, fix, active: index + 1 === FIRST_HOLE })),
    hole: { n: FIRST_HOLE, name: hole[0], line: hole[1], count: hole[2], fix: hole[3] },
    logos: LOGOS.map(({ label, file }) => ({
      label,
      svg: { href: `${prefix}brand/${file}.svg`, size: fileSize(`brand/${file}.svg`), name: `kuisytihar-${file}.svg` },
      png: { href: `${prefix}brand/${file}.png`, size: fileSize(`brand/${file}.png`), name: `kuisytihar-${file}.png` },
    })),
    kit: { href: `${prefix}${KIT}`, size: fileSize(KIT) },
    pieces: PIECES.map(([name, widths, alt]) => piece(name, widths, alt, prefix)),
    right: piece('right', [415, 830], 'A slide with no boxes: a title, a sentence, two crowds of dots, two prices with one marked, and two short paragraphs, all on one left edge.', prefix),
    wrong: piece('wrong', [415, 831], 'The same words as a template: a pill at the top, then five rounded boxes, three of them with a lime stripe down the side.', prefix),
    prompt: readFileSync(new URL('../branding/prompt.txt', import.meta.url), 'utf8').trim().split(/\n\s*\n/),
  };
}

function piece(name, widths, alt, prefix) {
  const files = widths.map((w) => {
    const path = `img/branding/${name}-${w}.webp`;
    const size = imageSize(path);
    if (size.width !== w) fail(`${path} is ${size.width} px wide`);
    return { path, ...size };
  });
  const [small] = files;
  return {
    src: `${prefix}${small.path}`,
    srcset: files.map((file) => `${prefix}${file.path} ${file.width}w`).join(', '),
    width: small.width,
    height: small.height,
    ratio: (small.width / small.height).toFixed(4),
    alt,
  };
}
