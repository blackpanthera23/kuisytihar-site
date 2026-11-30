// Unit tests for audits/styles.js (Requirements 1.3, 1.5, 1.11, 1.12, 6.1,
// 7.1, 7.11, 8.5). Each rule has a passing and a failing fixture. The
// property test for Property 13 is the optional task 8.7.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import {
  checkHtmlOrigins,
  checkPairs,
  checkStyles,
  contrastRatio,
  countByRule,
  externalOrigin,
  flatten,
  fontCountFindings,
  glowReason,
  parseCss,
  relativeLuminance,
  RULES,
  run,
  splitInlinedTokens,
  valueLiterals,
} from '../styles.js';

const ORIGIN = 'https://kuisytihar.com';
const rulesOf = (css, options = {}) => checkStyles(css, { page: 'x.css', ...options }).map((v) => v.rule);

describe('contrast', () => {
  test('relative luminance and ratio match WCAG reference values', () => {
    expect(relativeLuminance('#fff')).toBe(1);
    expect(relativeLuminance('#000000')).toBe(0);
    expect(contrastRatio('#000', '#fff')).toBe(21);
    expect(contrastRatio('#fff', '#000')).toBe(21);
    expect(contrastRatio('#777', '#fff')).toBeCloseTo(4.48, 2);
    expect(contrastRatio('#767676', '#fff')).toBeCloseTo(4.54, 2);
    expect(() => relativeLuminance('red')).toThrow(TypeError);
  });

  test('checkPairs applies the threshold for each use', () => {
    expect(checkPairs([{ fg: '#767676', bg: '#fff', use: 'body' }])).toEqual([]);
    expect(checkPairs([{ fg: '#777', bg: '#fff', use: 'body', name: 'muted' }])).toEqual([
      { element: 'pairs[0] muted', value: '#777 on #fff', message: 'contrast 4.48:1 is below 4.5:1 for body' },
    ]);
    expect(checkPairs([{ fg: '#777', bg: '#fff', use: 'large' }])).toEqual([]);
    expect(checkPairs([{ fg: '#949494', bg: '#fff', use: 'ui' }])).toEqual([]);
    expect(checkPairs([{ fg: '#999', bg: '#fff', use: 'focus' }])).toHaveLength(1);
  });

  test('checkPairs reports malformed pairs and an empty list', () => {
    expect(checkPairs([{ fg: '#000', bg: '#fff', use: 'caption' }])[0].message).toMatch(/use must be one of body, large, ui, focus/);
    expect(checkPairs([{ fg: 'black', bg: '#fff', use: 'body' }])[0].message).toMatch(/#rgb or #rrggbb/);
    expect(checkPairs([])[0].message).toMatch(/empty/);
    expect(checkPairs(undefined)[0].message).toMatch(/array/);
  });
});

describe('parseCss', () => {
  test('skips comments and strings and walks nested at-rules and nesting', () => {
    const css = `/* .x { color: red } */
@layer base {
  @media (min-width: 768px) {
    .a { content: "; } {"; color: var(--color-ink);
      &:hover { margin: 0 }
    }
  }
}`;
    const { decls, atRules } = flatten(parseCss(css));
    expect(decls.map((d) => [d.line, d.selector, d.prop, d.value])).toEqual([
      [4, '.a', 'content', '"; } {"'],
      [4, '.a', 'color', 'var(--color-ink)'],
      [5, '.a &:hover', 'margin', '0'],
    ]);
    expect(decls[0].atRules.map((a) => a.name)).toEqual(['layer', 'media']);
    expect(atRules.map((a) => `${a.name} ${a.prelude}`)).toEqual(['layer base', 'media (min-width: 768px)']);
  });
});

describe('token lint', () => {
  test('flags colour and length literals, including var() fallbacks', () => {
    expect(valueLiterals('color', '#333')).toEqual(['#333']);
    expect(valueLiterals('padding', '12px 1.5rem')).toEqual(['12px', '1.5rem']);
    expect(valueLiterals('background', 'rgba(0, 0, 0, .5)')).toEqual(['rgba(0, 0, 0, .5)']);
    expect(valueLiterals('color', 'rebeccapurple')).toEqual(['rebeccapurple']);
    expect(valueLiterals('margin', 'var(--space-4, 12px)')).toEqual(['12px']);
    expect(valueLiterals('border', '1px solid var(--color-rule)')).toEqual(['1px']);
  });

  test('passes tokens, zero, percentages, keywords and string or url contents', () => {
    expect(valueLiterals('color', 'var(--color-ink)')).toEqual([]);
    expect(valueLiterals('margin', '0 auto')).toEqual([]);
    expect(valueLiterals('margin', '0px')).toEqual([]);
    expect(valueLiterals('width', '100%')).toEqual([]);
    expect(valueLiterals('border-color', 'transparent currentColor')).toEqual([]);
    expect(valueLiterals('content', '"#fff 12px red"')).toEqual([]);
    expect(valueLiterals('background', 'url(#pattern-12px)')).toEqual([]);
    expect(valueLiterals('font-family', 'Tan Sans, system-ui')).toEqual([]);
  });

  test('custom properties may be defined only in src/tokens.css', () => {
    expect(rulesOf(':root { --color-ink: #111; }')).toEqual([RULES.TOKEN_DEFINITION]);
    expect(rulesOf(':root { --color-ink: #111; } .a { padding: 8px }', { tokens: true })).toEqual([]);
    expect(rulesOf('.a { color: var(--color-ink); padding: var(--space-3) }')).toEqual([]);
  });
  test('an inline copy of src/tokens.css counts as the token source only when it is exact', () => {
    const tokens = ':root {\n  --color-ink: #111;\n}\n';
    const inline = `@layer base;\n/* src/tokens.css */\n${tokens.trimEnd()}\n/* src/base.css */\n.a { color: var(--color-ink) }\n`;
    const split = splitInlinedTokens(inline, tokens);
    expect(split.rest.split('\n').length).toBe(inline.split('\n').length);
    expect(rulesOf(split.rest)).toEqual([]);
    expect(rulesOf(split.tokens, { tokens: true })).toEqual([]);
    expect(split.tokens.split('\n')[3]).toBe('  --color-ink: #111;');
    expect(splitInlinedTokens(inline.replace('#111', '#222'), tokens)).toBeNull();
    expect(splitInlinedTokens('.a { color: red }', tokens)).toBeNull();
  });
});

describe('origins', () => {
  test('externalOrigin ignores relative, same-origin and data: references', () => {
    expect(externalOrigin('./assets/main.js', ORIGIN)).toBeNull();
    expect(externalOrigin('https://kuisytihar.com/x.js', ORIGIN)).toBeNull();
    expect(externalOrigin('data:font/woff2;base64,AA', ORIGIN)).toBeNull();
    expect(externalOrigin('//cdn.example.com/x.js', ORIGIN)).toBe('https://cdn.example.com');
  });

  test('page scripts, stylesheets and font preloads need an approved origin', () => {
    const html = `<html><head>
      <script src="https://www.googletagmanager.com/gtag/js"></script>
      <script type="module" src="./assets/main.js"></script>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=X">
      <link rel="preload" as="font" href="https://fonts.gstatic.com/x.woff2">
      <link rel="icon" href="https://elsewhere.example/icon.png">
    </head></html>`;
    expect(checkHtmlOrigins(html, { page: 'index.html', siteOrigin: ORIGIN, approved: [] }).map((v) => v.value)).toEqual([
      'https://www.googletagmanager.com/gtag/js',
      'https://fonts.googleapis.com/css2?family=X',
      'https://fonts.gstatic.com/x.woff2',
    ]);
    const approved = ['https://www.googletagmanager.com', 'https://fonts.googleapis.com', 'https://fonts.gstatic.com/'];
    expect(checkHtmlOrigins(html, { siteOrigin: ORIGIN, approved })).toEqual([]);
  });

  test('CSS @import and @font-face urls need an approved origin', () => {
    const css = `@import url("https://fonts.googleapis.com/css2?family=X");
@font-face { font-family: X; src: url(https://fonts.gstatic.com/x.woff2) format("woff2"); font-display: swap; }`;
    expect(rulesOf(css, { siteOrigin: ORIGIN, approved: [] })).toEqual([RULES.ORIGIN, RULES.ORIGIN]);
    expect(rulesOf(css, { siteOrigin: ORIGIN, approved: ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'] })).toEqual([]);
  });
});

describe('fonts', () => {
  test('every @font-face declares font-display: swap', () => {
    expect(rulesOf('@font-face { font-family: X; src: url(x.woff2); }')).toEqual([RULES.FONT_DISPLAY]);
    expect(rulesOf('@font-face { font-family: X; src: url(x.woff2); font-display: block; }')).toEqual([RULES.FONT_DISPLAY]);
    expect(rulesOf('@font-face { font-family: X; src: local(X), url(x.woff2); font-display: swap; }')).toEqual([]);
  });

  test('at most two distinct font files; zero passes', () => {
    expect(fontCountFindings([])).toEqual([]);
    expect(fontCountFindings(['a.woff2', 'b.woff2', 'a.woff2'])).toEqual([]);
    expect(fontCountFindings(['a.woff2', 'b.woff2', 'c.woff2'])[0].message).toBe('3 web font files; at most 2');
  });
});

describe('slop lint', () => {
  test('gradients, blur filters and backdrop-filter fail', () => {
    expect(rulesOf('.a { background-image: var(--x), repeating-linear-gradient(red, blue) }', { tokens: true })).toEqual([RULES.GRADIENT]);
    expect(rulesOf('.a { background: conic-gradient(var(--a), var(--b)) }')).toEqual([RULES.GRADIENT]);
    expect(rulesOf('.a { filter: blur(var(--space-4)) }')).toEqual([RULES.FILTER_BLUR]);
    expect(rulesOf('.a { filter: grayscale(1) }')).toEqual([]);
    expect(rulesOf('.a { backdrop-filter: saturate(2) }')).toEqual([RULES.BACKDROP_FILTER]);
    expect(rulesOf('.a { backdrop-filter: none }')).toEqual([]);
  });

  test('glow box-shadow: blur with a non-neutral colour or zero offsets', () => {
    expect(glowReason('0 8px 24px #3b82f6')).toMatch(/non-neutral/);
    expect(glowReason('0 0 12px #000')).toMatch(/halo/);
    expect(glowReason('0 0 12px 4px rgba(0, 0, 0, .3)')).toMatch(/halo/);
    expect(glowReason('0 1px 2px rgba(0, 0, 0, .2)')).toBeNull();
    expect(glowReason('0 2px 6px hsl(80 5% 10%)')).toBeNull();
    expect(glowReason('0 0 0 3px #ff0000')).toBeNull();
    const vars = new Map([['--color-accent', '#e11d48'], ['--color-focus', '#e11d48'], ['--space-0', '4px']]);
    expect(rulesOf('.a { box-shadow: 0 4px 16px var(--color-accent) }', { tokens: true, vars })).toEqual([RULES.GLOW_SHADOW]);
    expect(rulesOf('.a { box-shadow: 0 0 0 var(--space-0) var(--color-focus) }', { vars })).toEqual([]);
  });

  test('max-width media queries fail, min-width passes', () => {
    expect(rulesOf('@media (max-width: 640px) { .a { margin: 0 } }')).toEqual([RULES.MAX_WIDTH_MEDIA]);
    expect(rulesOf('@media (width < 768px) { .a { margin: 0 } }')).toEqual([RULES.MAX_WIDTH_MEDIA]);
    expect(rulesOf('@media (min-width: 768px) and (prefers-reduced-motion: reduce) { .a { margin: 0 } }')).toEqual([]);
  });

  test('@keyframes and animation fail outside the hero motion piece', () => {
    const css = '@keyframes rise { from { opacity: 0 } } .card { animation: rise var(--motion-base) var(--ease) }';
    expect(rulesOf(css)).toEqual([RULES.MOTION, RULES.MOTION]);
    expect(rulesOf(css, { heroSelectors: ['.card'] })).toEqual([]);
    expect(rulesOf('.a { animation: none } @media (prefers-reduced-motion: reduce) { * { animation-duration: 0s } }')).toEqual([]);
    expect(rulesOf('.a { transition: color var(--motion-fast) var(--ease) }')).toEqual([]);
  });
});

describe('run', () => {
  let dir;
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = undefined;
  });

  function write(path, text) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }

  const pages = [
    { outPath: 'index.html', group: 'core', frozen: false },
    { outPath: 'about.html', group: 'verification', frozen: false },
    { outPath: 'book/index.html', group: 'utility', frozen: false },
    { outPath: 'start-here.html', group: 'utility', frozen: true },
  ];

  test('lints src CSS and Core_Page inline styles, reports exempt files and a missing pairs file', () => {
    dir = mkdtempSync(join(tmpdir(), 'styles-'));
    write('src/tokens.css', ':root { --color-ink: #111; --space-4: 16px; }');
    write('src/style.css', '.a { color: var(--color-ink); padding: 12px }');
    write('src/start-here.css', '.x { background: linear-gradient(red, blue) }');
    write('dist/index.html', '<html><head><style>.b { color: red }</style></head><body><p style="margin: 4px">x</p></body></html>');
    write('dist/book/index.html', '<html><body style="color: blue"></body></html>');
    write('dist/start-here.html', '<html><body style="color: blue"></body></html>');
    const lines = [];
    const result = run({ distDir: join(dir, 'dist'), rootDir: dir, pages, siteOrigin: ORIGIN, approvedOrigins: [], log: (line) => lines.push(line) });
    expect(result.violations.map((v) => `${v.page} ${v.rule}`)).toEqual([
      'about.html missing-page',
      'src/style.css token-literal',
      'index.html token-literal',
      'index.html token-literal',
      'src/tokens.pairs.json contrast',
    ]);
    expect(result.violations.at(-1).message).toBe('contrast pairs file missing; task 21.2 writes it');
    expect(result.exempt.map((e) => e.page)).toEqual(['src/start-here.css', 'src/tokens.css', 'book/index.html', 'start-here.html']);
    expect(countByRule(result.violations)).toMatchObject({ [RULES.TOKEN_LITERAL]: 3, [RULES.CONTRAST]: 1, [RULES.GRADIENT]: 0 });
    expect(lines[0]).toMatch(/^ {2}styles per rule: contrast 1, token-literal 3, token-definition 0/);
  });

  test('checks the pairs file and the site-wide font count', () => {
    dir = mkdtempSync(join(tmpdir(), 'styles-'));
    const face = (url) => `@font-face { font-family: X; src: url(${url}); font-display: swap; }`;
    write('src/tokens.css', [face('a.woff2'), face('b.woff2'), face('c.woff2')].join('\n'));
    write('src/tokens.pairs.json', JSON.stringify({ pairs: [{ fg: '#777', bg: '#fff', use: 'body' }, { fg: '#767676', bg: '#fff', use: 'body' }] }));
    write('dist/index.html', '<html><body></body></html>');
    const result = run({ distDir: join(dir, 'dist'), rootDir: dir, pages: [pages[0]], siteOrigin: ORIGIN, approvedOrigins: [], log: () => {} });
    expect(result.violations.map((v) => `${v.page} ${v.rule} ${v.value}`)).toEqual([
      'site font-count a.woff2, b.woff2, c.woff2',
      'src/tokens.pairs.json contrast #777 on #fff',
    ]);
  });
});
