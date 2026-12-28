// scripts/loop-snapshot.mjs: the facts it reads from a built site and how it
// records live numbers. fetch is always a mock; nothing goes to the network.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildSnapshot, liveSnapshot, main, PAGESPEED_ENDPOINT, pagespeed, pagespeedKey, pagespeedNumbers, parseArgs, probe, sitemapUrls, wordCount } from '../scripts/loop-snapshot.mjs';

const ORIGIN = 'https://kuisytihar.com';
const post = (slug, date) => ({ slug, date, updated: date, lead: 'Dua patah.', body: 'Baca [sini](blog:lain).' });
const POSTS = [post('satu', '2026-12-24'), post('dua', '2026-12-01')];
const PAGES = [
  { outPath: 'index.html', url: '/' },
  { outPath: 'consulting.html', url: '/consulting' },
  ...POSTS.map(({ slug }) => ({ outPath: `blog/${slug}/index.html`, url: `/blog/${slug}/` })),
];

let root;
const write = (path, content) => {
  mkdirSync(dirname(join(root, 'dist', path)), { recursive: true });
  writeFileSync(join(root, 'dist', path), content);
};
const articleHtml = (body) => `<html><body><nav><a href="../../index.html">Utama</a></nav><div class="artikel__teks">${body}</div></body></html>`;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'loop-snapshot-'));
  write('sitemap.xml', `<urlset>${PAGES.map((page) => `<url><loc>${ORIGIN}${page.url}</loc></url>`).join('')}</urlset>`);
  write('a.css', '.a{}');
  write('s.webp', Buffer.alloc(10));
  write('l.webp', Buffer.alloc(30));
  write(
    'index.html',
    '<html><head><meta name="build-commit" content="abc"><link rel="stylesheet" href="a.css"><script type="application/ld+json">{"@graph":[{"@type":"WebSite","publisher":{"@type":["Organization"]}}]}</script></head>' +
      '<body><img src="s.webp" srcset="s.webp 1w, l.webp 2w" loading="lazy"><a href="blog/satu/">Satu</a></body></html>',
  );
  write('consulting.html', '<html><body></body></html>');
  write('blog/satu/index.html', articleHtml('<a href="../dua/index.html#x">Dua</a>'));
  write('blog/dua/index.html', articleHtml('<a href="#x">Sini</a> <a href="https://example.com/">Luar</a>'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const build = () => buildSnapshot({ distDir: join(root, 'dist'), pages: PAGES, posts: POSTS, commit: 'def', now: new Date('2026-12-27T18:00:00Z') });

describe('facts from the build', () => {
  it('reads sitemap addresses and counts the words a reader sees', () => {
    expect(sitemapUrls('<loc>https://a.test/?x=1&amp;y=2</loc>')).toEqual(['https://a.test/?x=1&y=2']);
    expect(wordCount({ lead: 'Satu dua.', body: '## Tiga\n\n[empat lima](https://x.test/a)\n\n```mesej Hari\nenam\n```\n| - | = |' })).toBe(7);
  });

  it('records pages, weights, types and links', () => {
    const snapshot = build();
    expect(snapshot).toMatchObject({ date: '2026-12-28', commit: 'def', buildCommit: 'abc', sitemapUrlCount: 4 });
    expect(snapshot.pages[0]).toMatchObject({
      url: `${ORIGIN}/`,
      cssJs: { bytes: 4 },
      images: { count: 1, smallestBytes: 10, largestBytes: 30, firstViewBytes: 0 },
      unmeasured: [],
      structuredData: ['Organization', 'WebSite'],
    });
    expect(snapshot.articles[0]).toEqual({ slug: 'satu', date: '2026-12-24', updated: '2026-12-24', words: 4, bodyLinks: ['blog/dua/index.html'] });
    expect(snapshot.internalLinks).toEqual({ articlesLinkedFromHome: ['satu'], articlesWithoutBodyLink: ['dua'] });
  });

  it('stops when a page is missing or the article markup changed', () => {
    write('blog/dua/index.html', '<html><body></body></html>');
    expect(build).toThrow(/artikel__teks/);
    rmSync(join(root, 'dist/consulting.html'));
    expect(build).toThrow(/run npm run build/);
  });
});

const LIGHTHOUSE = {
  lighthouseResult: {
    lighthouseVersion: '13.0.0',
    fetchTime: '2026-12-25T00:00:00Z',
    categories: { performance: { score: 0.96 } },
    audits: {
      'largest-contentful-paint': { numericValue: 1890.4 },
      'cumulative-layout-shift': { numericValue: 0.01234 },
      'total-blocking-time': { numericValue: 0 },
    },
  },
};
const reply = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

describe('PageSpeed Insights', () => {
  it('reads the four lab numbers', () => {
    expect(pagespeedNumbers(LIGHTHOUSE)).toEqual({
      status: 'ok', performance: 96, lcpMs: 1890, cls: 0.012, tbtMs: 0, lighthouseVersion: '13.0.0', fetchTime: '2026-12-25T00:00:00Z',
    });
  });

  it('never fills in a number that is not there', () => {
    const noScore = structuredClone(LIGHTHOUSE);
    noScore.lighthouseResult.categories.performance.score = null;
    expect(pagespeedNumbers(noScore)).toEqual({ status: 'unavailable', reason: 'the response has no performance' });
    const failed = { lighthouseResult: { runtimeError: { code: 'NO_FCP', message: 'no paint' } } };
    expect(pagespeedNumbers(failed)).toEqual({ status: 'unavailable', reason: 'Lighthouse NO_FCP: no paint' });
    expect(pagespeedNumbers(null).status).toBe('unavailable');
  });

  it('records a 429 with its reason and quota, and a network failure', async () => {
    const error = { message: 'Quota exceeded.', details: [{ metadata: { quota_limit_value: '0' } }] };
    expect(await pagespeed(`${ORIGIN}/`, { fetch: async () => reply({ error }, 429) })).toEqual({
      url: `${ORIGIN}/`, status: 'unavailable', reason: 'HTTP 429: Quota exceeded. Quota: 0.',
    });
    expect((await pagespeed(`${ORIGIN}/`, { fetch: async () => reply('<html>', 502) })).reason).toBe('HTTP 502: no error message');
    const offline = async () => { throw new TypeError('fetch failed', { cause: new Error('ENOTFOUND') }); };
    expect((await pagespeed(`${ORIGIN}/`, { fetch: offline })).reason).toBe('fetch failed: ENOTFOUND');
  });

  it('records a body that stops halfway as such, not as a missing result', async () => {
    const timeout = () => Promise.reject(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));
    const { status, reason } = await pagespeed(`${ORIGIN}/`, { fetch: async () => ({ ok: true, status: 200, json: timeout }) });
    expect(status).toBe('unavailable');
    expect(reason).toBe('HTTP 200, but the body could not be read: The operation was aborted due to timeout');
    expect((await pagespeed(`${ORIGIN}/`, { fetch: async () => reply('<html>') })).reason).toBe('the response has no lighthouseResult');
  });
});

describe('the PageSpeed key', () => {
  it('comes from the variable, then the macOS Keychain, else there is none', () => {
    const run = vi.fn(() => 'dari-keychain\n');
    expect(pagespeedKey({ env: { PAGESPEED_API_KEY: ' dari-env ' }, platform: 'darwin', run })).toBe('dari-env');
    expect(run).not.toHaveBeenCalled();
    expect(pagespeedKey({ env: {}, platform: 'darwin', run })).toBe('dari-keychain');
    expect(pagespeedKey({ env: {}, platform: 'linux', run })).toBeNull();
    const missing = () => { throw new Error('not found'); };
    expect(pagespeedKey({ env: {}, platform: 'darwin', run: missing })).toBeNull();
  });

  it('travels in a header only, and never reaches the snapshot', async () => {
    const fetch = vi.fn(async () => reply({ error: { message: 'Bad key rahsia123.' } }, 400));
    const live = await liveSnapshot({ urls: [], articles: [], fetch, key: 'rahsia123' });
    const [address, init] = fetch.mock.calls[0];
    expect(address).not.toContain('rahsia123');
    expect(init.headers).toEqual({ 'X-Goog-Api-Key': 'rahsia123' });
    expect(live.pagespeed.withKey).toBe(true);
    expect(live.pagespeed.results[0].reason).toBe('HTTP 400: Bad key [key].');
    expect(JSON.stringify(live)).not.toContain('rahsia123');
  });
});

describe('--live', () => {
  it('records status and timing, without following redirects', async () => {
    const times = [100, 130, 145];
    const fetch = vi.fn(async () => reply('', 301));
    expect(await probe(`${ORIGIN}/x`, { fetch, clock: () => times.shift() })).toMatchObject({ status: 301, headersMs: 30, totalMs: 45 });
    expect(fetch.mock.calls[0][1].redirect).toBe('manual');
  });

  it('asks only about public addresses: each sitemap page, then PageSpeed for three', async () => {
    const asked = [];
    const fetch = async (url) => {
      asked.push(String(url));
      return String(url).startsWith(PAGESPEED_ENDPOINT)
        ? reply(LIGHTHOUSE)
        : new Response('', { headers: { 'cache-control': 'max-age=600', 'content-encoding': 'gzip' } });
    };
    const urls = PAGES.map((page) => `${ORIGIN}${page.url}`);
    const live = await liveSnapshot({ urls, articles: POSTS, fetch });
    expect(asked.slice(0, 4)).toEqual(urls);
    expect(asked.slice(4).map((url) => Object.fromEntries(new URL(url).searchParams))).toEqual(
      ['/', '/consulting', '/blog/satu/'].map((path) => ({ url: `${ORIGIN}${path}`, strategy: 'MOBILE', category: 'PERFORMANCE' })),
    );
    expect(live.homeHeaders).toEqual({ cacheControl: 'max-age=600', contentEncoding: 'gzip' });
    expect(live.pages[0]).not.toHaveProperty('headers');
  });

  it('a site that is down gives reasons, not an error', async () => {
    const live = await liveSnapshot({ urls: [`${ORIGIN}/`], articles: [], fetch: async () => { throw new Error('down'); } });
    expect(live.pages).toEqual([{ url: `${ORIGIN}/`, status: 'unavailable', reason: 'down' }]);
    expect(live.homeHeaders).toEqual({ status: 'unavailable', reason: 'down' });
  });
});

describe('command line', () => {
  const run = async (argv, extra = {}) => {
    const log = vi.fn();
    const error = vi.fn();
    const fetch = vi.fn();
    const code = await main(argv, { distDir: join(root, 'dist'), build: { pages: PAGES, posts: POSTS }, log, error, fetch, readKey: () => null, ...extra });
    return { code, log, error, fetch };
  };

  it('prints one JSON document, stays offline and writes nothing', async () => {
    const { code, log, fetch } = await run([]);
    expect(code).toBe(0);
    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.parse(log.mock.calls[0][0])).not.toHaveProperty('live');
    expect(fetch).not.toHaveBeenCalled();
    expect(readdirSync(root)).toEqual(['dist']);
  });

  it('--out writes the same document', async () => {
    const out = join(root, 'snapshot.json');
    const { log } = await run(['--out', out]);
    expect(readFileSync(out, 'utf8')).toBe(`${log.mock.calls[0][0]}\n`);
  });

  it('a relative --out starts at the folder npm was called from', () => {
    expect(parseArgs(['--out', 'a/snap.json'], { cwd: root }).out).toBe(join(root, 'a/snap.json'));
    expect(parseArgs([`--out=${join(root, 'b.json')}`], { cwd: '/elsewhere' }).out).toBe(join(root, 'b.json'));
    vi.stubEnv('INIT_CWD', root);
    try {
      expect(parseArgs(['--out', 'snap.json']).out).toBe(join(root, 'snap.json'));
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('refuses an --out it cannot write before it measures anything', async () => {
    for (const out of [join(root, 'none/snap.json'), join(root, 'dist')]) {
      const { code, log, error, fetch } = await run(['--live', '--out', out]);
      expect(code).toBe(2);
      expect(error.mock.calls[0][0]).toContain('--out');
      expect(fetch).not.toHaveBeenCalled();
      expect(log).not.toHaveBeenCalled();
    }
    expect(readdirSync(root)).toEqual(['dist']);
  });

  it('still prints the snapshot when the write fails after the live run', async () => {
    const folder = join(root, 'week');
    mkdirSync(folder);
    const fetch = async () => {
      rmSync(folder, { recursive: true, force: true });
      throw new Error('down');
    };
    const { code, log, error } = await run(['--live', '--out', join(folder, 'snap.json')], { fetch });
    expect(code).toBe(2);
    expect(JSON.parse(log.mock.calls[0][0])).toHaveProperty('live');
    expect(error.mock.calls[0][0]).toMatch(/could not write .*snap\.json/);
  });

  it('refuses bad arguments and a missing build', async () => {
    expect(() => parseArgs(['--out'])).toThrow(/needs a file/);
    expect(() => parseArgs(['--out', '--live'])).toThrow(/needs a file/);
    expect((await run(['--liv'])).code).toBe(2);
    const missing = join(root, 'none');
    expect((await run([], { distDir: missing })).code).toBe(2);
    expect(existsSync(missing)).toBe(false);
  });
});
