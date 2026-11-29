// URL resolution for the audit library (task 6.1).
//
// resolveUrl is pure: given the set of files in the built site, it maps a URL
// reference to the file GitHub Pages would serve, the way GitHub Pages serves
// a static site. listFiles is the one impure helper (it reads dist/), kept
// here so the link audit (task 7.1) and the runner share one implementation.
//
// GitHub Pages serving rules, confirmed against its documented behaviour:
//   /file        -> file.html            (extensionless path to the .html file)
//   /folder      -> folder/index.html    (a directory redirects to add the
//                                          trailing slash, then serves index)
//   /folder/     -> folder/index.html
//   /file/       -> 404                   (a trailing slash on a file does not
//                                          fall back to file.html)
//   /            -> index.html
// When both file.html and file/index.html exist, the .html file wins.
//
// Same-origin absolute URLs resolve to local files. The single local origin is
// SITE_ORIGIN (https://kuisytihar.com); the design names no http:// or www.
// variant, so those and every other origin return an external marker. Relative
// references resolve against the referring page's directory. Query strings and
// fragments are stripped before resolution; percent-encoding is decoded; a
// path that would climb above the site root is rejected as an escape.
//
// Result kinds:
//   internal  a reference into the site. target is the dist-relative file, or
//             null when nothing matches (a broken reference). fragment carries
//             any #id. rootAbsolute and absolute flag how it was written.
//   fragment  an in-page anchor (#id). target is the referring page.
//   external  an absolute URL on another origin.
//   scheme    a non-http(s) scheme: mailto, tel, javascript, data, and so on.
//   empty     an empty or whitespace-only reference.
//   invalid   malformed, or a path that escapes the site root (see reason).

import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { SITE_ORIGIN } from '../../site.manifest.js';

// A scheme is letters, then letters/digits/+/-/., then a colon (RFC 3986).
const SCHEME = /^([a-zA-Z][a-zA-Z0-9+.-]*):/;

// Lists every file under distDir as a Set of posix paths relative to distDir,
// e.g. "index.html", "book/index.html", "assets/main-abc.js".
export function listFiles(distDir) {
  const files = new Set();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) files.add(relative(distDir, full).split(sep).join('/'));
    }
  };
  walk(distDir);
  return files;
}

function decodeStrict(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
}

// Splits a reference into its path, dropping the query and fragment. The
// fragment (without '#') is returned decoded, or the raw fragment if it will
// not decode.
function splitRefParts(ref) {
  let rest = ref;
  let fragment = null;
  const hash = rest.indexOf('#');
  if (hash !== -1) {
    fragment = rest.slice(hash + 1);
    rest = rest.slice(0, hash);
  }
  const query = rest.indexOf('?');
  if (query !== -1) rest = rest.slice(0, query);
  return { path: rest, fragment: fragment === null ? null : decodeStrict(fragment) ?? fragment };
}

// The directory segments of a built path, without the file name.
// "book/index.html" -> ["book"]; "index.html" -> [].
function dirSegments(outPath) {
  const segments = String(outPath).split('/');
  segments.pop();
  return segments.filter((segment) => segment !== '' && segment !== '.');
}

// Maps a normalized dist-relative request path to a file, following the
// GitHub Pages rules above. Returns the file or null.
function mapToFile(requestedPath, trailingSlash, files) {
  if (requestedPath === '' || trailingSlash) {
    const candidate = requestedPath === '' ? 'index.html' : `${requestedPath}/index.html`;
    return files.has(candidate) ? candidate : null;
  }
  if (files.has(requestedPath)) return requestedPath;
  if (files.has(`${requestedPath}.html`)) return `${requestedPath}.html`;
  if (files.has(`${requestedPath}/index.html`)) return `${requestedPath}/index.html`;
  return null;
}

function sameOrigin(parsed, siteOrigin) {
  try {
    const site = new URL(siteOrigin);
    return parsed.protocol === site.protocol && parsed.host === site.host;
  } catch {
    return false;
  }
}

// Resolves a path portion (relative or root-absolute) against the referring
// page. Shared by relative references and by same-origin absolute URLs, whose
// pathname is treated as root-absolute.
function resolvePath(pathPart, fragment, raw, { fromOutPath, files, extra }) {
  const decodedPath = decodeStrict(pathPart);
  if (decodedPath === null) return { kind: 'invalid', raw, reason: 'bad-encoding' };

  const rootAbsolute = decodedPath.startsWith('/');

  // An empty relative path (e.g. "?q" or "") points at the referring page.
  if (decodedPath === '') {
    const target = fromOutPath || 'index.html';
    return {
      kind: 'internal',
      raw,
      target: files.has(target) ? target : null,
      exists: files.has(target),
      requested: target,
      fragment,
      rootAbsolute: false,
      ...extra,
    };
  }

  const trailingSlash = decodedPath.endsWith('/');
  const baseSegments = rootAbsolute ? [] : dirSegments(fromOutPath);
  const stack = [...baseSegments];
  for (const segment of decodedPath.split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') {
      if (stack.length === 0) {
        return { kind: 'invalid', raw, reason: 'escapes-dist', rootAbsolute, ...extra };
      }
      stack.pop();
    } else {
      stack.push(segment);
    }
  }
  const requested = stack.join('/');
  const target = mapToFile(requested, trailingSlash, files);
  return {
    kind: 'internal',
    raw,
    target,
    exists: target !== null,
    requested,
    fragment,
    rootAbsolute,
    ...extra,
  };
}

// Resolves one URL reference. See the module comment for the result kinds.
export function resolveUrl(ref, { fromOutPath = '', files = new Set(), siteOrigin = SITE_ORIGIN } = {}) {
  if (typeof ref !== 'string') return { kind: 'invalid', raw: ref, reason: 'not-a-string' };

  const trimmed = ref.trim();
  if (trimmed === '') return { kind: 'empty', raw: ref };

  if (trimmed.startsWith('#')) {
    return {
      kind: 'fragment',
      raw: ref,
      target: fromOutPath || 'index.html',
      fragment: decodeStrict(trimmed.slice(1)) ?? trimmed.slice(1),
    };
  }

  const schemeMatch = trimmed.match(SCHEME);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme === 'http' || scheme === 'https') {
      let parsed;
      try {
        parsed = new URL(trimmed);
      } catch {
        return { kind: 'invalid', raw: ref, reason: 'bad-url' };
      }
      if (!sameOrigin(parsed, siteOrigin)) {
        return { kind: 'external', raw: ref, url: trimmed, origin: parsed.origin };
      }
      const { path, fragment } = splitRefParts(parsed.pathname + parsed.search + parsed.hash);
      return resolvePath(path === '' ? '/' : path, fragment, ref, {
        fromOutPath: '',
        files,
        extra: { origin: parsed.origin, absolute: true },
      });
    }
    return { kind: 'scheme', raw: ref, scheme };
  }

  // A protocol-relative URL (//host/path) names another host, not a local file.
  if (trimmed.startsWith('//')) {
    let origin = null;
    try {
      origin = new URL(`https:${trimmed}`).origin;
    } catch {
      origin = null;
    }
    return { kind: 'external', raw: ref, url: `https:${trimmed}`, origin };
  }

  const { path, fragment } = splitRefParts(trimmed);
  return resolvePath(path, fragment, ref, { fromOutPath, files, extra: {} });
}
