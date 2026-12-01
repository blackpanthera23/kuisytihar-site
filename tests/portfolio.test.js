// Portfolio rendering (task 13.1): content data -> build/portfolio.js ->
// partials/portfolio-entries.html, rendered through the real page context
// and partials into a fixture page. Brand-like names here are made up.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { parseHTML } from 'linkedom';
import { pages } from '../site.manifest.js';
import { loadPartials, pageContext, renderPage } from '../build/partials.js';
import { adAccountTotal, loadDiagram, loadPortfolio, portfolioContext, RESULT_ROW_CLASS } from '../build/portfolio.js';

const FIXTURE = `<!doctype html>
<html lang="{{page.lang}}">
<head>
  {{> head-meta }}
</head>
<body>
  {{> header }}
  <main id="main">
    <h1>Contoh kerja</h1>
    <section>{{> portfolio-entries }}</section>
  </main>
  {{> footer }}
</body>
</html>
`;

const partials = loadPartials();
const portfolioPage = pages.find((page) => page.id === 'portfolio');
const render = (data) => {
  const context = { ...pageContext(portfolioPage, pages), ...(data ? { portfolio: portfolioContext(data) } : {}) };
  return parseHTML(renderPage(FIXTURE, context, partials)).document;
};

const entry = (order, extra = {}) => ({
  order,
  draft: true,
  category: `Kategori ${order}`,
  context: `Konteks ${order}.`,
  work: `Kerja ${order}.`,
  decision_logic: `Logik ${order}.`,
  artifact: null,
  adAccountCount: order,
  hasPermissionRecord: false,
  resultFigures: [],
  ...extra,
});

const figure = (direction, extra = {}) => ({
  label: 'Kos per lead',
  value: direction === 'gain' ? 'RM12' : 'RM40',
  source_system: 'Sistem Ujian',
  extracted: '2026-11-01',
  window: '1 Okt hingga 31 Okt 2026',
  direction,
  source_record: 'claims/sources/contoh.md',
  ...extra,
});

const data = (entries, extra = {}) => ({ orderNote: 'Disusun ikut nombor.', showAdAccountCount: false, entries, ...extra });
const orders = (document) => [...document.querySelectorAll('[data-portfolio-entry]')].map((node) => node.getAttribute('data-order'));

describe('portfolio rendering', () => {
  test('renders the entries in order and states the order of the list', () => {
    const document = render(data([entry(3), entry(1), entry(2)]));
    expect(orders(document)).toEqual(['1', '2', '3']);
    expect(document.querySelector('[data-portfolio-order]').textContent).toBe('Disusun ikut nombor.');
    const first = document.querySelector('[data-portfolio-entry]');
    expect(first.querySelector('h3').textContent).toBe('Kategori 1');
    // Task 22.2: the context is a line under the heading; work and decision logic stay dt/dd rows.
    expect(first.querySelector('.portfolio-entry__context').textContent).toBe('Konteks Konteks 1.');
    expect([...first.querySelectorAll('dd')].map((dd) => dd.textContent)).toEqual(['Kerja 1.', 'Logik 1.']);
  });

  test('computes one ad account count as the sum, null excluded, shown only when enabled', () => {
    const entries = [entry(1, { adAccountCount: 2 }), entry(2, { adAccountCount: null }), entry(3, { adAccountCount: 5 })];
    expect(adAccountTotal(entries)).toEqual({ total: 7, unknown: 1 });
    expect(render(data(entries)).querySelector('[data-ad-account-total]')).toBeNull();
    const shown = render(data(entries, { showAdAccountCount: true })).querySelectorAll('[data-ad-account-total]');
    expect(shown).toHaveLength(1);
    expect(shown[0].textContent).toBe('7');
  });

  test('omits the table and details control when an entry has no rows', () => {
    const document = render(data([entry(1), entry(2, { hasPermissionRecord: true, resultFigures: [figure('gain')] })]));
    const [empty, withRows] = document.querySelectorAll('[data-portfolio-entry]');
    expect(empty.querySelector('table, details')).toBeNull();
    expect(empty.getAttribute('data-anonymized')).toBe('true');
    expect(withRows.getAttribute('data-anonymized')).toBe('false');
    expect(withRows.querySelectorAll('details table tbody tr')).toHaveLength(1);
  });

  test('never renders figures for an entry without a Permission_Record', () => {
    const document = render(data([entry(1, { resultFigures: [figure('gain')] })]));
    const node = document.querySelector('[data-portfolio-entry]');
    expect(node.getAttribute('data-anonymized')).toBe('true');
    expect(node.querySelector('[data-result-figure], table, details')).toBeNull();
  });

  test('every figure shows its source system, extraction date and window; a loss looks like a gain', () => {
    const document = render(data([entry(1, { hasPermissionRecord: true, resultFigures: [figure('gain'), figure('loss')] })]));
    const rows = [...document.querySelectorAll('[data-result-figure]')];
    expect(rows.map((row) => row.getAttribute('data-direction'))).toEqual(['gain', 'loss']);
    for (const row of rows) {
      expect(row.getAttribute('class')).toBe(RESULT_ROW_CLASS);
      expect(row.querySelector('[data-source-system]').textContent).toBe('Sistem Ujian');
      expect(row.querySelector('[data-extracted] time').getAttribute('datetime')).toBe('2026-11-01');
      expect(row.querySelector('[data-window]').textContent).toBe('1 Okt hingga 31 Okt 2026');
    }
    expect(rows.map((row) => row.querySelectorAll('td')[1].textContent)).toEqual(['Untung', 'Rugi']);
    expect(document.querySelector('table').getAttribute('aria-label')).toContain('Kategori 1');
  });

  test('bad data fails the build with a message naming the entry', () => {
    const noWindow = entry(1, { hasPermissionRecord: true, resultFigures: [figure('loss', { window: '' })] });
    expect(() => portfolioContext(data([noWindow]))).toThrow(/entry order 1: result figure needs window/);
    expect(() => portfolioContext(data([entry(1), entry(1)]))).toThrow(/order is used twice/);
    expect(() => portfolioContext(data([entry(1)], { orderNote: '' }))).toThrow(/orderNote/);
  });

  test('an SVG artifact under content/diagrams/ is inlined in a figure, with no img', () => {
    const document = render(data([entry(1, { artifact: 'content/diagrams/portfolio-1.svg' }), entry(2)]));
    const [withDiagram, without] = document.querySelectorAll('[data-portfolio-entry]');
    const svg = withDiagram.querySelector('figure.portfolio-entry__diagram > svg');
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label').trim()).not.toBe('');
    expect(withDiagram.querySelector('img')).toBeNull();
    expect(without.querySelector('figure, img, svg')).toBeNull();
  });

  test('each entry and the order sentence carry a claim id', () => {
    const document = render(data([entry(2), entry(1)]));
    const ids = [...document.querySelectorAll('[data-portfolio-entry]')].map((node) => node.getAttribute('data-claim'));
    expect(ids).toEqual(['portfolio-entry-1', 'portfolio-entry-2']);
    expect(document.querySelector('[data-portfolio-order]').getAttribute('data-claim')).toBe('portfolio-order');
  });

  test('a diagram that breaks the rules fails the build, naming the entry', () => {
    const dir = mkdtempSync(join(tmpdir(), 'kdh-diagram-'));
    const write = (name, markup) => {
      mkdirSync(join(dir, 'content/diagrams'), { recursive: true });
      writeFileSync(join(dir, 'content/diagrams', name), markup);
      return `content/diagrams/${name}`;
    };
    const ok = '<svg viewBox="0 0 10 10" role="img" aria-label="Rajah"><rect stroke="currentColor"/></svg>';
    expect(loadDiagram(write('ok.svg', ok), 'entry order 1', dir)).toBe(ok);
    const bad = [
      ['hex.svg', '<svg role="img" aria-label="Rajah"><rect stroke="#ff0000"/></svg>', /hex colour/],
      ['style.svg', '<svg role="img" aria-label="Rajah"><rect style="fill:red"/></svg>', /style attribute/],
      ['norole.svg', '<svg aria-label="Rajah"><rect/></svg>', /role="img"/],
      ['nolabel.svg', '<svg role="img" aria-label=" "><rect/></svg>', /aria-label/],
      ['id.svg', '<svg role="img" aria-label="Rajah"><rect id="a"/></svg>', /an id/],
    ];
    for (const [name, markup, message] of bad) {
      expect(() => loadDiagram(write(name, markup), 'entry order 3', dir)).toThrow(message);
    }
    expect(() => loadDiagram('content/diagrams/missing.svg', 'entry order 4', dir)).toThrow(/entry order 4: diagram .* cannot be read/);
    expect(() => loadDiagram('img/plate.svg', 'entry order 5', dir)).toThrow(/entry order 5: diagram path/);
    rmSync(dir, { recursive: true, force: true });
  });

  test('content/portfolio.yaml renders anonymized entries, except one with a Permission_Record, and no tables', () => {
    const real = loadPortfolio();
    const context = pageContext(portfolioPage, pages);
    expect(context.portfolio.adAccountCount).toBe(adAccountTotal(real.entries).total);
    const document = render(null);
    const nodes = [...document.querySelectorAll('[data-portfolio-entry]')];
    expect(nodes).toHaveLength(real.entries.length);
    expect(orders(document)).toEqual([...real.entries].map((e) => String(e.order)).sort((a, b) => a - b));
    for (const node of nodes) {
      const permitted = real.entries.find((e) => String(e.order) === node.getAttribute('data-order')).hasPermissionRecord === true;
      expect(node.getAttribute('data-anonymized')).toBe(permitted ? 'false' : 'true');
    }
    expect(document.querySelector('[data-portfolio-entry] table, [data-portfolio-entry] details')).toBeNull();
  });
});

describe('pageContext', () => {
  test('only the portfolio page gets the portfolio context', () => {
    expect(pageContext(portfolioPage, pages)).toHaveProperty('portfolio');
    expect(pageContext(pages.find((page) => page.id === 'home'), pages)).not.toHaveProperty('portfolio');
  });
});
