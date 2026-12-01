// Build marker and output checks (task 9.1; Requirements 14.1, 15.9;
// design.md "Site constants and build marker" and "Error Handling,
// Build-time").
//
// After Vite writes dist/, the closeBundle step:
//   1. adds <meta name="build-commit" content="<sha>"> to the <head> of every
//      built HTML file except frozen pages (public/404.html included, since
//      Vite copies it into dist/), so the post-release check can tell a fresh
//      build from a cached one;
//   2. fails the build if a "{{" or "}}" survives in one of those files (an
//      unexpanded partial or unsubstituted variable);
//   3. fails the build if Vite warned about a missing or unresolved asset.
//
// The SHA is GITHUB_SHA in CI, else `git rev-parse HEAD`. A build with no
// valid 40-character SHA fails with a message naming both sources.
//
// Known gap, recorded rather than worked around: Vite stays silent when an
// <img>, <video> or poster URL in HTML points at a missing file (it leaves the
// URL unchanged), so check 3 cannot see those. audits/links.js reports them.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SHA = /^[0-9a-f]{40}$/;

// Vite's wording for an asset it could not find or resolve.
export const MISSING_ASSET =
  /didn't resolve at build time|doesn't exist at build time|could not resolve|failed to resolve|unresolved import/i;

const BUILD_COMMIT_TAG = /<meta\s+name=["']build-commit["'][^>]*>/i;

function gitHead(cwd) {
  return execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

// The commit SHA for the marker. `git` is a function returning the output of
// `git rev-parse HEAD`.
export function resolveCommit(env, git) {
  if (env.GITHUB_SHA) {
    if (!SHA.test(env.GITHUB_SHA)) {
      throw new Error(`build-commit: GITHUB_SHA "${env.GITHUB_SHA}" is not a 40-character hex SHA`);
    }
    return env.GITHUB_SHA;
  }
  let output;
  try {
    output = String(git()).trim();
  } catch (error) {
    throw new Error(`build-commit: no commit SHA; GITHUB_SHA is unset and git rev-parse HEAD failed: ${error.message}`);
  }
  if (!SHA.test(output)) {
    throw new Error(`build-commit: no commit SHA; GITHUB_SHA is unset and git rev-parse HEAD gave "${output}"`);
  }
  return output;
}

// Adds (or replaces) the marker as its own line just before </head>.
export function insertBuildCommit(html, sha) {
  const tag = `<meta name="build-commit" content="${sha}">`;
  if (BUILD_COMMIT_TAG.test(html)) return html.replace(BUILD_COMMIT_TAG, tag);
  const line = /^([ \t]*)<\/head>/im;
  if (line.test(html)) return html.replace(line, (_, indent) => `${indent}  ${tag}\n${indent}</head>`);
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${tag}</head>`);
  throw new Error('build-commit: no </head> to put the marker in');
}

// Every line that still holds a Handlebars token: [{ line, text }].
export function findTemplateTokens(html) {
  const found = [];
  html.split('\n').forEach((text, index) => {
    if (text.includes('{{') || text.includes('}}')) found.push({ line: index + 1, text: text.trim().slice(0, 120) });
  });
  return found;
}

// Wraps a Vite logger so every warning is also kept in `warnings`. Pass the
// logger as `customLogger` in vite.config.js.
export function collectingLogger(logger) {
  const warnings = [];
  for (const method of ['warn', 'warnOnce']) {
    const original = logger[method];
    logger[method] = (message, options) => {
      warnings.push(String(message));
      return original(message, options);
    };
  }
  return { logger, warnings };
}

export function buildMarkerPlugin({ pages, warnings, env = process.env }) {
  let root;
  let outDir;
  let failed = false;
  const frozen = new Set(pages.filter((page) => page.frozen).map((page) => page.outPath));

  return {
    name: 'kdh-build-marker',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },
    // An earlier failure is already reported; do not mask it.
    buildEnd(error) {
      if (error) failed = true;
    },
    renderError() {
      failed = true;
    },
    closeBundle() {
      if (failed) return;
      const sha = resolveCommit(env, () => gitHead(root));
      const problems = warnings
        .filter((message) => MISSING_ASSET.test(message))
        .map((message) => `Vite warned about a missing asset: ${message.trim()}`);

      const htmlFiles = readdirSync(outDir, { recursive: true })
        .map((file) => String(file).split('\\').join('/'))
        .filter((file) => file.endsWith('.html') && !frozen.has(file))
        .sort();
      for (const file of htmlFiles) {
        const path = join(outDir, file);
        const html = readFileSync(path, 'utf8');
        for (const token of findTemplateTokens(html)) {
          problems.push(`dist/${file}:${token.line}: template token left in output: ${token.text}`);
        }
        writeFileSync(path, insertBuildCommit(html, sha));
      }

      if (problems.length > 0) throw new Error(`build check failed:\n- ${problems.join('\n- ')}`);
    },
  };
}
