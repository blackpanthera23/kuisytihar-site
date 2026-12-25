// Site script (task 11.2; Requirements 6.7, 6.8, 6.9, 6.10, 7.10, 16.5;
// design.md "Site script"). Shared by both page entries, src/ukur.js (every
// page but the blog) and src/main.js (the blog). It loads no stylesheet; each
// entry brings its own. Every part of it is progressive enhancement: without
// it the nav is a visible list of links and anchors jump natively.
//
// Choices stated here:
//   - The menu enhances only header.site-header > nav.primary-nav (the
//     partials' markup). components.css and ukur-system.css collapse only
//     .primary-nav, so a toggle anywhere else would be a dead control.
//   - The toggle label is "Menu": the same word in BM and English, and
//     build/partials.js LABELS has no menu entry.
//   - Focus stays on the toggle when the menu opens (disclosure pattern): the
//     nav follows the toggle in DOM order, so Tab moves into it.
//   - A click outside the menu does not close it; the design asks only for
//     Escape and link activation.
//   - Crossing the 768 px breakpoint (where CSS hides the toggle) resets the
//     menu to closed.
//   - The hero-video loader is not here; task 23.3 adds it only if the owner
//     keeps a video.

const MENU_LABEL = 'Menu';
const WIDE = '(min-width: 768px)';
const MOTION_OK = '(prefers-reduced-motion: no-preference)';

// Insert the mobile-menu toggle before nav.primary-nav and wire it. Returns
// the toggle, or null when there is nothing to enhance or it is already done.
export function enhanceMenu(root = document) {
  const header = root.querySelector('.site-header');
  const nav = header?.querySelector('nav.primary-nav');
  if (!nav || header.hasAttribute('data-menu-enhanced')) return null;
  const doc = header.ownerDocument;

  if (!nav.id) nav.id = 'primary-nav';
  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.className = 'menu-toggle';
  toggle.dataset.action = 'menu-toggle';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', nav.id);
  toggle.textContent = MENU_LABEL;
  nav.before(toggle);

  // aria-expanded is the only state; the CSS reads it, so they cannot disagree.
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const setOpen = (open) => toggle.setAttribute('aria-expanded', String(open));

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  doc.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen()) return;
    setOpen(false);
    toggle.focus();
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a[href]')) setOpen(false);
  });
  doc.defaultView?.matchMedia?.(WIDE).addEventListener?.('change', (event) => {
    if (event.matches) setOpen(false);
  });

  header.setAttribute('data-menu-enhanced', '');
  return toggle;
}

function decodeId(hash) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
}

const anchorRoots = new WeakSet();

// Same-page #fragment links: scroll smoothly only when the reader has not
// asked for reduced motion, then move focus to the target so keyboard users
// land there. Links to other pages, new tabs and modified clicks are left to
// the browser.
export function enhanceAnchors(root = document) {
  if (anchorRoots.has(root)) return;
  anchorRoots.add(root);

  root.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download')) return;
    if (link.target && link.target !== '_self') return;

    const doc = link.ownerDocument;
    const win = doc.defaultView;
    const here = win.location;
    const url = new URL(link.href);
    if (url.origin !== here.origin || url.pathname !== here.pathname || url.search !== here.search) return;
    const id = decodeId(url.hash);
    const target = id && doc.getElementById(id);
    if (!target) return;

    event.preventDefault();
    const smooth = win.matchMedia?.(MOTION_OK).matches === true;
    target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    if (here.hash !== url.hash) win.history.pushState(null, '', url.hash);
    if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
}

// Kira kebocoran (partials/kira.html): the leaking pipe on the booking page. Its script is
// a separate chunk, fetched only when the block is on the page, so the other
// pages do not download it.
export function loadKira(root = document) {
  if (!root.querySelector('[data-kira]')) return null;
  return import('./kira.js').then((kiraModule) => kiraModule.enhanceKira(root));
}

function init() {
  enhanceMenu();
  enhanceAnchors();
  loadKira();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
