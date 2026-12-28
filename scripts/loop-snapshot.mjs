// Weekly snapshot of the site as one JSON document (loop week 0, 2026-12-25).
// The Monday improvement loop runs this before and after a change and compares
// the two documents. README.md, "Weekly improvement loop", says how.
//
//   npm run build                              the snapshot reads dist/
//   npm run --silent loop:snapshot             print the JSON to stdout
//   npm run loop:snapshot -- --out <file>      also write it to <file>
//   npm run loop:snapshot -- --live            also measure the live site
//
// Without --live nothing leaves this machine. With --live the script fetches
// the public URLs of the sitemap and asks the public PageSpeed Insights API
// (v5) about three of them. It sends nothing else, except Akmal's API key to
// that API when there is one (see pagespeedKey). The key is never printed or
// written to a file. A number that could not be measured is recorded as { status: "unavailable", reason }, never
// guessed. The only file it ever writes is the one --out names. A relative
// name starts at the folder the command was typed in, also through npm.
//
// Byte counts are of the files in dist/. "gzip" is zlib at its default level.
// audits/lib/weight.js says what counts as CSS, JavaScript and images.
//
// Exit codes: 0 snapshot printed (an unavailable live number is not a
// failure), 2 bad arguments, no folder for --out, dist/ missing or incomplete,
// or the --out file could not be written (the JSON is printed first).

import { execFileSync } from 'node:child_process';
import { existsSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

import { jsonLdBlocks } from '../audits/meta.js';
import { parseDocument } from '../audits/lib/html.js';
import { listFiles, resolveUrl } from '../audits/lib/resolve.js';
import { cssJsWeight, distReader, imageWeight } from '../audits/lib/weight.js';
import { loadPosts } from '../build/blog.js';
import { pages as manifestPages, SITE_ORIGIN } from '../site.manifest.js';

const ROOT = resolve(import.meta.dirname, '..');
const USAGE = 'usage: node scripts/loop-snapshot.mjs [--live] [--out <file>]';

// Reference: https://developers.google.com/speed/docs/insights/rest/v5/pagespeedapi/runpagespeed
export const PAGESPEED_ENDPOINT = 'https://pagespeedonline.googleapis.com/pagespeedonline/v5/runPagespeed';
const PAGE_TIMEOUT_MS = 30_000;
const PAGESPEED_TIMEOUT_MS = 120_000;

// ---------------------------------------------------------------------------
// Facts from the build

export function sitemapUrls(xml) {
  return [...String(xml).matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) => match[1].replaceAll('&amp;', '&'));
}

// Words a reader sees in the lead and the text of an article: link addresses
// and the "```mesej" or "```kira" markers do not count.
export function wordCount(post) {
  const text = `${post.lead} ${post.body}`.replace(/\]\([^)\s]*\)/g, ']').replace(/^```\w*/gm, '');
  return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

export function structuredDataTypes(document) {
  const types = new Set();
  const visit = (value) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') {
      for (const type of [value['@type'] ?? []].flat()) types.add(type);
      Object.values(value).forEach(visit);
    }
  };
  for (const text of jsonLdBlocks(document)) visit(JSON.parse(text));
  return [...types].sort();
}

// The built pages that the links inside root lead to, without outPath itself.
export function linkedPages(root, { outPath, files, siteOrigin = SITE_ORIGIN }) {
  const targets = new Set();
  for (const link of root.querySelectorAll('a[href]')) {
    const { kind, target } = resolveUrl(link.getAttribute('href'), { fromOutPath: outPath, files, siteOrigin });
    if (kind === 'internal' && target && target !== outPath) targets.add(target);
  }
  return [...targets].sort();
}

// The text of an article as written, without the template's own links
// (breadcrumb, closing box, side rail).
const ARTICLE_BODY = '.artikel__teks';

export function buildSnapshot({ distDir, pages = manifestPages, posts = loadPosts(), siteOrigin = SITE_ORIGIN, now = new Date(), commit = null }) {
  const files = listFiles(distDir);
  const read = distReader(distDir);
  const text = (path) => {
    const buffer = read(path);
    if (!buffer) throw new Error(`${join(distDir, path)} does not exist; run npm run build`);
    return buffer.toString('utf8');
  };

  const urls = sitemapUrls(text('sitemap.xml'));
  const documents = new Map();
  const load = (path) => {
    if (!documents.has(path)) documents.set(path, parseDocument(text(path)));
    return documents.get(path);
  };

  const pageRows = urls.map((url) => {
    const page = pages.find((item) => `${siteOrigin}${item.url}` === url);
    if (!page) throw new Error(`${url} is in the sitemap but not in site.manifest.js; run npm run build`);
    const { outPath } = page;
    const document = load(outPath);
    const options = { outPath, files, read, siteOrigin };
    const cssJs = cssJsWeight(document, options);
    const images = imageWeight(document, options);
    const html = read(outPath);
    return {
      url,
      file: outPath,
      html: { bytes: html.length, gzip: gzipSync(html).length },
      cssJs: { bytes: cssJs.bytes, gzip: cssJs.gzip },
      images: { count: images.count, smallestBytes: images.smallest, largestBytes: images.largest, firstViewBytes: images.firstView },
      unmeasured: [...cssJs.missing, ...images.missing],
      structuredData: structuredDataTypes(document),
    };
  });

  const postPath = (post) => `blog/${post.slug}/index.html`;
  const home = linkedPages(load('index.html'), { outPath: 'index.html', files, siteOrigin });
  const articles = posts.map((post) => {
    const body = load(postPath(post)).querySelector(ARTICLE_BODY);
    if (!body) throw new Error(`${postPath(post)} has no ${ARTICLE_BODY}; update scripts/loop-snapshot.mjs with the new article markup`);
    return {
      slug: post.slug,
      date: post.date,
      updated: post.updated,
      words: wordCount(post),
      bodyLinks: linkedPages(body, { outPath: postPath(post), files, siteOrigin }),
    };
  });

  return {
    // The calendar day in Malaysia, where the loop runs.
    date: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now),
    generatedAt: now.toISOString(),
    commit,
    // The commit dist/ was built from. A stale build shows as a difference.
    buildCommit: load('index.html').querySelector('meta[name="build-commit"]')?.getAttribute('content') ?? null,
    sitemapUrlCount: urls.length,
    articles,
    pages: pageRows,
    internalLinks: {
      articlesLinkedFromHome: posts.filter((post) => home.includes(postPath(post))).map((post) => post.slug),
      articlesWithoutBodyLink: articles.filter((article) => article.bodyLinks.length === 0).map((article) => article.slug),
    },
  };
}

// ---------------------------------------------------------------------------
// Facts from the live site (--live)

const unavailable = (reason) => ({ status: 'unavailable', reason: String(reason).replace(/\s+/g, ' ').trim() });

function failure(error) {
  return error.cause?.message ? `${error.message}: ${error.cause.message}` : error.message;
}

// Status and timing of one URL. Redirects are recorded, not followed.
export async function probe(url, { fetch = globalThis.fetch, clock = () => performance.now() } = {}) {
  const start = clock();
  try {
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(PAGE_TIMEOUT_MS) });
    const headersMs = Math.round(clock() - start);
    await response.arrayBuffer();
    return { url, status: response.status, headersMs, totalMs: Math.round(clock() - start), headers: response.headers };
  } catch (error) {
    return { url, ...unavailable(failure(error)) };
  }
}

// The lab numbers in a PageSpeed Insights response, or an unavailable record.
export function pagespeedNumbers(data) {
  const result = data?.lighthouseResult;
  if (!result) return unavailable('the response has no lighthouseResult');
  if (result.runtimeError?.code && result.runtimeError.code !== 'NO_ERROR') {
    return unavailable(`Lighthouse ${result.runtimeError.code}: ${result.runtimeError.message ?? ''}`);
  }
  const score = result.categories?.performance?.score;
  const metric = (id) => result.audits?.[id]?.numericValue;
  const values = {
    performance: typeof score === 'number' ? Math.round(score * 100) : undefined,
    lcpMs: metric('largest-contentful-paint'),
    cls: metric('cumulative-layout-shift'),
    tbtMs: metric('total-blocking-time'),
  };
  const absent = Object.keys(values).filter((key) => typeof values[key] !== 'number');
  if (absent.length > 0) return unavailable(`the response has no ${absent.join(', ')}`);
  return {
    status: 'ok',
    performance: values.performance,
    lcpMs: Math.round(values.lcpMs),
    cls: Number(values.cls.toFixed(3)),
    tbtMs: Math.round(values.tbtMs),
    lighthouseVersion: result.lighthouseVersion ?? null,
    fetchTime: result.fetchTime ?? null,
  };
}

// Akmal's PageSpeed API key: the PAGESPEED_API_KEY variable, otherwise the item
// "kdh-pagespeed" in the macOS Keychain, otherwise null. README.md, "Weekly
// improvement loop", says how he stores it. The repository is public, so the
// key has no place in a file here.
export const PAGESPEED_KEY_NAME = 'kdh-pagespeed';

export function pagespeedKey({ env = process.env, platform = process.platform, run = execFileSync } = {}) {
  const fromEnv = env.PAGESPEED_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  if (platform !== 'darwin') return null;
  try {
    const args = ['find-generic-password', '-s', PAGESPEED_KEY_NAME, '-w'];
    return run('security', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 30_000 }).trim() || null;
  } catch {
    return null; // no such item, or the Keychain said no: measure without a key
  }
}

// The reason in an error response. On 2026-12-25 Google answered every call
// without a key with 429 and a daily quota of 0, so the quota is part of it.
function pagespeedError(status, error) {
  const quota = (error?.details ?? []).map((item) => item?.metadata?.quota_limit_value).find((value) => value !== undefined);
  return `HTTP ${status}: ${error?.message ?? 'no error message'}${quota === undefined ? '' : ` Quota: ${quota}.`}`;
}

// The key goes in a header, not in the address, so no error message or log can
// carry it by quoting the address. A reply that repeats it is cleaned too.
export async function pagespeed(url, { fetch = globalThis.fetch, key = null } = {}) {
  const row = await askPagespeed(url, { fetch, key });
  return key && row.reason ? { ...row, reason: row.reason.replaceAll(key, '[key]') } : row;
}

async function askPagespeed(url, { fetch, key }) {
  const query = new URLSearchParams({ url, strategy: 'MOBILE', category: 'PERFORMANCE' });
  try {
    const response = await fetch(`${PAGESPEED_ENDPOINT}?${query}`, {
      headers: key ? { 'X-Goog-Api-Key': key } : {},
      signal: AbortSignal.timeout(PAGESPEED_TIMEOUT_MS),
    });
    const data = await response.json().catch((error) => {
      if (error instanceof SyntaxError) return null; // not JSON, such as a proxy's HTML page
      throw new Error(`HTTP ${response.status}, but the body could not be read: ${failure(error)}`);
    });
    if (!response.ok) return { url, ...unavailable(pagespeedError(response.status, data?.error)) };
    return { url, ...pagespeedNumbers(data) };
  } catch (error) {
    return { url, ...unavailable(failure(error)) };
  }
}

// One request at a time, so the timings do not disturb each other.
export async function liveSnapshot({ urls, articles, siteOrigin = SITE_ORIGIN, fetch = globalThis.fetch, key = null }) {
  const probes = [];
  for (const url of urls) probes.push(await probe(url, { fetch }));
  const home = probes.find((item) => item.url === `${siteOrigin}/`);
  const header = (name) => home?.headers?.get(name) ?? null;

  const newest = [...articles].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))[0];
  const targets = [`${siteOrigin}/`, `${siteOrigin}/consulting`];
  if (newest) targets.push(`${siteOrigin}/blog/${newest.slug}/`);
  const results = [];
  for (const url of targets) results.push(await pagespeed(url, { fetch, key }));

  return {
    pages: probes.map(({ headers, ...row }) => row),
    homeHeaders: home?.headers
      ? { cacheControl: header('cache-control'), contentEncoding: header('content-encoding') }
      : unavailable(home?.reason ?? 'the home page is not in the sitemap'),
    pagespeed: { strategy: 'mobile', withKey: key !== null, results },
  };
}

// ---------------------------------------------------------------------------
// Command line

// npm runs a script from the package root and keeps the caller's folder in
// INIT_CWD.
export function parseArgs(argv, { cwd = process.env.INIT_CWD ?? process.cwd() } = {}) {
  const options = { live: false, out: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--live') options.live = true;
    else if (arg === '--out' || arg.startsWith('--out=')) {
      const value = arg === '--out' ? argv[(i += 1)] : arg.slice('--out='.length);
      if (!value || value.startsWith('--')) throw new Error('--out needs a file');
      options.out = resolve(cwd, value);
    } else throw new Error(`unknown argument: ${arg}`);
  }
  return options;
}

// Checked before anything is measured, so a wrong path costs no live run.
function checkOut(out) {
  const isFolder = (path) => statSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false;
  if (!isFolder(dirname(out))) throw new Error(`the folder ${dirname(out)} for --out does not exist; create it first`);
  if (isFolder(out)) throw new Error(`--out ${out} is a folder, not a file`);
}

function gitCommit() {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

export async function main(argv = process.argv.slice(2), options = {}) {
  const { distDir = join(ROOT, 'dist'), log = console.log, error: errorLog = console.error, fetch = globalThis.fetch, readKey = pagespeedKey } = options;
  let args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    errorLog(`loop-snapshot: ${error.message}`);
    errorLog(USAGE);
    return 2;
  }
  let snapshot;
  try {
    if (args.out) checkOut(args.out);
    if (!existsSync(distDir)) throw new Error(`${distDir} does not exist; run npm run build`);
    snapshot = buildSnapshot({ commit: gitCommit(), ...options.build, distDir });
  } catch (error) {
    errorLog(`loop-snapshot: ${error.message}`);
    return 2;
  }
  if (args.live) snapshot.live = await liveSnapshot({ urls: snapshot.pages.map((page) => page.url), articles: snapshot.articles, fetch, key: readKey() });
  const json = JSON.stringify(snapshot, null, 2);
  log(json);
  if (args.out) {
    try {
      writeFileSync(args.out, `${json}\n`);
    } catch (error) {
      errorLog(`loop-snapshot: could not write ${args.out}: ${error.message}. The snapshot is on stdout.`);
      return 2;
    }
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await main();
}
