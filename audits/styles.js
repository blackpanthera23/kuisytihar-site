// Style, contrast and slop audit (task 8.6; Requirements 1.3, 1.5, 1.11,
// 1.12, 6.1, 7.1, 7.11, 8.5; design.md Properties 13, 14 and 15; DESIGN.md
// "Design tokens", "Breakpoints", "Motion rules", "Banned: AI_Slop_Patterns").
//
// Every rule is an exported pure function, so the optional property test
// (task 8.7) can call contrastRatio() and checkPairs() directly.
// checkStyles() applies the CSS rules to one style source and
// checkHtmlOrigins() applies the origin rule to one parsed page. Only run()
// reads files.
//
// Violation: { page, element, value, message, rule }
//   page is the CSS file (src/style.css), the built page (index.html), the
//   pairs file (src/tokens.pairs.json) or "site" for the font-file count.
//   rule is one of RULES below, so the report can count violations per rule.
//
// Decisions (fixed for this task):
//   - CSS parsing uses the small tokenizer in this file, not a dependency. It
//     blanks comments (keeping line numbers), skips strings and parentheses
//     when it looks for ; { and }, and recurses into every block, so nested
//     at-rules (@layer > @media > rule) and CSS nesting are walked. No
//     package was added.
//   - Sources: every *.css file under src/, plus the <style> blocks and
//     style="" attributes of the built Core_Pages (isCorePage), the blog index
//     and the articles (isBlogPage) in dist/. The frozen start-here styles
//     (FROZEN_STYLE_FILES) and the frozen pages are exempt and reported. Other
//     pages (book/, bnm/, klinik/) are reported as exempt. dist/assets/*.css is not read,
//     because it is built from src/. The inline <style> of 404.html holds a
//     copy of the site CSS (scripts/generate.mjs inlineCss(), task 17.1): its
//     src/tokens.css part, when byte-identical to the file, is linted as the
//     token source (splitInlinedTokens()); a stale copy gets every rule.
//   - Token lint (Property 14). Outside src/tokens.css, a declaration value
//     fails when it holds a hex colour, a colour function (rgb, rgba, hsl,
//     hsla, hwb, lab, lch, oklab, oklch, color), a CSS named colour, or a
//     px, rem or em length. A literal in a var() fallback fails too, so only
//     fallback-free var(--token) passes. Allowed: zero lengths (0, 0px,
//     0rem), percentages such as 100%, other units (fr, ch, vw, %), unitless
//     numbers, and keywords, with transparent, currentColor and the CSS
//     system colours counted as keywords. 1px is NOT allowed for hairlines:
//     design.md and DESIGN.md name no hairline exception, so a hairline uses
//     a token. Text inside strings and url() is ignored. Named colours are
//     not looked for in font and font-family. Media-query preludes are not
//     linted, because custom properties cannot be used there; breakpoints are
//     the documented 480, 768, 1024 and 1280. A custom-property definition
//     outside src/tokens.css fails as token-definition, style="" included.
//   - Contrast (Property 13). relativeLuminance(), contrastRatio() and
//     checkPairs() follow WCAG 2.2 (sRGB linearisation with 0.04045, which
//     equals the WCAG 0.03928 for 8-bit values). The ratio is not rounded
//     before the threshold test: body 4.5, large 3, ui 3, focus 3. Pairs are
//     read from src/tokens.pairs.json, the file tasks.md 21.2 names (design.md
//     names none). It may be an array of { fg, bg, use, name? } or
//     { pairs: [...] }, with fg and bg as #rgb or #rrggbb. A missing file, an
//     unreadable file or an empty list is one loud violation, never a pass.
//   - Origins (Property 14, Requirement 8.5). script[src], link[href] whose
//     rel is stylesheet or modulepreload, or preload with as=font, script or
//     style, CSS @import and @font-face src url() fail when their absolute
//     origin is neither SITE_ORIGIN nor listed in
//     audits/config/approved-origins.json ({ "origins": [] }, empty by
//     default; JSON holds no comments, so the explanation lives here). An
//     entry is an origin such as "https://fonts.example.com"; the Owner's
//     approval is also recorded in CLAUDE.md. Relative, data: and blob: URLs
//     are not third-party. A missing or invalid approved file is a violation.
//   - Fonts (Property 15). Every @font-face needs font-display: swap. The
//     distinct url() strings in @font-face src across all linted sources are
//     counted as written (local() is not a file); more than two fails as one
//     site-level violation. Zero fonts passes (Requirement 1.11).
//   - Slop lint (Requirement 1.5, DESIGN.md banned table):
//       gradient         linear-, radial- or conic-gradient (repeating and
//                        vendor forms included) in any declaration value,
//                        src/tokens.css included, so a token cannot hide one
//       filter-blur      blur() in filter or -webkit-filter
//       backdrop-filter  any backdrop-filter value other than none
//       glow-shadow      a box-shadow layer is a glow when its blur radius is
//                        greater than 0 and either its colour is not neutral
//                        (black, white or grey: channel spread of at most 16
//                        of 255) or both offsets are 0 (a centred halo, with
//                        or without spread). A zero-blur ring such as
//                        0 0 0 3px var(--color-focus) passes, so focus rings
//                        stay allowed. var() is resolved against the custom
//                        properties defined in the linted sources; an
//                        unresolved var() counts as a non-neutral colour. A
//                        missing colour or currentColor counts as neutral.
//                        Inset layers are judged the same way.
//       max-width-media  an @media prelude with max-width, max-device-width
//                        or the range forms width < and > width (the design
//                        is mobile-first min-width, Requirement 6.1)
//       motion           every @keyframes and every animation or animation-*
//                        declaration, except animation: none and
//                        animation-name: none, and except inside
//                        @media (prefers-reduced-motion: reduce), where they
//                        only switch motion off (Requirement 7.10).
//                        design.md and DESIGN.md name no selector for the
//                        hero motion piece, so HERO_MOTION_SELECTORS is empty
//                        and no element may animate. When a task names one,
//                        add it there; animation on a selector containing it,
//                        and @keyframes used by that animation, then pass.
//   - Each failing declaration is one violation, listing all its literals.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

import { isBlogPage, isCorePage, pages as manifestPages, SITE_ORIGIN } from '../site.manifest.js';
import { parseDocument } from './lib/html.js';

export const RULES = Object.freeze({
  CONTRAST: 'contrast', // Requirement 7.1, Property 13
  TOKEN_LITERAL: 'token-literal', // Requirement 1.3, Property 14
  TOKEN_DEFINITION: 'token-definition', // Requirement 1.3
  ORIGIN: 'origin', // Requirement 8.5, Property 14
  FONT_DISPLAY: 'font-display', // Requirement 1.12, Property 15
  FONT_COUNT: 'font-count', // Requirement 1.11, Property 15
  GRADIENT: 'gradient', // Requirement 1.5
  FILTER_BLUR: 'filter-blur', // Requirement 1.5
  BACKDROP_FILTER: 'backdrop-filter', // Requirement 1.5
  GLOW_SHADOW: 'glow-shadow', // Requirement 1.5
  MAX_WIDTH_MEDIA: 'max-width-media', // Requirement 6.1
  MOTION: 'motion', // Requirement 7.11
  MISSING_PAGE: 'missing-page',
});

export const CONTRAST_THRESHOLDS = Object.freeze({ body: 4.5, large: 3, ui: 3, focus: 3 });
export const TOKENS_FILE = 'src/tokens.css';
export const PAIRS_FILE = 'src/tokens.pairs.json';
// src/legacy/ holds the frozen snapshot start-here.html loads (task 10.2);
// src/start-here.css is the same file at its old path.
export const FROZEN_STYLE_FILES = Object.freeze(['src/legacy/start-here.css', 'src/legacy/style.css', 'src/start-here.css']);
export const HERO_MOTION_SELECTORS = Object.freeze([]);
export const MAX_FONT_FILES = 2;
export const NEUTRAL_CHROMA = 16;

const ROOT_DIR = resolve(import.meta.dirname, '..');
const APPROVED_ORIGINS_PATH = resolve(import.meta.dirname, 'config', 'approved-origins.json');
const UNRESOLVED = 'unresolved-var';

// prettier-ignore
export const NAMED_COLOURS = Object.freeze(new Set(('aliceblue antiquewhite aqua aquamarine azure beige bisque black ' +
  'blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk ' +
  'crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen ' +
  'darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise ' +
  'darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ' +
  'ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender ' +
  'lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen ' +
  'lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue ' +
  'lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple ' +
  'mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream ' +
  'mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen ' +
  'paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown ' +
  'royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey ' +
  'snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen')
  .split(' ')));
const GREY_NAMES = new Set(['black', 'white', 'gray', 'grey', 'silver', 'dimgray', 'dimgrey', 'darkgray', 'darkgrey',
  'lightgray', 'lightgrey', 'gainsboro', 'whitesmoke']);

const LENGTH_LITERAL = /(?<![\w.#-])([+-]?(?:\d+\.?\d*|\.\d+))(px|rem|em)(?![\w-])/gi;
const HEX_LITERAL = /(?<![\w&-])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi;
const COLOUR_FUNCTION = /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi;
const IDENTIFIER = /(?<![\w-])[a-z]+(?![\w-])/gi;
const GRADIENT = /(?:linear|radial|conic)-gradient\(/i;
const MAX_WIDTH_QUERY = /\bmax-(?:device-)?width\b|\bwidth\s*<|>\s*=?\s*width\b/i;
const REDUCED_MOTION = /prefers-reduced-motion\s*:\s*reduce/i;
// Motion approved by Akmal on 2026-12-01 (style D, "Allow a little motion
// (reduced-motion safe)"): @keyframes and animation are allowed only inside
// @media (prefers-reduced-motion: no-preference), so a reader who asks for
// reduced motion never gets any.
const MOTION_OK = /prefers-reduced-motion\s*:\s*no-preference/i;
const inMotionOk = (node) => (node.atRules ?? []).some((at) => at.name === 'media' && MOTION_OK.test(at.prelude));
const ANIMATION_PROP = /^(?:-webkit-)?animation(?:-[a-z-]+)?$/;
const KEYFRAMES = /^(?:-webkit-|-moz-)?keyframes$/;

// ---------------------------------------------------------------------------
// Contrast (Property 13)

// [r, g, b] for #rgb or #rrggbb, or null.
export function parseHex(hex) {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex ?? '').trim());
  if (!match) return null;
  const digits = match[1].length === 3 ? [...match[1]].map((d) => d + d).join('') : match[1];
  return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
}

function linear(value) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

// WCAG relative luminance of #rgb or #rrggbb, 0 (black) to 1 (white).
export function relativeLuminance(hex) {
  const rgb = parseHex(hex);
  if (!rgb) throw new TypeError(`not a #rgb or #rrggbb colour: ${hex}`);
  const [r, g, b] = rgb.map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// WCAG contrast ratio, 1 to 21, in either order.
export function contrastRatio(hexA, hexB) {
  const a = relativeLuminance(hexA);
  const b = relativeLuminance(hexB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

// Findings { element, value, message } for every pair below its threshold or
// malformed. pairs: [{ fg, bg, use: 'body' | 'large' | 'ui' | 'focus', name? }].
export function checkPairs(pairs) {
  if (!Array.isArray(pairs)) return [{ element: 'pairs', value: '', message: 'contrast pairs must be an array' }];
  if (pairs.length === 0) return [{ element: 'pairs', value: '', message: 'contrast pairs list is empty; list every pair in use' }];
  const out = [];
  pairs.forEach((pair, i) => {
    const { fg, bg, use, name } = pair ?? {};
    const element = name ? `pairs[${i}] ${name}` : `pairs[${i}]`;
    const value = `${fg} on ${bg}`;
    const threshold = CONTRAST_THRESHOLDS[use];
    if (threshold === undefined) {
      out.push({ element, value, message: `use must be one of ${Object.keys(CONTRAST_THRESHOLDS).join(', ')}` });
      return;
    }
    if (!parseHex(fg) || !parseHex(bg)) {
      out.push({ element, value, message: 'fg and bg must be #rgb or #rrggbb' });
      return;
    }
    const ratio = contrastRatio(fg, bg);
    if (ratio < threshold) {
      out.push({ element, value, message: `contrast ${ratio.toFixed(2)}:1 is below ${threshold}:1 for ${use}` });
    }
  });
  return out;
}

// ---------------------------------------------------------------------------
// CSS tokenizer

// Index just past the string that opens at i, honouring backslash escapes.
// An unclosed string ends at the line end, as in CSS.
function stringEnd(text, i) {
  const quote = text[i];
  let j = i + 1;
  while (j < text.length) {
    if (text[j] === '\\') j += 2;
    else if (text[j] === quote) return j + 1;
    else if (text[j] === '\n') return j;
    else j += 1;
  }
  return text.length;
}

// Replaces each comment with spaces, keeping newlines so line numbers hold.
// A /* inside a string is not a comment.
export function stripComments(css) {
  const text = String(css ?? '');
  const parts = [];
  let i = 0;
  let from = 0;
  while (i < text.length) {
    if (text[i] === '"' || text[i] === "'") {
      i = stringEnd(text, i);
    } else if (text[i] === '/' && text[i + 1] === '*') {
      const close = text.indexOf('*/', i + 2);
      const end = close === -1 ? text.length : close + 2;
      parts.push(text.slice(from, i), text.slice(i, end).replace(/[^\n]/g, ' '));
      i = end;
      from = end;
    } else {
      i += 1;
    }
  }
  parts.push(text.slice(from));
  return parts.join('');
}

// Index of the first ; { or } at or after i, outside strings and parentheses.
function boundary(text, i) {
  let depth = 0;
  let j = i;
  while (j < text.length) {
    const ch = text[j];
    if (ch === '"' || ch === "'") {
      j = stringEnd(text, j);
      continue;
    }
    if (ch === '\\') j += 1;
    else if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && (ch === ';' || ch === '{' || ch === '}')) return j;
    j += 1;
  }
  return text.length;
}

function lineCounter(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) if (text[i] === '\n') starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

const collapse = (text) => text.replace(/\s+/g, ' ').trim();

function blockNode(segment, children, line) {
  const at = /^@([-\w]+)([\s\S]*)$/.exec(segment);
  if (at) return { type: 'atrule', name: at[1].toLowerCase(), prelude: collapse(at[2]), children, line };
  return { type: 'rule', selector: collapse(segment), children, line };
}

function statementNode(segment, line) {
  const at = /^@([-\w]+)([\s\S]*)$/.exec(segment);
  if (at) return { type: 'atrule', name: at[1].toLowerCase(), prelude: collapse(at[2]), children: null, line };
  const colon = segment.indexOf(':');
  if (colon <= 0) return null;
  const rawProp = segment.slice(0, colon).trim();
  const prop = rawProp.startsWith('--') ? rawProp : rawProp.toLowerCase();
  let value = segment.slice(colon + 1).trim();
  const important = /!\s*important\s*$/i.test(value);
  if (important) value = value.replace(/!\s*important\s*$/i, '').trim();
  return { type: 'decl', prop, value, important, line };
}

function parseItems(text, start, nested, lineAt) {
  const nodes = [];
  let i = start;
  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i += 1;
    if (i >= text.length) break;
    if (text[i] === '}') {
      if (nested) return [nodes, i + 1];
      i += 1;
      continue;
    }
    const end = boundary(text, i);
    const segment = text.slice(i, end).trim();
    const line = lineAt(i);
    if (text[end] === '{') {
      const [children, next] = parseItems(text, end + 1, true, lineAt);
      nodes.push(blockNode(segment, children, line));
      i = next;
      continue;
    }
    const node = segment === '' ? null : statementNode(segment, line);
    if (node) nodes.push(node);
    i = text[end] === ';' ? end + 1 : end;
  }
  return [nodes, i];
}

// Parses a stylesheet (or a style="" declaration list) into nodes:
//   { type: 'decl', prop, value, important, line }
//   { type: 'rule', selector, children, line }
//   { type: 'atrule', name, prelude, children (null for a statement), line }
export function parseCss(css) {
  const text = stripComments(css);
  return parseItems(text, 0, false, lineCounter(text))[0];
}

// Every declaration with its rule's selector (nested selectors joined by a
// space) and the at-rules around it, and every at-rule with the same context.
export function flatten(nodes, { selector = '' } = {}) {
  const decls = [];
  const atRules = [];
  const visit = (list, sel, around) => {
    for (const node of list) {
      if (node.type === 'decl') decls.push({ ...node, selector: sel, atRules: around });
      else if (node.type === 'rule') visit(node.children, sel ? `${sel} ${node.selector}` : node.selector, around);
      else {
        atRules.push({ ...node, selector: sel, atRules: around });
        if (node.children) visit(node.children, sel, [...around, { name: node.name, prelude: node.prelude }]);
      }
    }
  };
  visit(nodes, selector, []);
  return { decls, atRules };
}

// ---------------------------------------------------------------------------
// Value helpers

const blank = (match) => ' '.repeat(match.length);

// The value with string contents and url() arguments blanked out.
export function maskValue(value) {
  return String(value ?? '')
    .replace(/(["'])(?:\\.|(?!\1)[^\\\n])*\1/g, blank)
    .replace(/url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\)/gi, blank);
}

function matchParen(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    else if (text[i] === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return text.length;
}

// Splits at top-level separators (outside parentheses); empty parts dropped.
function splitTopLevel(text, isSeparator) {
  const parts = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && isSeparator(ch)) {
      parts.push(text.slice(from, i));
      from = i + 1;
    }
  }
  parts.push(text.slice(from));
  return parts.map((part) => part.trim()).filter((part) => part !== '');
}

// Replaces each var(--name, fallback) with the custom property's value from
// vars (a Map), else the fallback, else UNRESOLVED.
export function expandVars(text, vars = new Map(), depth = 0) {
  const value = String(text ?? '');
  let out = '';
  let i = 0;
  while (i < value.length) {
    const at = value.toLowerCase().indexOf('var(', i);
    if (at === -1) {
      out += value.slice(i);
      break;
    }
    out += value.slice(i, at);
    const close = matchParen(value, at + 3);
    const inner = value.slice(at + 4, close);
    const [name, ...rest] = splitTopLevel(inner, (ch) => ch === ',');
    const fallback = rest.length > 0 ? inner.slice(inner.indexOf(',') + 1).trim() : null;
    const found = vars.get((name ?? '').trim()) ?? fallback;
    out += found === null || found === undefined || depth >= 8 ? UNRESOLVED : expandVars(found, vars, depth + 1);
    i = close + 1;
  }
  return out;
}

// Literal colours and lengths in a declaration value (Property 14).
export function valueLiterals(prop, value) {
  const masked = maskValue(value);
  const found = [];
  for (const match of masked.matchAll(LENGTH_LITERAL)) if (parseFloat(match[1]) !== 0) found.push(match[0]);
  for (const match of masked.matchAll(HEX_LITERAL)) found.push(match[0]);
  for (const match of masked.matchAll(COLOUR_FUNCTION)) {
    const open = match.index + match[0].length - 1;
    found.push(masked.slice(match.index, matchParen(masked, open) + 1));
  }
  if (prop !== 'font' && prop !== 'font-family') {
    for (const match of masked.matchAll(IDENTIFIER)) if (NAMED_COLOURS.has(match[0].toLowerCase())) found.push(match[0]);
  }
  return found;
}

// Channel spread (0 to 255) of a colour, or null when it is not a literal.
export function colourChroma(token) {
  const value = String(token ?? '').trim().toLowerCase();
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value);
  if (hex) {
    const digits = hex[1].length <= 4 ? [...hex[1].slice(0, 3)].map((d) => d + d).join('') : hex[1].slice(0, 6);
    const rgb = [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
    return Math.max(...rgb) - Math.min(...rgb);
  }
  const fn = /^(rgba?|hsla?)\(([^)]*)\)$/.exec(value);
  if (!fn) return null;
  const parts = [...fn[2].matchAll(/-?(?:\d+\.?\d*|\.\d+)%?/g)].map((m) => m[0]);
  if (parts.length < 3) return null;
  if (fn[1].startsWith('rgb')) {
    const rgb = parts.slice(0, 3).map((p) => (p.endsWith('%') ? parseFloat(p) * 2.55 : parseFloat(p)));
    return Math.max(...rgb) - Math.min(...rgb);
  }
  const s = parseFloat(parts[1]) / 100;
  const l = parseFloat(parts[2]) / 100;
  return (1 - Math.abs(2 * l - 1)) * s * 255;
}

// True for black, white and greys; a missing colour or currentColor counts
// as neutral, an unknown or unresolved colour as not neutral.
export function isNeutralColour(token) {
  if (token === null || token === undefined) return true;
  const value = String(token).trim().toLowerCase();
  if (value === 'currentcolor' || value === 'transparent' || GREY_NAMES.has(value)) return true;
  const chroma = colourChroma(value);
  return chroma !== null && chroma <= NEUTRAL_CHROMA;
}

const LENGTH_TOKEN = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[a-z]+|%)?$/i;
const MATH_TOKEN = /^(?:calc|min|max|clamp)\(/i;

// A box-shadow layer as { inset, lengths, colour }. A math function counts as
// a length of unknown size (NaN).
export function parseShadowLayer(layer) {
  const out = { inset: false, lengths: [], colour: null };
  for (const token of splitTopLevel(layer, (ch) => /\s/.test(ch))) {
    if (token.toLowerCase() === 'inset') out.inset = true;
    else if (LENGTH_TOKEN.test(token)) out.lengths.push(parseFloat(token));
    else if (MATH_TOKEN.test(token)) out.lengths.push(Number.NaN);
    else out.colour = token;
  }
  return out;
}

// A reason when one box-shadow layer is a glow, or null (see the header).
export function glowReason(layer) {
  const { lengths, colour } = parseShadowLayer(layer);
  const [x = 0, y = 0, blur = 0] = lengths;
  if (!(blur > 0) && !Number.isNaN(blur)) return null;
  if (!isNeutralColour(colour)) return `blur with the non-neutral colour ${colour}`;
  if (x === 0 && y === 0) return 'blur centred on the element (both offsets 0), a halo';
  return null;
}

// ---------------------------------------------------------------------------
// Rules on one flattened source. Each returns findings { element, value,
// message }. describe(item) names where an item sits.

export function tokenFindings(flat, describe) {
  const literal = [];
  const definition = [];
  for (const decl of flat.decls) {
    if (decl.prop.startsWith('--')) {
      definition.push({ element: describe(decl), value: decl.value, message: `custom property ${decl.prop} defined outside ${TOKENS_FILE}` });
      continue;
    }
    const found = valueLiterals(decl.prop, decl.value);
    if (found.length > 0) {
      literal.push({ element: describe(decl), value: decl.value, message: `literal ${found.join(', ')}; use a token from ${TOKENS_FILE} through var()` });
    }
  }
  return { literal, definition };
}

export function gradientFindings(flat, describe) {
  return flat.decls
    .filter((decl) => GRADIENT.test(maskValue(decl.value)))
    .map((decl) => ({ element: describe(decl), value: decl.value, message: 'gradient wash is a banned AI_Slop_Pattern; use one flat token colour' }));
}

export function filterBlurFindings(flat, describe) {
  return flat.decls
    .filter((decl) => (decl.prop === 'filter' || decl.prop === '-webkit-filter') && /\bblur\(/i.test(maskValue(decl.value)))
    .map((decl) => ({ element: describe(decl), value: decl.value, message: 'filter: blur is a banned glow or blur effect' }));
}

export function backdropFilterFindings(flat, describe) {
  return flat.decls
    .filter((decl) => /^(?:-webkit-)?backdrop-filter$/.test(decl.prop) && decl.value.toLowerCase() !== 'none')
    .map((decl) => ({ element: describe(decl), value: decl.value, message: 'backdrop-filter is banned glassmorphism' }));
}

export function glowFindings(flat, describe, { vars = new Map() } = {}) {
  const out = [];
  for (const decl of flat.decls) {
    if (decl.prop !== 'box-shadow' && decl.prop !== '-webkit-box-shadow') continue;
    const expanded = expandVars(decl.value, vars);
    if (expanded.trim().toLowerCase() === 'none') continue;
    for (const layer of splitTopLevel(expanded, (ch) => ch === ',')) {
      const reason = glowReason(layer);
      if (reason) {
        out.push({ element: describe(decl), value: decl.value, message: `glow box-shadow: ${reason}` });
        break;
      }
    }
  }
  return out;
}

export function maxWidthMediaFindings(flat, describe) {
  return flat.atRules
    .filter((at) => at.name === 'media' && MAX_WIDTH_QUERY.test(at.prelude))
    .map((at) => ({ element: describe(at), value: at.prelude, message: 'max-width media query; the design is mobile-first with min-width only' }));
}

const isHeroSelector = (selector, heroSelectors) => heroSelectors.some((hero) => selector.includes(hero));

// Keyframe names used by animation declarations on the hero motion selectors.
function heroKeyframes(flat, heroSelectors, heroSource) {
  const names = new Set();
  for (const decl of flat.decls) {
    if (!/^(?:-webkit-)?animation(?:-name)?$/.test(decl.prop)) continue;
    if (!heroSource && !isHeroSelector(decl.selector, heroSelectors)) continue;
    for (const token of maskValue(decl.value).split(/[\s,]+/)) if (token) names.add(token);
  }
  return names;
}

export function motionFindings(flat, describe, { heroSelectors = HERO_MOTION_SELECTORS, heroSource = false } = {}) {
  const out = [];
  const allowed = heroKeyframes(flat, heroSelectors, heroSource);
  for (const at of flat.atRules) {
    if (!KEYFRAMES.test(at.name) || allowed.has(at.prelude) || inMotionOk(at)) continue;
    out.push({ element: describe(at), value: at.prelude, message: '@keyframes outside the hero motion piece' });
  }
  for (const decl of flat.decls) {
    if (!ANIMATION_PROP.test(decl.prop)) continue;
    if (/^(?:-webkit-)?animation(?:-name)?$/.test(decl.prop) && decl.value.toLowerCase() === 'none') continue;
    if (decl.atRules.some((at) => at.name === 'media' && REDUCED_MOTION.test(at.prelude))) continue;
    if (inMotionOk(decl)) continue;
    if (heroSource || isHeroSelector(decl.selector, heroSelectors)) continue;
    out.push({ element: describe(decl), value: decl.value, message: `${decl.prop} outside the hero motion piece` });
  }
  return out;
}

// Every @font-face block as { node, display, urls }.
export function fontFaces(flat) {
  return flat.atRules
    .filter((at) => at.name === 'font-face' && at.children)
    .map((node) => {
      const decls = node.children.filter((child) => child.type === 'decl');
      const display = decls.find((decl) => decl.prop === 'font-display')?.value.toLowerCase() ?? null;
      const urls = decls.filter((decl) => decl.prop === 'src').flatMap((decl) => cssUrls(decl.value));
      return { node, display, urls };
    });
}

export function fontDisplayFindings(flat, describe) {
  return fontFaces(flat)
    .filter((face) => face.display !== 'swap')
    .map((face) => ({ element: describe(face.node), value: face.display ?? '', message: '@font-face must declare font-display: swap' }));
}

// One site-level finding when more than MAX_FONT_FILES distinct font URLs.
export function fontCountFindings(urls) {
  const distinct = [...new Set(urls)];
  if (distinct.length <= MAX_FONT_FILES) return [];
  return [{ element: '@font-face src', value: distinct.join(', '), message: `${distinct.length} web font files; at most ${MAX_FONT_FILES}` }];
}

// ---------------------------------------------------------------------------
// Origins (Property 14)

// The url() arguments in a CSS value, unquoted.
export function cssUrls(value) {
  return [...String(value ?? '').matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi)].map((m) => (m[1] ?? m[2] ?? m[3]).trim());
}

// The URL an @import prelude loads, or null.
export function importUrl(prelude) {
  const match = /^\s*(?:url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)|"([^"]*)"|'([^']*)')/i.exec(String(prelude ?? ''));
  return match ? (match[1] ?? match[2] ?? match[3] ?? match[4] ?? match[5]).trim() : null;
}

// The origin of an absolute http(s) URL that is not the site's own, or null
// for relative, same-origin, data:, blob: and unparsable references.
export function externalOrigin(ref, siteOrigin = SITE_ORIGIN) {
  const value = String(ref ?? '').trim();
  let absolute;
  if (value.startsWith('//')) absolute = `https:${value}`;
  else if (/^[a-z][a-z0-9+.-]*:/i.test(value)) absolute = value;
  else return null;
  let url;
  try {
    url = new URL(absolute);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  return url.origin === new URL(siteOrigin).origin ? null : url.origin;
}

function normalizeOrigins(list) {
  return new Set(
    (list ?? []).flatMap((entry) => {
      try {
        return [new URL(String(entry)).origin];
      } catch {
        return [];
      }
    }),
  );
}

function originFinding(element, ref, options) {
  const origin = externalOrigin(ref, options.siteOrigin ?? SITE_ORIGIN);
  if (origin === null || normalizeOrigins(options.approved).has(origin)) return null;
  return { element, value: ref, message: `third-party origin ${origin} is not in audits/config/approved-origins.json` };
}

export function cssOriginFindings(flat, describe, options = {}) {
  const out = [];
  for (const at of flat.atRules) {
    if (at.name !== 'import') continue;
    const finding = originFinding(describe(at), importUrl(at.prelude) ?? '', options);
    if (finding) out.push(finding);
  }
  for (const face of fontFaces(flat)) {
    for (const url of face.urls) {
      const finding = originFinding(describe(face.node), url, options);
      if (finding) out.push(finding);
    }
  }
  return out;
}

function relTokens(node) {
  return (node.getAttribute('rel') ?? '').toLowerCase().split(/\s+/).filter(Boolean);
}

// Origin findings for script[src] and the stylesheet, modulepreload and
// font, script or style preload links on one parsed page.
export function htmlOriginFindings(document, options = {}) {
  const out = [];
  for (const node of document.querySelectorAll('script[src]')) {
    const finding = originFinding('<script src>', node.getAttribute('src'), options);
    if (finding) out.push(finding);
  }
  for (const node of document.querySelectorAll('link[href]')) {
    const rel = relTokens(node);
    const as = (node.getAttribute('as') ?? '').toLowerCase();
    const loads = rel.includes('stylesheet') || rel.includes('modulepreload') || (rel.includes('preload') && ['font', 'script', 'style'].includes(as));
    if (!loads) continue;
    const finding = originFinding(`<link rel=${rel.join(' ')}>`, node.getAttribute('href'), options);
    if (finding) out.push(finding);
  }
  return out;
}

export function checkHtmlOrigins(html, options = {}) {
  return htmlOriginFindings(parseDocument(html), options).map((item) => ({ page: options.page ?? '', ...item, rule: RULES.ORIGIN }));
}

// ---------------------------------------------------------------------------
// One style source

// Custom properties defined in flattened sources, last definition wins.
export function customProperties(flats) {
  const vars = new Map();
  for (const flat of flats) for (const decl of flat.decls) if (decl.prop.startsWith('--')) vars.set(decl.prop, decl.value);
  return vars;
}

// Applies the CSS rules to one source and returns its violations.
// options: { page, kind ('sheet' or 'attribute'), label, selector, tokens
// (true for src/tokens.css), vars, heroSelectors, heroSource, siteOrigin,
// approved }. A flat from flatten() may be passed to skip parsing.
export function checkStyles(text, options = {}, flat = null) {
  const { page = '', kind = 'sheet', label = '', selector = '', tokens = false } = options;
  const parsed = flat ?? flatten(parseCss(text), { selector });
  const prefix = label ? `${label} ` : '';
  const describe = (item) => {
    const where = item.type === 'atrule' ? `@${item.name}${item.prelude ? ` ${item.prelude}` : ''}` : `${item.selector || '(top level)'} { ${item.prop} }`;
    return kind === 'attribute' ? `${prefix}${where}` : `${prefix}line ${item.line} ${where}`;
  };
  const violations = [];
  const add = (rule, items) => {
    for (const item of items) violations.push({ page, ...item, rule });
  };
  if (!tokens) {
    const token = tokenFindings(parsed, describe);
    add(RULES.TOKEN_LITERAL, token.literal);
    add(RULES.TOKEN_DEFINITION, token.definition);
  }
  add(RULES.ORIGIN, cssOriginFindings(parsed, describe, options));
  add(RULES.FONT_DISPLAY, fontDisplayFindings(parsed, describe));
  add(RULES.GRADIENT, gradientFindings(parsed, describe));
  add(RULES.FILTER_BLUR, filterBlurFindings(parsed, describe));
  add(RULES.BACKDROP_FILTER, backdropFilterFindings(parsed, describe));
  add(RULES.GLOW_SHADOW, glowFindings(parsed, describe, options));
  add(RULES.MAX_WIDTH_MEDIA, maxWidthMediaFindings(parsed, describe));
  add(RULES.MOTION, motionFindings(parsed, describe, options));
  return violations;
}

// Counts violations per rule, every rule listed, in RULES order.
export function countByRule(violations) {
  const counts = Object.fromEntries(Object.values(RULES).map((rule) => [rule, 0]));
  for (const v of violations) if (v.rule in counts) counts[v.rule] += 1;
  return counts;
}

// ---------------------------------------------------------------------------
// Runner entry point

function listCssFiles(rootDir, dir = 'src') {
  const abs = join(rootDir, dir);
  if (!existsSync(abs)) return [];
  const out = [];
  for (const entry of readdirSync(abs, { withFileTypes: true })) {
    const path = join(abs, entry.name);
    if (entry.isDirectory()) out.push(...listCssFiles(rootDir, relative(rootDir, path)));
    else if (entry.isFile() && entry.name.endsWith('.css')) out.push(relative(rootDir, path).split(sep).join('/'));
  }
  return out.sort();
}

// The marker scripts/generate.mjs inlineCss() writes before the copy of
// src/tokens.css in the inline <style> of 404.html (task 17.1).
export const INLINED_TOKENS_MARKER = `/* ${TOKENS_FILE} */`;

function tokensText(rootDir) {
  const path = join(rootDir, TOKENS_FILE);
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}

// Splits an inline <style> text into the inlined copy of src/tokens.css and
// the rest. The part runs from INLINED_TOKENS_MARKER to the next "/* src/"
// marker or the end, and counts as the token source only when it equals
// tokensText byte for byte, trailing whitespace aside. A stale or edited copy
// returns null, so every token rule applies to it. Both parts keep their line
// numbers: the removed part becomes blank lines in rest, and tokens is
// prefixed with the lines before it.
export function splitInlinedTokens(text, tokensSource) {
  if (typeof tokensSource !== 'string') return null;
  const start = text.indexOf(INLINED_TOKENS_MARKER);
  if (start === -1) return null;
  const bodyStart = start + INLINED_TOKENS_MARKER.length + 1;
  const next = text.indexOf('\n/* src/', bodyStart);
  const end = next === -1 ? text.length : next;
  const copy = text.slice(bodyStart, end);
  if (copy.replace(/\s+$/, '') !== tokensSource.replace(/\s+$/, '')) return null;
  const blank = (part) => part.replace(/[^\n]/g, '');
  const before = text.slice(0, bodyStart);
  return {
    rest: before + blank(copy) + text.slice(end),
    tokens: blank(before) + copy,
  };
}

function loadApprovedOrigins(path) {
  if (!existsSync(path)) return { origins: [], problem: `${path} does not exist` };
  try {
    const data = JSON.parse(readFileSync(path, 'utf8'));
    if (!data || !Array.isArray(data.origins)) return { origins: [], problem: `${path} must be { "origins": [...] }` };
    return { origins: data.origins, problem: null };
  } catch (error) {
    return { origins: [], problem: `${path} is not valid JSON: ${error.message}` };
  }
}

function contrastViolations(path) {
  const page = PAIRS_FILE;
  const loud = (message) => [{ page, element: 'file', value: '', message, rule: RULES.CONTRAST }];
  if (!existsSync(path)) return loud('contrast pairs file missing; task 21.2 writes it');
  let data;
  try {
    data = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    return loud(`contrast pairs file is not valid JSON: ${error.message}`);
  }
  const pairs = Array.isArray(data) ? data : data?.pairs;
  return checkPairs(pairs).map((item) => ({ page, ...item, rule: RULES.CONTRAST }));
}

function matchesAny(node, selectors) {
  return selectors.some((selector) => {
    try {
      return node.matches(selector);
    } catch {
      return false;
    }
  });
}

// Context, passed by the audit runner. Every field has a default so the audit
// also runs on its own:
//   distDir           path to the built site, default "dist"
//   pages             PageRecord[], default the pages in site.manifest.js
//   siteOrigin        default SITE_ORIGIN
//   frozenPages       outPaths of frozen pages, default from pages
//   rootDir           repository root holding src/, default the parent of audits/
//   approvedOrigins   origin list, default read from audits/config/approved-origins.json
//   heroSelectors     default HERO_MOTION_SELECTORS (empty)
//   log               where the per-rule counts go, default console.log
// files is accepted and unused. Returns { violations, exempt }.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, siteOrigin = SITE_ORIGIN, rootDir = ROOT_DIR, log = console.log } = context;
  const frozenPages = context.frozenPages ?? pages.filter((page) => page.frozen === true).map((page) => page.outPath);
  const heroSelectors = context.heroSelectors ?? HERO_MOTION_SELECTORS;

  const violations = [];
  const exempt = [];
  let approved = context.approvedOrigins;
  if (!approved) {
    const loaded = loadApprovedOrigins(APPROVED_ORIGINS_PATH);
    approved = loaded.origins;
    if (loaded.problem) violations.push({ page: 'audits/config/approved-origins.json', element: 'file', value: '', message: loaded.problem, rule: RULES.ORIGIN });
  }

  const sources = [];
  for (const file of listCssFiles(rootDir)) {
    if (FROZEN_STYLE_FILES.includes(file)) {
      exempt.push({ page: file, reason: 'frozen start-here.html styles (Requirement 13.3), not style-audited' });
      continue;
    }
    if (file === TOKENS_FILE) exempt.push({ page: file, reason: 'token source; token rules skipped, the other rules apply' });
    sources.push({ text: readFileSync(join(rootDir, file), 'utf8'), options: { page: file, kind: 'sheet', tokens: file === TOKENS_FILE } });
  }

  for (const page of pages) {
    if (frozenPages.includes(page.outPath)) {
      exempt.push({ page: page.outPath, reason: 'frozen page (Requirement 13.3); inline styles and origins not audited' });
      continue;
    }
    if (!isCorePage(page) && !isBlogPage(page)) {
      exempt.push({ page: page.outPath, reason: `${page.group} page, not a Core_Page; inline styles and origins not audited` });
      continue;
    }
    const path = join(distDir, page.outPath);
    if (!existsSync(path)) {
      violations.push({ page: page.outPath, element: 'file', value: '', message: `${path} does not exist`, rule: RULES.MISSING_PAGE });
      continue;
    }
    const document = parseDocument(readFileSync(path, 'utf8'));
    violations.push(...htmlOriginFindings(document, { siteOrigin, approved }).map((item) => ({ page: page.outPath, ...item, rule: RULES.ORIGIN })));
    [...document.querySelectorAll('style')].forEach((node, i) => {
      const text = node.textContent ?? '';
      const label = `<style>[${i}]`;
      const split = splitInlinedTokens(text, tokensText(rootDir));
      if (split === null) {
        sources.push({ text, options: { page: page.outPath, kind: 'sheet', label } });
        return;
      }
      exempt.push({ page: page.outPath, reason: `${label} holds an exact copy of ${TOKENS_FILE}; token rules skipped on that part, the other rules apply` });
      sources.push({ text: split.rest, options: { page: page.outPath, kind: 'sheet', label } });
      sources.push({ text: split.tokens, options: { page: page.outPath, kind: 'sheet', label, tokens: true } });
    });
    for (const node of document.querySelectorAll('[style]')) {
      const tag = (node.localName ?? '').toLowerCase();
      sources.push({
        text: node.getAttribute('style') ?? '',
        options: { page: page.outPath, kind: 'attribute', selector: `<${tag} style>`, heroSource: matchesAny(node, heroSelectors) },
      });
    }
  }

  const flats = sources.map((source) => flatten(parseCss(source.text), { selector: source.options.selector ?? '' }));
  const vars = customProperties(flats);
  const fontUrls = [];
  sources.forEach((source, i) => {
    violations.push(...checkStyles(source.text, { ...source.options, vars, heroSelectors, siteOrigin, approved }, flats[i]));
    for (const face of fontFaces(flats[i])) fontUrls.push(...face.urls);
  });
  violations.push(...fontCountFindings(fontUrls).map((item) => ({ page: 'site', ...item, rule: RULES.FONT_COUNT })));
  violations.push(...contrastViolations(join(rootDir, PAIRS_FILE)));

  const counts = countByRule(violations);
  log(`  styles per rule: ${Object.entries(counts).map(([rule, count]) => `${rule} ${count}`).join(', ')}`);
  return { violations, exempt };
}
