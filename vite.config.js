import { createLogger, defineConfig } from 'vite';
import { resolve } from 'node:path';
import { pages, validateManifest } from './site.manifest.js';
import { partialsPlugin } from './build/partials.js';
import { buildMarkerPlugin, collectingLogger } from './build/build-marker.js';

// Fail before building if a page record is incomplete or inconsistent.
validateManifest(pages);

const root = import.meta.dirname;

// Rollup input name for a built path: index.html -> index, book/index.html ->
// book, start-here.html -> startHere. The name sets the hashed asset names
// (assets/startHere-*.js), so it must stay stable.
function inputName(outPath) {
  const stem = outPath.replace(/\.html$/, '').replace(/\/index$/, '');
  return stem.replace(/[-/]([a-z0-9])/g, (_, char) => char.toUpperCase());
}

// One input per manifest page, except public/404.html, which Vite copies
// from public/ as is (Requirement 13.4).
const input = Object.fromEntries(
  pages
    .filter((page) => !page.file.startsWith('public/'))
    .map((page) => [inputName(page.outPath), resolve(root, page.file)]),
);

// Vite warnings are collected so the build marker step can fail on a missing
// asset (Requirement 14.1).
const { logger, warnings } = collectingLogger(createLogger());

// Relative asset base so the same build works at a domain root (kuisytihar.com)
// and at a project subpath (user.github.io/repo/). Absolute "/assets" would
// break the subpath preview.
export default defineConfig({
  base: './',
  customLogger: logger,
  plugins: [partialsPlugin(pages), buildMarkerPlugin({ pages, warnings })],
  build: {
    rollupOptions: { input },
  },
});
