// /branding: the brand guideline 2.0 (branding.html, branding/, build/branding.js).
//
// The page wears its own look, so src/tokens.css and the style audit do not
// cover it. These tests hold it to the same bans, and to what the guideline
// itself says: the colours, the contrast table, the counts in the pictures.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseHTML } from 'linkedom';
import { describe, expect, test } from 'vitest';
import { checkStyles, contrastRatio, RULES } from '../audits/styles.js';
import { bottleneck, congkak, decisionLines, ICONS, icon, leadField, leadStream, leakPath, nestedCircles, samePair, timeSpiral, TONES } from '../branding/gambar.js';
import { brandingContext } from '../build/branding.js';
import { loadPartials, pageContext, renderPage } from '../build/partials.js';
import { renderSitemap } from '../scripts/generate.mjs';
import { BRANDING_PAGE_ID, pages, PRIMARY_CTA_LABEL } from '../site.manifest.js';

const ROOT = join(import.meta.dirname, '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const TOKENS = read('branding/tokens.css');
const LAYOUT = read('branding/branding.css');
const SCRIPT = read('branding/branding.js');
const page = pages.find((entry) => entry.id === BRANDING_PAGE_ID);
const html = renderPage(read('branding.html'), pageContext(page), loadPartials());
const { document } = parseHTML(html);
const count = (svg, tag) => (svg.match(new RegExp(`<${tag}[ >]`, 'g')) ?? []).length;
const groups = (svg) => [...svg.matchAll(/<g style="fill:([^;"]+)[^>]*>(.*?)<\/g>/g)].map((match) => [match[1], count(match[2], 'circle')]);

// { kertas: { ground: '#f7f7f5', ... }, lime: ..., malam: ... } from the CSS.
const themes = Object.fromEntries(
  [...TOKENS.matchAll(/\[data-theme="(\w+)"\] \{([^}]*)\}/g)].map(([, name, body]) => [
    name,
    Object.fromEntries([...body.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map(([, token, hex]) => [token, hex])),
  ]),
);

describe('the page and its place on the site', () => {
  test('the manifest lists it as an English content page at /branding', () => {
    expect(page).toMatchObject({
      file: 'branding.html', outPath: 'branding.html', url: '/branding', canonical: 'https://kuisytihar.com/branding',
      lang: 'en', group: 'content', inHeaderNav: false, inFooter: true, indexable: true, inSitemap: true,
    });
    expect(renderSitemap(pages)).toContain('<loc>https://kuisytihar.com/branding</loc>');
    // public/ holds no branding/ folder: GitHub Pages could serve that instead of branding.html.
    expect(existsSync(join(ROOT, 'public/branding'))).toBe(false);
  });

  test('one h1, a heading in every section, and an anchor for every link in the contents', () => {
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    for (const section of document.querySelectorAll('main section')) expect(section.querySelector('h2, h3')).not.toBeNull();
    const links = [...document.querySelectorAll('nav a')].map((link) => link.getAttribute('href'));
    expect(links.length).toBeGreaterThan(5);
    for (const href of links) expect(document.getElementById(href.slice(1))).not.toBeNull();
    const ids = [...document.querySelectorAll('[id]')].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('nothing is loaded from another origin', () => {
    const loaded = [...document.querySelectorAll('script[src], img, link[rel="stylesheet"], link[rel="icon"]')]
      .flatMap((node) => [node.getAttribute('src'), node.getAttribute('href'), ...(node.getAttribute('srcset') ?? '').split(',')])
      .filter(Boolean).map((value) => value.trim());
    expect(loaded.length).toBeGreaterThan(10);
    expect(loaded.filter((value) => /^(?:[a-z]+:)?\/\//i.test(value))).toEqual([]);
  });

  test('one booking button, with the label the whole site uses', () => {
    const booking = [...document.querySelectorAll('a.butang')].filter((link) => link.getAttribute('href').startsWith('consulting.html'));
    expect(booking.map((link) => link.textContent)).toEqual([PRIMARY_CTA_LABEL]);
    expect(html).not.toContain('\u2014');
  });

  test('every control names an action the script handles, and the page reads without the script', () => {
    const actions = [...new Set([...document.querySelectorAll('button')].map((button) => button.getAttribute('data-action')))];
    for (const action of actions) expect(SCRIPT).toContain(action);
    expect(document.querySelector('[data-action="ukur"]').hasAttribute('hidden')).toBe(true);
    expect(document.querySelector('#ujian-jawapan').textContent).toBe('Neither. They are the same size.');
    // Pictures are hidden only under a class the script sets while it watches them.
    expect(LAYOUT.match(/visibility: hidden/g)).toHaveLength(1);
    expect(LAYOUT).toMatch(/\.siaga \[data-main\]:not\(\.mula\) svg \{\s*visibility: hidden;/);
  });
});

describe('the files it offers', () => {
  const brand = brandingContext();

  test('every download exists, and its size is the one printed', () => {
    const files = [...brand.logos.flatMap((logo) => [logo.svg, logo.png]), brand.kit];
    expect(files).toHaveLength(13);
    for (const file of files) {
      const bytes = statSync(join(ROOT, 'public', file.href)).size;
      expect(file.size).toBe(`${Math.max(1, Math.round(bytes / 1000))} KB`);
      expect([...document.querySelectorAll('a[download]')].some((link) => link.getAttribute('href') === file.href)).toBe(true);
    }
    expect(readFileSync(join(ROOT, 'public', brand.kit.href)).toString('latin1', 0, 2)).toBe('PK');
  });

  test('no picture is left behind in public/img/branding', () => {
    const used = [...document.querySelectorAll('img')].flatMap((img) => img.getAttribute('srcset').split(',').map((part) => part.trim().split(' ')[0].split('/').at(-1)));
    expect(readdirSync(join(ROOT, 'public/img/branding')).sort()).toEqual([...new Set(used)].sort());
  });

  test('the prompt on the page is branding/prompt.txt, word for word', () => {
    const shown = [...document.querySelectorAll('#arahan p')].map((part) => part.textContent).join('\n\n');
    expect(shown).toBe(read('branding/prompt.txt').trim());
    for (const hex of ['#F7F7F5', '#D9F84A', '#0E1015', '#A3401A']) expect(shown).toContain(hex);
  });
});

describe('the look keeps its own rules', () => {
  test('no gradient, blur, shadow or late font, and no colour outside the tokens', () => {
    const banned = [RULES.ORIGIN, RULES.FONT_DISPLAY, RULES.GRADIENT, RULES.FILTER_BLUR, RULES.BACKDROP_FILTER, RULES.GLOW_SHADOW, RULES.MAX_WIDTH_MEDIA];
    for (const [name, css] of [['tokens.css', TOKENS], ['branding.css', LAYOUT]]) {
      expect(checkStyles(css, { page: name, tokens: true }).filter((finding) => banned.includes(finding.rule))).toEqual([]);
      expect(css).not.toMatch(/box-shadow|text-shadow|@keyframes/);
    }
    expect(LAYOUT.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
    expect(TOKENS.match(/@font-face/g)).toHaveLength(2);
  });

  test('a corner is square or a full circle', () => {
    expect([...LAYOUT.matchAll(/border-radius: ([^;]+);/g)].map((match) => match[1]).filter((value) => value !== '50%' && value !== '0')).toEqual([]);
  });

  test('the CSS tokens are the colours the pictures use', () => {
    expect(Object.keys(themes)).toEqual(['kertas', 'lime', 'malam']);
    for (const [name, tone] of Object.entries(TONES)) {
      for (const [token, hex] of Object.entries(tone)) expect([name, token, themes[name][token]]).toEqual([name, token, hex.toLowerCase()]);
    }
  });

  test.each(['kertas', 'lime', 'malam'])('words on %s can be read', (name) => {
    const theme = themes[name];
    for (const [ink, ground] of [['text', 'ground'], ['text-quiet', 'ground'], ['text', 'shape-1'], ['on-marker', 'marker'], ['on-action', 'action'], ['leak', 'ground']]) {
      expect(contrastRatio(theme[ink], theme[ground])).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrastRatio(theme.focus, theme.ground)).toBeGreaterThanOrEqual(3);
  });
});

describe('the pictures count what they say', () => {
  test.each([[100, 4], [96, 9], [1, 1], [1000, 0], [40, 8]])('LeadField draws %i people, %i of them marked', (total, won) => {
    const drawn = groups(leadField({ total, won, flat: true }));
    expect(drawn.reduce((sum, [, dots]) => sum + dots, 0)).toBe(total);
    expect(drawn.find(([fill]) => fill === TONES.kertas['dot-won'])?.[1] ?? 0).toBe(won);
  });

  test('LeadStream draws one hundred people, four of them at the door', () => {
    expect(count(leadStream({}), 'circle')).toBe(100);
  });

  test('LeakPath keeps the count at every step: 96, 51, 32, 12, 9, and everyone who left', () => {
    expect(groups(leakPath({ bare: true, flat: true })).map(([, dots]) => dots)).toEqual([96, 51, 32, 12, 9, 45, 19, 20, 3]);
    // Only the biggest loss is brick.
    expect(groups(leakPath({ flat: true })).filter(([fill]) => fill === TONES.kertas.leak)).toEqual([[TONES.kertas.leak, 45]]);
  });

  test('the pair on the first screen is one size drawn twice', () => {
    const pair = [...samePair({ tone: 'lime' }).matchAll(/<circle [^>]*r="([\d.]+)" style="[^"]*stroke:/g)].map((match) => match[1]);
    expect(pair).toHaveLength(2);
    expect(pair[0]).toBe(pair[1]);
  });

  test('the area of a circle follows its amount', () => {
    const radii = [...nestedCircles({ bare: true }).matchAll(/ r="([\d.]+)"/g)].map((match) => Number(match[1]));
    expect((radii[2] / radii[0]) ** 2).toBeCloseTo(36 / 600, 2);
    expect((radii[1] / radii[0]) ** 2).toBeCloseTo(360 / 600, 2);
  });

  test('`bare` leaves the words out, except the three decisions', () => {
    for (const draw of [bottleneck, congkak, leakPath, nestedCircles, timeSpiral]) {
      expect(count(draw({ bare: true }), 'text')).toBe(0);
      expect(count(draw({}), 'text')).toBeGreaterThan(0);
    }
    expect([...decisionLines({ bare: true }).matchAll(/<tspan[^>]*>([^<]+)</g)].map((match) => match[1])).toEqual(['Tutup', 'Biar', 'Uji']);
  });

  test('a flat picture carries its own colours, so it can leave the page', () => {
    for (const draw of [leadField, leadStream, leakPath, congkak, samePair, decisionLines]) {
      for (const tone of Object.keys(TONES)) expect(draw({ flat: true, tone })).not.toContain('var(');
    }
  });

  test('twelve icons, and no thirteenth', () => {
    expect(Object.keys(ICONS)).toHaveLength(12);
    expect(document.querySelectorAll('.ikon li')).toHaveLength(12);
    expect(icon({ name: 'growth' })).toBe('');
  });
});
