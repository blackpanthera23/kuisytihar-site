// Contrast tables for the style tiles (task 20.2; tile D added later).
//
// Reads the colour tokens from styletiles/tokens-{a,b,c,d}.css, measures each
// foreground and background pair with contrastRatio from audits/styles.js
// (the style audit's own function), and writes styletiles/contrast-{a,b,c,d}.md.
// Exits 1 if any pair is below its threshold.
//
// Run: node styletiles/contrast.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CONTRAST_THRESHOLDS, contrastRatio, stripComments } from '../audits/styles.js';

const here = import.meta.dirname;

// Every tile is measured on these. use: body 4.5, large/ui/focus 3.
const REQUIRED = [
  { name: 'Text on canvas', fg: 'ink', bg: 'bg', use: 'body' },
  { name: 'Muted text on canvas', fg: 'muted', bg: 'bg', use: 'body' },
  { name: 'Text on surface', fg: 'ink', bg: 'surface', use: 'body' },
  { name: 'Button text on button', fg: 'accent-ink', bg: 'accent', use: 'body' },
  { name: 'Link on canvas (links inherit ink)', fg: 'ink', bg: 'bg', use: 'body' },
  { name: 'Focus ring on canvas', fg: 'focus', bg: 'bg', use: 'focus' },
  { name: 'Border on canvas', fg: 'rule', bg: 'bg', use: 'ui' },
];

// Further pairs each tile uses.
const EXTRA = {
  a: [
    { name: 'Muted text on surface', fg: 'muted', bg: 'surface', use: 'body' },
    { name: 'Focus ring on surface', fg: 'focus', bg: 'surface', use: 'focus' },
    { name: 'Button text on hover (ink)', fg: 'accent-ink', bg: 'ink', use: 'body' },
    { name: 'Diagram flow lines on canvas', fg: 'accent', bg: 'bg', use: 'ui' },
  ],
  b: [
    { name: 'Muted text on surface', fg: 'muted', bg: 'surface', use: 'body' },
    { name: 'Focus ring on surface', fg: 'focus', bg: 'surface', use: 'focus' },
    { name: 'Button text on hover (ink)', fg: 'accent-ink', bg: 'ink', use: 'body' },
    { name: 'Warm service labels on canvas', fg: 'warm', bg: 'bg', use: 'body' },
    { name: 'Warm section rule on canvas', fg: 'warm', bg: 'bg', use: 'ui' },
  ],
  c: [
    { name: 'Muted text on surface', fg: 'muted', bg: 'surface', use: 'body' },
    { name: 'Focus ring on surface', fg: 'focus', bg: 'surface', use: 'focus' },
    { name: 'Booking button edge on canvas', fg: 'accent-ink', bg: 'bg', use: 'ui' },
    { name: 'Other buttons: canvas text on ink', fg: 'bg', bg: 'ink', use: 'body' },
    { name: 'Border on surface', fg: 'rule', bg: 'surface', use: 'ui' },
  ],
  d: [
    // Paper plane (the REQUIRED rows are the paper plane) and the paper surface.
    { name: 'Muted text on paper surface', fg: 'muted', bg: 'surface', use: 'body' },
    { name: 'Brick label on paper', fg: 'warm', bg: 'bg', use: 'body' },
    { name: 'Brick label on paper surface', fg: 'warm', bg: 'surface', use: 'body' },
    { name: 'Focus ring on paper surface', fg: 'focus', bg: 'surface', use: 'focus' },
    { name: 'Rule on paper surface', fg: 'rule', bg: 'surface', use: 'ui' },
    { name: 'Button text on hover (ink), paper', fg: 'accent-ink', bg: 'ink', use: 'body' },
    // Ink plane (.plane-night).
    { name: 'Ink plane: text', fg: 'night-text', bg: 'night', use: 'body' },
    { name: 'Ink plane: muted text', fg: 'night-muted', bg: 'night', use: 'body' },
    { name: 'Ink plane: link (inherits text)', fg: 'night-text', bg: 'night', use: 'body' },
    { name: 'Ink plane: brick tint labels', fg: 'night-warm', bg: 'night', use: 'body' },
    { name: 'Ink plane: button text on button', fg: 'night', bg: 'night-text', use: 'body' },
    { name: 'Ink plane: focus ring', fg: 'night-focus', bg: 'night', use: 'focus' },
    { name: 'Ink plane: rules', fg: 'night-rule', bg: 'night', use: 'ui' },
    // Lime band (.plane-lime), used once.
    { name: 'Lime band: text', fg: 'lime-text', bg: 'lime', use: 'body' },
    { name: 'Lime band: muted text', fg: 'lime-muted', bg: 'lime', use: 'body' },
    { name: 'Lime band: link (inherits text)', fg: 'lime-text', bg: 'lime', use: 'body' },
    { name: 'Lime band: brick labels', fg: 'lime-warm', bg: 'lime', use: 'body' },
    { name: 'Lime band: button text on button', fg: 'lime', bg: 'lime-text', use: 'body' },
    { name: 'Lime band: focus ring', fg: 'lime-focus', bg: 'lime', use: 'focus' },
    { name: 'Lime band: rules', fg: 'lime-rule', bg: 'lime', use: 'ui' },
    { name: 'Display headline on paper (large text)', fg: 'ink', bg: 'bg', use: 'large' },
    { name: 'Display headline on ink plane (large text)', fg: 'night-text', bg: 'night', use: 'large' },
  ],
};

const TITLES = { a: 'Sistem yang nampak', b: 'Majalah kerja', c: 'Papan tanda', d: 'Satah' };

// Map of colour token name (without --color-) to its #hex value.
export function colourTokens(css) {
  const tokens = new Map();
  for (const m of stripComments(css).matchAll(/--color-([a-z0-9-]+)\s*:\s*(#[0-9a-f]{3,6})\b/gi)) {
    tokens.set(m[1], m[2].toLowerCase());
  }
  return tokens;
}

function table(tile, tokens) {
  const rows = [];
  let failures = 0;
  let lowest = Infinity;
  for (const pair of [...REQUIRED, ...EXTRA[tile]]) {
    const fg = tokens.get(pair.fg);
    const bg = tokens.get(pair.bg);
    if (!fg || !bg) throw new Error(`tokens-${tile}.css: missing --color-${!fg ? pair.fg : pair.bg}`);
    const ratio = contrastRatio(fg, bg);
    const threshold = CONTRAST_THRESHOLDS[pair.use];
    const pass = ratio >= threshold;
    if (!pass) failures += 1;
    lowest = Math.min(lowest, ratio);
    rows.push(`| ${pair.name} | \`--color-${pair.fg}\` ${fg} | \`--color-${pair.bg}\` ${bg} | ${ratio.toFixed(2)}:1 | ${pair.use}, ${threshold}:1 | ${pass ? 'pass' : 'FAIL'} |`);
  }
  const md = [
    `# Contrast table, style tile ${tile.toUpperCase()} ("${TITLES[tile]}")`,
    '',
    `Generated by \`node styletiles/contrast.mjs\` from \`styletiles/tokens-${tile}.css\`, using \`contrastRatio\` from \`audits/styles.js\`. Thresholds: 4.5:1 for body text, 3:1 for large text, UI parts and focus rings (WCAG 2.2 AA). The first ${REQUIRED.length} rows are required for every tile; the rest are pairs this tile also uses.`,
    '',
    '| Pair | Foreground | Background | Ratio | Use and threshold | Result |',
    '|---|---|---|---|---|---|',
    ...rows,
    '',
    `Lowest ratio: ${lowest.toFixed(2)}:1. Failures: ${failures}.`,
    '',
  ].join('\n');
  return { md, failures, lowest };
}

let total = 0;
for (const tile of ['a', 'b', 'c', 'd']) {
  const tokens = colourTokens(readFileSync(resolve(here, `tokens-${tile}.css`), 'utf8'));
  const { md, failures, lowest } = table(tile, tokens);
  writeFileSync(resolve(here, `contrast-${tile}.md`), md);
  console.log(`tile ${tile}: lowest ${lowest.toFixed(2)}:1, ${failures} failing`);
  total += failures;
}
process.exitCode = total > 0 ? 1 : 0;
