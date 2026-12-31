// The working parts of branding.html. Everything on the page can be read
// without this file; it adds the measuring, the seven holes, the calculator,
// the copy buttons and the three movements of the brand:
//   1. people are counted in, one dot at a time   1,200 ms
//   2. the way is drawn from left to right          900 ms
//   3. the number is marked                         360 ms
// Then everything is still. With Reduce Motion on, nothing is ever hidden and
// the finished picture is simply there.

import './tokens.css';
import './branding.css';
import { congkak, leadField } from './gambar.js';

const root = document.documentElement;
root.classList.add('js');

const $ = (selector) => document.querySelector(selector);
const action = (name) => document.querySelector(`[data-action="${name}"]`);
const still = window.matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(0.2, 0, 0, 1)';
const COUNT_MS = 1200;
const PATH_MS = 900;
const MARK_MS = 360;

const canMove = () => !still.matches && typeof Element.prototype.animate === 'function';
const group = (value) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// ----- The three movements -----

function markIn(marker, delay = 0) {
  marker.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
    duration: MARK_MS, delay, easing: EASE, fill: 'backwards', pseudoElement: '::before',
  });
}

function drawIn(path, delay = 0, duration = PATH_MS) {
  const length = path.getTotalLength();
  if (!length) return;
  path.animate(
    [{ strokeDasharray: `${length} ${length}`, strokeDashoffset: length }, { strokeDasharray: `${length} ${length}`, strokeDashoffset: 0 }],
    { duration, delay, easing: EASE, fill: 'backwards' },
  );
}

function play(holder, { count = COUNT_MS } = {}) {
  holder.classList.add('mula');
  if (!canMove()) return;
  for (const animation of holder.getAnimations({ subtree: true })) animation.cancel();
  const lines = [...holder.querySelectorAll('svg path[fill="none"]')];
  const dots = [...holder.querySelectorAll('svg circle')];
  for (const line of lines) drawIn(line);
  const start = lines.length > 0 ? PATH_MS * 0.55 : 0;
  dots.forEach((dot, index) => {
    dot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 90, delay: start + (count * index) / dots.length, fill: 'backwards' });
  });
}

const pictures = [...document.querySelectorAll('[data-main]')];

if (canMove() && 'IntersectionObserver' in window) {
  root.classList.add('siaga');
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      watcher.unobserve(entry.target);
      play(entry.target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const picture of pictures) watcher.observe(picture);

  const marks = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      marks.unobserve(entry.target);
      markIn(entry.target);
    }
  }, { rootMargin: '0px 0px -18% 0px' });
  for (const marker of document.querySelectorAll('main .tanda')) marks.observe(marker);
}

action('main-semula')?.addEventListener('click', () => {
  $('#kira').scrollIntoView({ block: 'center' });
  for (const picture of pictures) play(picture);
  const marker = $('#kira-hasil .tanda');
  if (marker && canMove()) markIn(marker, COUNT_MS);
});

// ----- Ukur: the two circles are measured on the visitor's own screen -----

const test = $('#ujian');
const measure = action('ukur');

function centreCircles() {
  // The two circles that carry the drawn outline are the pair.
  return [...test.querySelectorAll('svg circle')].filter((circle) => circle.style.stroke !== '' && circle.style.stroke !== 'none').slice(-2);
}

if (test && measure) {
  measure.hidden = false;
  measure.addEventListener('click', () => {
    const pair = centreCircles();
    const svg = test.querySelector('svg');
    for (const circle of pair) {
      const x = Number(circle.getAttribute('cx'));
      const y = Number(circle.getAttribute('cy'));
      const r = Number(circle.getAttribute('r'));
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      line.setAttribute('d', `M${x - r} ${y} H${x + r} M${x - r} ${y - 20} V${y + 20} M${x + r} ${y - 20} V${y + 20}`);
      line.setAttribute('class', 'ukuran');
      svg.append(line);
      if (canMove()) drawIn(line, 0, 700);
    }
    const [a, b] = pair.map((circle) => Math.round(circle.getBoundingClientRect().width));
    const answer = $('#ujian-jawapan');
    const mark = document.createElement('span');
    mark.className = 'tanda';
    mark.textContent = `${a} px`;
    answer.replaceChildren(a === b ? 'Neither. Each one is ' : 'Neither. They are drawn the same size, and here each one is about ', mark, ' across on your screen.');
    test.classList.add('sudah');
    measure.hidden = true;
    if (canMove()) markIn(mark, 500);
  });
}

// ----- Kira: the seven holes -----

const board = $('#congkak');

function showHole(button) {
  for (const other of board.querySelectorAll('[data-lubang]')) other.setAttribute('aria-pressed', String(other === button));
  for (const part of ['line', 'count', 'fix']) board.querySelector(`[data-isi="${part}"]`).textContent = button.dataset[part];
  const holder = board.querySelector('.congkak__papan');
  holder.innerHTML = congkak({ bare: true, hole: Number(button.dataset.lubang) });
  if (!canMove()) return;
  const beads = [...holder.querySelectorAll('svg circle')];
  beads.forEach((bead, index) => {
    bead.animate(
      [{ transform: 'translateY(-90px)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 420, delay: index * 28, easing: 'cubic-bezier(0.3, 0, 0.4, 1)', fill: 'backwards' },
    );
  });
}

board?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action="lubang"]');
  if (button) showHole(button);
});

// ----- The calculator: one dot for each lead -----

const form = $('#kira-isi');

function readForm() {
  const read = (name) => Math.max(0, Math.round(Number(form.elements[name].value) || 0));
  const leads = Math.min(1000, read('leads'));
  return { spend: read('duit'), leads, came: Math.min(leads, read('datang')) };
}

// RM166.67, or RM250 when it divides evenly.
function ringgit(value) {
  const cents = Math.round(value * 100);
  const whole = Math.floor(cents / 100);
  const rest = cents % 100;
  return `RM${group(whole)}${rest === 0 ? '' : `.${String(rest).padStart(2, '0')}`}`;
}

function showSum({ draw = true } = {}) {
  const { spend, leads, came } = readForm();
  const result = $('#kira-hasil');
  const mark = document.createElement('span');
  mark.className = 'tanda';
  mark.lang = 'ms';
  const unit = document.createElement('small');
  unit.lang = 'ms';
  const small = document.createElement('small');
  if (leads > 0 && came > 0) {
    mark.textContent = ringgit(spend / came);
    unit.textContent = 'per pesakit yang hadir';
  } else {
    mark.textContent = 'Belum ada';
    unit.textContent = 'yang datang';
  }
  small.textContent = leads > 0 ? `${ringgit(spend / leads)} per lead` : 'Type the number of leads';
  result.replaceChildren(mark, ' ', unit, document.createElement('br'), small);
  if (!draw || leads === 0) return;
  const holder = $('#kira-gambar');
  holder.innerHTML = leadField({ total: leads, won: came, label: `${group(leads)} dots, ${group(came)} of them marked: the people who came.` });
  play(holder, { count: 700 });
  if (canMove()) markIn(mark, 700);
}

let waiting = 0;
form?.addEventListener('input', () => {
  showSum({ draw: false });
  window.clearTimeout(waiting);
  waiting = window.setTimeout(() => showSum(), 320);
});
form?.addEventListener('submit', (event) => {
  event.preventDefault();
  window.clearTimeout(waiting);
  showSum();
});

action('muat-turun')?.addEventListener('click', () => {
  const { leads, came } = readForm();
  if (leads === 0) return;
  const file = new Blob([leadField({ total: leads, won: came, flat: true, width: 1080 })], { type: 'image/svg+xml' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `kuisytihar-${leads}-leads-${came}-datang.svg`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

// ----- Copy buttons -----

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    return done;
  }
}

function say(node, words, back) {
  node.textContent = words;
  window.setTimeout(() => {
    node.textContent = back;
  }, 1600);
}

document.addEventListener('click', async (event) => {
  const colour = event.target.closest('[data-action="salin-warna"]');
  if (colour) {
    const label = colour.querySelector('[data-kod]');
    const code = colour.dataset.salin;
    if (await copy(code)) say(label, 'Copied', code);
    return;
  }
  const button = event.target.closest('[data-action="salin-arahan"]');
  if (button) {
    const words = [...document.querySelectorAll('#arahan p')].map((part) => part.textContent.trim()).join('\n\n');
    if (await copy(words)) say(button, 'Copied', 'Copy the prompt');
  }
});
