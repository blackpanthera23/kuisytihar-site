// Byte budget audit (loop week 0; Requirement 8.3, tasks 18.3 and 18.6).
//
// Fails when a built page goes over a budget of the spec:
//   - CSS plus JavaScript, after gzip: 150 KB
//   - images in the first viewport: 400 KB
// Requirement 8.3 sets both for the home page. Here they hold for every page
// in the manifest, frozen pages included, because weight is not content.
//
// Nothing is rendered. audits/lib/weight.js says exactly what counts as CSS
// and JavaScript, and which markup facts make an image a first-viewport image.
//
// Decisions:
//   - 1 KB is 1000 bytes, the smaller reading of the spec and the unit Vite
//     prints.
//   - A file the audit cannot measure (missing from dist/, or on another
//     origin) is a violation, so an unknown weight never counts as zero. The
//     two things weight.js cannot see are listed as limits in its header.
//   - There is no exception list: on 2026-12-25 every page is within both
//     budgets. The budgets are the spec's; do not raise them to pass.
//   - The Lighthouse targets (Performance, LCP, CLS, TBT) need a browser and
//     are not checked here.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { pages as manifestPages, SITE_ORIGIN } from '../site.manifest.js';
import { parseDocument } from './lib/html.js';
import { listFiles } from './lib/resolve.js';
import { cssJsWeight, distReader, imageWeight } from './lib/weight.js';

export const RULES = Object.freeze({
  CSS_JS: 'css-js',
  FIRST_VIEW_IMAGES: 'first-view-images',
  UNMEASURED: 'unmeasured',
  MISSING_PAGE: 'missing-page',
});

export const BUDGETS = Object.freeze({ cssJsGzip: 150_000, firstViewImages: 400_000 });

export const formatKb = (bytes) => `${(bytes / 1000).toFixed(1)} KB`;

const heaviest = (items, key) =>
  [...items].sort((a, b) => b[key] - a[key]).slice(0, 3).map((item) => `${item.path} ${formatKb(item[key])}`).join(', ');

// Findings for the measured weights of one page.
export function budgetFindings({ cssJs, images }, budgets = BUDGETS) {
  const out = [];
  if (cssJs.gzip > budgets.cssJsGzip) {
    out.push({
      element: 'CSS and JavaScript',
      value: cssJs.gzip,
      message: `${formatKb(cssJs.gzip)} after gzip, over ${formatKb(budgets.cssJsGzip)}; heaviest: ${heaviest(cssJs.items, 'gzip')}`,
      rule: RULES.CSS_JS,
    });
  }
  if (images.firstView > budgets.firstViewImages) {
    out.push({
      element: 'first-viewport images',
      value: images.firstView,
      message: `${formatKb(images.firstView)}, over ${formatKb(budgets.firstViewImages)}; heaviest: ${heaviest(images.firstViewItems, 'bytes')}`,
      rule: RULES.FIRST_VIEW_IMAGES,
    });
  }
  for (const value of new Set([...cssJs.missing, ...images.missing])) {
    out.push({ element: 'file', value, message: 'cannot be measured: not in dist/, or on another origin', rule: RULES.UNMEASURED });
  }
  return out;
}

// Context, passed by the audit runner: distDir, pages, siteOrigin, files; log
// takes the per-page numbers. Returns { violations, exempt }.
export function run(context = {}) {
  const { distDir = 'dist', pages = manifestPages, siteOrigin = SITE_ORIGIN, log = console.log } = context;
  const files = context.files ?? listFiles(distDir);
  const read = distReader(distDir);
  const violations = [];
  for (const page of pages) {
    const { outPath } = page;
    const path = join(distDir, outPath);
    if (!existsSync(path)) {
      violations.push({ page: outPath, element: 'file', value: '', message: `${path} does not exist`, rule: RULES.MISSING_PAGE });
      continue;
    }
    const document = parseDocument(readFileSync(path, 'utf8'));
    const options = { outPath, files, read, siteOrigin };
    const weights = { cssJs: cssJsWeight(document, options), images: imageWeight(document, options) };
    log(`  ${outPath}: CSS+JS ${formatKb(weights.cssJs.gzip)} gzip, first-viewport images ${formatKb(weights.images.firstView)}`);
    violations.push(...budgetFindings(weights).map((item) => ({ page: outPath, ...item })));
  }
  return { violations, exempt: [] };
}
