// Portfolio context for the Handlebars render (task 13.1; Requirements 10.2,
// 10.6, 10.7, 10.9, 10.10 and 10.11; design.md "PortfolioEntry").
//
// content/portfolio.yaml holds the entries. portfolioContext() turns them
// into the `portfolio` object that partials/portfolio-entries.html reads:
//
//   - entries sorted by `order` (ascending; the YAML order breaks no ties
//     because orders must be unique)
//   - adAccountCount: the sum of every non-null adAccountCount, anonymized
//     entries included, and adAccountCountUnknown: how many entries have null
//   - per entry, hasRows: true only when the entry has a row to show, so the
//     partial renders a table and details control only then
//   - an entry without a Permission_Record is rendered as an Anonymized_Entry
//     and its result figures are never passed on, whatever the YAML says
//   - every result figure carries its source system, extraction date and time
//     window; one missing any of them fails the build
//   - gains and losses get the same class; only data-direction and the text
//     label differ, so losses are shown with the same prominence
//
// Problems in the data throw, so a bad entry fails the build with a message
// that names the entry. The portfolio audit (audits/portfolio.js) checks the
// same file independently.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

export const PORTFOLIO_FILE = fileURLToPath(new URL('../content/portfolio.yaml', import.meta.url));

export const DIRECTION_LABELS = Object.freeze({ gain: 'Untung', loss: 'Rugi' });

// One class for every result row: a loss looks exactly like a gain.
export const RESULT_ROW_CLASS = 'result-figure';

const REQUIRED_TEXT = Object.freeze(['category', 'context', 'work', 'decision_logic']);
const FIGURE_TEXT = Object.freeze(['label', 'value', 'source_system', 'extracted', 'window']);

function fail(where, message) {
  throw new Error(`portfolio: ${where}: ${message}`);
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Reads and parses content/portfolio.yaml.
export function loadPortfolio(path = PORTFOLIO_FILE) {
  return parseYaml(readFileSync(path, 'utf8'));
}

// The one published ad-account count: the sum of the integer counts, with
// nulls (count not known) excluded and counted separately.
export function adAccountTotal(entries) {
  let total = 0;
  let unknown = 0;
  for (const entry of entries) {
    const count = entry?.adAccountCount;
    if (count === null || count === undefined) unknown += 1;
    else total += count;
  }
  return { total, unknown };
}

function figureRow(figure, where) {
  for (const field of FIGURE_TEXT) {
    if (text(figure?.[field]) === '') fail(where, `result figure needs ${field}`);
  }
  if (!(figure.direction in DIRECTION_LABELS)) fail(where, 'result figure direction must be "gain" or "loss"');
  return {
    label: text(figure.label),
    value: text(figure.value),
    sourceSystem: text(figure.source_system),
    extracted: text(figure.extracted),
    window: text(figure.window),
    direction: figure.direction,
    directionLabel: DIRECTION_LABELS[figure.direction],
    rowClass: RESULT_ROW_CLASS,
  };
}

function entryContext(entry) {
  const where = `entry order ${entry?.order}`;
  if (!Number.isInteger(entry?.order) || entry.order < 1) fail(where, 'order must be a positive integer');
  for (const field of REQUIRED_TEXT) {
    if (text(entry[field]) === '') fail(where, `${field} must be a non-empty string`);
  }
  const count = entry.adAccountCount;
  if (count !== null && count !== undefined && !(Number.isInteger(count) && count >= 0)) {
    fail(where, 'adAccountCount must be a non-negative integer or null');
  }
  if (entry.artifact !== null && entry.artifact !== undefined && text(entry.artifact) === '') {
    fail(where, 'artifact must be a path or null');
  }
  const permitted = entry.hasPermissionRecord === true;
  const figures = Array.isArray(entry.resultFigures) ? entry.resultFigures : [];
  const rows = permitted ? figures.map((figure) => figureRow(figure, where)) : [];
  return {
    order: entry.order,
    category: text(entry.category),
    context: text(entry.context),
    work: text(entry.work),
    decisionLogic: text(entry.decision_logic),
    artifact: entry.artifact ? text(entry.artifact) : null,
    adAccountCount: count ?? null,
    anonymized: !permitted,
    hasRows: rows.length > 0,
    rows,
  };
}

// The `portfolio` object of the portfolio page's Handlebars context.
export function portfolioContext(data) {
  if (data === null || typeof data !== 'object' || !Array.isArray(data.entries)) {
    fail('content/portfolio.yaml', 'expected a mapping with an entries list');
  }
  if (text(data.orderNote) === '') fail('content/portfolio.yaml', 'orderNote must state the order of the list');
  const entries = data.entries.map(entryContext).sort((a, b) => a.order - b.order);
  for (let i = 1; i < entries.length; i += 1) {
    if (entries[i].order === entries[i - 1].order) fail(`entry order ${entries[i].order}`, 'order is used twice');
  }
  const { total, unknown } = adAccountTotal(data.entries);
  return {
    orderNote: text(data.orderNote),
    showAdAccountCount: data.showAdAccountCount === true,
    adAccountCount: total,
    adAccountCountUnknown: unknown,
    entries,
  };
}
