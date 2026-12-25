// The galleries /poster and /video: content/poster.yaml and content/video.yaml
// -> build/gallery.js -> site.manifest.js galleryRecords() -> the pages, the
// footer and the sitemap. Also the local helper scripts/galeri-add.mjs.
// Every fixture lives in a temporary folder; no sample poster is committed.
// The WebP fixtures are headers only, which is all the validator reads.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { parseHTML } from 'linkedom';
import { parse as parseYaml } from 'yaml';
import { galleryRecords, pages, POSTER_PAGE_ID, validateManifest, VIDEO_PAGE_ID } from '../site.manifest.js';
import { loadPartials, pageContext, renderPage } from '../build/partials.js';
import { dateLabel, GALLERIES, galleryContext, loadGallery, newestDate, validateGallery, webpSize } from '../build/gallery.js';
import { renderLlmsTxt, renderSitemap } from '../scripts/generate.mjs';
import { appendRecord, CWEBP, main as galeriAdd, recordYaml, slugify, targetWidths, textProblem } from '../scripts/galeri-add.mjs';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const EM_DASH = '\u2014';

// A WebP file that is only its extended header: enough to carry a size.
function fakeWebp(width, height) {
  const bytes = Buffer.alloc(30);
  bytes.write('RIFF', 0, 'latin1');
  bytes.writeUInt32LE(22, 4);
  bytes.write('WEBPVP8X', 8, 'latin1');
  bytes.writeUInt32LE(10, 16);
  bytes.writeUIntLE(width - 1, 24, 3);
  bytes.writeUIntLE(height - 1, 27, 3);
  return bytes;
}

// A real one-colour PNG, for the helper's conversion test.
function png(width, height) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, 0x80)]);
  const pixels = Buffer.concat(Array.from({ length: height }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function write(root, path, content) {
  const full = join(root, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}

// A temporary site root with the image files of `count` posters and videos.
function fixtureRoot(count = 3) {
  const root = mkdtempSync(join(tmpdir(), 'gallery-test-'));
  for (let n = 1; n <= count; n += 1) {
    write(root, `public/img/poster/p${n}-720.webp`, fakeWebp(720, 900));
    write(root, `public/img/poster/p${n}-1440.webp`, fakeWebp(1440, 1800));
    write(root, `public/img/video/v${n}-480.webp`, fakeWebp(480, 270));
    write(root, `public/img/video/v${n}-960.webp`, fakeWebp(960, 540));
  }
  return root;
}

const poster = (n, extra = {}) => ({
  id: `p${n}`,
  title: `Poster ${n}`,
  alt: `Poster ujian nombor ${n}`,
  date: `2026-12-0${n}`,
  image: `img/poster/p${n}-1440.webp`,
  width: 1440,
  height: 1800,
  srcset: [
    { path: `img/poster/p${n}-720.webp`, w: 720 },
    { path: `img/poster/p${n}-1440.webp`, w: 1440 },
  ],
  ...extra,
});

const video = (n, extra = {}) => ({
  id: `v${n}`,
  title: `Video ${n}`,
  alt: `Gambar kecil video ujian nombor ${n}`,
  date: `2026-12-0${n}`,
  youtube_id: `abc_DEF-${String(n).padStart(3, '0')}`,
  image: `img/video/v${n}-960.webp`,
  width: 960,
  height: 540,
  srcset: [
    { path: `img/video/v${n}-480.webp`, w: 480 },
    { path: `img/video/v${n}-960.webp`, w: 960 },
  ],
  ...extra,
});

const without = (record, field) => Object.fromEntries(Object.entries(record).filter(([key]) => key !== field));

// The manifest as it would be with these gallery pages: the real pages minus
// any gallery page, plus `records` where the manifest puts them.
function manifestWith(records) {
  const base = pages.filter((page) => page.id !== POSTER_PAGE_ID && page.id !== VIDEO_PAGE_ID);
  const at = base.findIndex((page) => page.id === 'privacy');
  return [...base.slice(0, at), ...records, ...base.slice(at)];
}

describe('build/gallery.js: validation', () => {
  const root = fixtureRoot();
  const posters = (list) => () => validateGallery('poster', { posters: list }, { root });
  const videos = (list) => () => validateGallery('video', { videos: list }, { root });

  test('a valid list passes and keeps its fields', () => {
    const [record] = posters([poster(1)])();
    expect(record).toMatchObject({ id: 'p1', title: 'Poster 1', date: '2026-12-01', width: 1440, height: 1800 });
    const [clip] = videos([video(1)])();
    expect(clip.youtubeId).toBe('abc_DEF-001');
  });

  test.each([
    ['a missing title', without(poster(1), 'title'), /p1: missing field title/],
    ['a missing id', without(poster(1), 'id'), /record 1: missing field id/],
    ['a missing date', without(poster(1), 'date'), /missing field date/],
    ['a missing image', without(poster(1), 'image'), /missing field image/],
    ['a missing width', without(poster(1), 'width'), /missing field width/],
    ['a missing srcset', without(poster(1), 'srcset'), /missing field srcset/],
    ['a title that is not a string', poster(1, { title: 5 }), /title must be a string/],
    ['an id with a capital letter', poster(1, { id: 'Poster' }), /id must be lower case/],
    ['an empty alt', poster(1, { alt: '   ' }), /alt is empty/],
    ['a date that is not on the calendar', poster(1, { date: '2026-02-30' }), /is not a YYYY-MM-DD date/],
    ['a date in another shape', poster(1, { date: '25/12/2026' }), /is not a YYYY-MM-DD date/],
    ['a date that is not a string', poster(1, { date: new Date('2026-12-01') }), /date must be a string/],
    ['a width that is not an integer', poster(1, { width: 1440.5 }), /width must be a positive integer/],
    ['a height written as text', poster(1, { height: '1800' }), /height must be a positive integer/],
    ['an image file that is missing', poster(1, { image: 'img/poster/none-1440.webp' }), /none-1440\.webp does not exist/],
    ['an image outside img/poster/', poster(1, { image: 'img/video/v1-960.webp' }), /image must be a path of the form img\/poster/],
    ['an image path that climbs out', poster(1, { image: 'img/poster/../../x.webp' }), /image must be a path/],
    ['a size that is not the file size', poster(1, { width: 1000 }), /but img\/poster\/p1-1440\.webp is 1440x1800/],
    ['a srcset file that is missing', poster(1, { srcset: [{ path: 'img/poster/none-720.webp', w: 720 }] }), /none-720\.webp does not exist/],
    ['a srcset width that is not the file width', poster(1, { srcset: [{ path: 'img/poster/p1-720.webp', w: 700 }, { path: 'img/poster/p1-1440.webp', w: 1440 }] }), /is 700w, but the file is 720 px wide/],
    ['an empty srcset', poster(1, { srcset: [] }), /srcset must be a non-empty list/],
    ['a srcset without the image', poster(1, { srcset: [{ path: 'img/poster/p1-720.webp', w: 720 }] }), /srcset must list the image/],
  ])('%s fails', (_name, record, message) => {
    expect(posters([record])).toThrow(message);
  });

  test('a file that is not WebP fails', () => {
    write(root, 'public/img/poster/teks-1440.webp', 'bukan gambar, cuma teks biasa sahaja');
    expect(posters([poster(1, { image: 'img/poster/teks-1440.webp' })])).toThrow(/is not a WebP image/);
  });

  test.each([
    ['missing', undefined],
    ['too short', 'abc'],
    ['too long', 'abcdefghijkl'],
    ['with a character YouTube does not use', 'abc def ghi'],
    ['a whole address', 'https://www.youtube.com/watch?v=abcdefghijk'],
    ['not a string', 12345678901],
  ])('a youtube_id that is %s fails', (_name, value) => {
    const record = value === undefined ? without(video(1), 'youtube_id') : video(1, { youtube_id: value });
    expect(videos([record])).toThrow(/youtube_id/);
  });

  test('an id used twice fails', () => {
    expect(posters([poster(1), poster(2, { id: 'p1' })])).toThrow(/p1: id is used twice/);
  });

  test('a file of the wrong shape fails', () => {
    expect(() => validateGallery('poster', null, { root })).toThrow(/expected a mapping/);
    expect(() => validateGallery('poster', { posters: null }, { root })).toThrow(/"posters" must be a list/);
    expect(() => validateGallery('poster', { posters: [], videos: [] }, { root })).toThrow(/unknown key videos/);
    expect(() => validateGallery('poster', { posters: ['p1'] }, { root })).toThrow(/must be a mapping/);
    expect(() => validateGallery('audio', { audio: [] }, { root })).toThrow(/unknown kind/);
  });

  test('loadGallery reads the YAML file and names a missing or broken one', () => {
    const dir = fixtureRoot(1);
    expect(() => loadGallery('poster', { root: dir })).toThrow(/content\/poster\.yaml: file is missing/);
    write(dir, 'content/poster.yaml', 'posters: [\n');
    expect(() => loadGallery('poster', { root: dir })).toThrow(/not valid YAML/);
    write(dir, 'content/poster.yaml', `posters:\n${recordYaml(poster(1))}`);
    expect(loadGallery('poster', { root: dir }).map((record) => record.id)).toEqual(['p1']);
  });

  test('webpSize reads the three WebP headers and refuses other bytes', () => {
    expect(webpSize(fakeWebp(1440, 1800))).toEqual({ width: 1440, height: 1800 });
    const lossy = Buffer.alloc(30);
    lossy.write('RIFF', 0, 'latin1');
    lossy.write('WEBPVP8 ', 8, 'latin1');
    lossy.set([0x9d, 0x01, 0x2a], 23);
    lossy.writeUInt16LE(720, 26);
    lossy.writeUInt16LE(900, 28);
    expect(webpSize(lossy)).toEqual({ width: 720, height: 900 });
    const lossless = Buffer.alloc(30);
    lossless.write('RIFF', 0, 'latin1');
    lossless.write('WEBPVP8L', 8, 'latin1');
    lossless[20] = 0x2f;
    lossless.writeUInt32LE((480 - 1) | ((270 - 1) << 14), 21);
    expect(webpSize(lossless)).toEqual({ width: 480, height: 270 });
    expect(webpSize(Buffer.from('bukan gambar, cuma teks biasa sahaja'))).toBeNull();
    expect(webpSize(png(4, 4))).toBeNull();
  });
});

describe('build/gallery.js: order and context', () => {
  const root = fixtureRoot();

  test('records come back newest first; equal dates keep their file order', () => {
    const list = [poster(1), poster(3), poster(2, { date: '2026-12-03' })];
    const sorted = validateGallery('poster', { posters: list }, { root });
    expect(sorted.map((record) => record.id)).toEqual(['p3', 'p2', 'p1']);
    expect(newestDate(sorted)).toBe('2026-12-03');
    expect(newestDate([])).toBeNull();
  });

  test('the context holds relative paths, a srcset and one eager picture', () => {
    const records = validateGallery('poster', { posters: [poster(1), poster(2)] }, { root });
    const { items } = galleryContext('poster', records);
    expect(items[0]).toMatchObject({
      id: 'p2',
      href: 'img/poster/p2-1440.webp',
      src: 'img/poster/p2-1440.webp',
      srcset: 'img/poster/p2-720.webp 720w, img/poster/p2-1440.webp 1440w',
      sizes: GALLERIES.poster.sizes,
      dateLabel: '2 Dis 2026',
      lazy: false,
    });
    expect(items[1].lazy).toBe(true);
    expect(dateLabel('2026-03-09')).toBe('9 Mac 2026');
  });

  test('a video links to its YouTube address and keeps its thumbnail local', () => {
    const records = validateGallery('video', { videos: [video(1)] }, { root });
    const [item] = galleryContext('video', records).items;
    expect(item.href).toBe('https://www.youtube.com/watch?v=abc_DEF-001');
    expect(item.src).toBe('img/video/v1-960.webp');
  });
});

describe('the committed lists and the manifest', () => {
  test('the YAML files in the repository are valid', () => {
    expect(Array.isArray(loadGallery('poster'))).toBe(true);
    expect(Array.isArray(loadGallery('video'))).toBe(true);
  });

  test('a gallery page is in the manifest exactly when its list has a record', () => {
    for (const [id, kind] of [[POSTER_PAGE_ID, 'poster'], [VIDEO_PAGE_ID, 'video']]) {
      expect(pages.some((page) => page.id === id)).toBe(loadGallery(kind).length > 0);
    }
  });

  test('empty lists add no record', () => {
    expect(galleryRecords()).toEqual([]);
    expect(galleryRecords({ posters: [], videos: [] })).toEqual([]);
    const list = manifestWith(galleryRecords({ posters: [], videos: [] }));
    expect(list.some((page) => page.outPath === 'poster.html' || page.outPath === 'video.html')).toBe(false);
    expect(renderSitemap(list)).not.toMatch(/\/poster<|\/video</);
    expect(pageContext(list.find((page) => page.id === 'home'), list).footer.map((link) => link.label)).not.toContain('Poster');
  });
});

describe('one record: the page, the footer and the sitemap', () => {
  const root = fixtureRoot();
  const posters = validateGallery('poster', { posters: [poster(1), poster(2)] }, { root });
  const videos = validateGallery('video', { videos: [video(1)] }, { root });
  const partials = loadPartials();
  const source = (file) => readFileSync(join(REPO_ROOT, file), 'utf8');

  test('one poster adds /poster only, as a content page in the footer', () => {
    const records = galleryRecords({ posters: posters.slice(0, 1) });
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      id: 'poster',
      file: 'poster.html',
      outPath: 'poster.html',
      url: '/poster',
      canonical: 'https://kuisytihar.com/poster',
      lang: 'ms',
      group: 'content',
      navLabel: 'Poster',
      inHeaderNav: false,
      inFooter: true,
      indexable: true,
      inSitemap: true,
      lastmod: posters[0].date,
    });
    expect(() => validateManifest(manifestWith(records))).not.toThrow();
  });

  test('one video adds /video only', () => {
    const records = galleryRecords({ videos });
    expect(records.map((page) => [page.id, page.url, page.lastmod])).toEqual([['video', '/video', '2026-12-01']]);
    expect(() => validateManifest(manifestWith(records))).not.toThrow();
  });

  test('both pages are valid together, with titles and descriptions inside the limits', () => {
    const records = galleryRecords({ posters, videos });
    expect(records.map((page) => page.id)).toEqual(['poster', 'video']);
    expect(() => validateManifest(manifestWith(records))).not.toThrow();
    for (const page of records) {
      expect([...page.title].length).toBeLessThanOrEqual(60);
      expect([...page.description].length).toBeLessThanOrEqual(160);
      expect(page.title + page.description).not.toContain(EM_DASH);
    }
  });

  test('the sitemap, llms.txt and the footer list the page; the header nav does not', () => {
    const list = manifestWith(galleryRecords({ posters, videos }));
    const sitemap = renderSitemap(list);
    expect(sitemap).toContain(`<loc>https://kuisytihar.com/poster</loc>\n    <lastmod>${posters[0].date}</lastmod>`);
    expect(sitemap).toContain('<loc>https://kuisytihar.com/video</loc>\n    <lastmod>2026-12-01</lastmod>');
    expect(renderLlmsTxt(list)).toContain('(https://kuisytihar.com/poster)');

    const home = pageContext(list.find((page) => page.id === 'home'), list);
    expect(home.footer).toContainEqual({ href: 'poster.html', label: 'Poster', current: false });
    expect(home.footer).toContainEqual({ href: 'video.html', label: 'Video', current: false });
    expect(home.nav.map((link) => link.label)).not.toContain('Poster');
    expect(home.nav.map((link) => link.label)).not.toContain('Video');
    const article = pageContext(list.find((page) => page.postSlug), list);
    expect(article.footer.map((link) => link.href)).toContain('../../poster.html');
    const own = pageContext(list.find((page) => page.id === 'poster'), list);
    expect(own.footer.find((link) => link.label === 'Poster').current).toBe(true);
  });

  test('poster.html renders each poster as a link to its large WebP file', () => {
    const list = manifestWith(galleryRecords({ posters, videos }));
    const page = list.find((entry) => entry.id === 'poster');
    const context = { ...pageContext(page, list), poster: galleryContext('poster', posters) };
    const { document } = parseHTML(renderPage(source('poster.html'), context, partials));

    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(document.querySelectorAll('button, iframe, dialog')).toHaveLength(0);
    const items = [...document.querySelectorAll('[data-galeri="poster"] > li')];
    expect(items.map((item) => item.id)).toEqual(['p2', 'p1']);
    for (const [index, item] of items.entries()) {
      const link = item.querySelector('a');
      const img = item.querySelector('img');
      expect(link.getAttribute('href')).toBe(`img/poster/${item.id}-1440.webp`);
      expect(link.hasAttribute('target')).toBe(false);
      expect(img.getAttribute('alt')).not.toBe('');
      expect(img.getAttribute('width')).toBe('1440');
      expect(img.getAttribute('height')).toBe('1800');
      expect(img.getAttribute('srcset')).toBe(`img/poster/${item.id}-720.webp 720w, img/poster/${item.id}-1440.webp 1440w`);
      expect(img.getAttribute('sizes')).toBe(GALLERIES.poster.sizes);
      expect(img.getAttribute('loading')).toBe(index === 0 ? null : 'lazy');
      expect(img.hasAttribute('data-above-fold')).toBe(index === 0);
      expect(item.querySelector('time').getAttribute('datetime')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(document.querySelector('.footer-links a[aria-current="page"]').textContent).toBe('Poster');
  });

  test('video.html links out to YouTube and asks no other origin for anything', () => {
    const list = manifestWith(galleryRecords({ posters, videos }));
    const page = list.find((entry) => entry.id === 'video');
    const context = { ...pageContext(page, list), video: galleryContext('video', videos) };
    const { document } = parseHTML(renderPage(source('video.html'), context, partials));

    expect(document.querySelectorAll('iframe, embed, object, video, button')).toHaveLength(0);
    const link = document.querySelector('[data-galeri="video"] a');
    expect(link.getAttribute('href')).toBe('https://www.youtube.com/watch?v=abc_DEF-001');
    expect(link.getAttribute('rel')).toBe('noopener');
    expect(link.hasAttribute('target')).toBe(false);
    // Everything the page loads by itself comes from this site.
    const loaded = [...document.querySelectorAll('img, script[src], link[rel="stylesheet"], link[rel="icon"]')]
      .flatMap((node) => [node.getAttribute('src'), node.getAttribute('href'), ...(node.getAttribute('srcset') ?? '').split(',')])
      .filter(Boolean)
      .map((value) => value.trim());
    expect(loaded.length).toBeGreaterThan(3);
    expect(loaded.filter((value) => /^(?:[a-z]+:)?\/\//i.test(value))).toEqual([]);
  });

  test('both pages load src/galeri.css, and no other page source does', () => {
    for (const file of ['poster.html', 'video.html']) expect(source(file)).toContain('href="./src/galeri.css"');
    const others = readdirSync(REPO_ROOT).filter((name) => name.endsWith('.html') && name !== 'poster.html' && name !== 'video.html');
    for (const file of [...others, 'src/ukur.css', 'src/ukur.js', 'scripts/generate.mjs']) expect(source(file)).not.toContain('galeri.css');
  });

  test('the build does not import the local helper', () => {
    for (const file of ['build/gallery.js', 'build/partials.js', 'site.manifest.js', 'vite.config.js', 'scripts/generate.mjs', 'audits/run.js']) {
      expect(source(file)).not.toMatch(/(?:from|import)\s*\(?\s*['"][^'"]*galeri-add/);
    }
    expect(source('build/gallery.js')).not.toMatch(/(?:from|import)\s*\(?\s*['"][^'"]*site\.manifest/);
  });
});

describe('scripts/galeri-add.mjs', () => {
  const SOURCE_PNG = png(1000, 1250);
  const SMALL_PNG = png(300, 200);
  const EMPTY = '# Catatan di atas.\n#   - id: contoh\n\nposters: []\n';

  function helperRoot(yaml = EMPTY) {
    const root = fixtureRoot(1);
    write(root, 'content/poster.yaml', yaml);
    write(root, 'content/video.yaml', 'videos: []\n');
    write(root, 'sumber/poster.png', SOURCE_PNG);
    write(root, 'sumber/kecil.png', SMALL_PNG);
    write(root, 'sumber/nota.txt', 'ini bukan gambar');
    return root;
  }

  async function runHelper(root, argv, options = {}) {
    const out = [];
    const code = await galeriAdd(argv, { root, log: (line) => out.push(line), error: (line) => out.push(line), ...options });
    return { code, text: out.join('\n') };
  }

  const args = (root, extra = {}) => {
    const flags = { title: 'Poster ujian', alt: 'Poster ujian berwarna kelabu', date: '2026-12-25', ...extra };
    return ['poster', join(root, 'sumber/poster.png'), ...Object.entries(flags).flatMap(([name, value]) => [`--${name}`, value])];
  };

  test('textProblem refuses empty, long and off-voice text', () => {
    expect(textProblem('alt', 'Poster kelabu dengan satu garis', 250)).toBeNull();
    expect(textProblem('alt', '  ', 250)).toMatch(/empty/);
    expect(textProblem('alt', 'a'.repeat(251), 250)).toMatch(/251 characters, over 250/);
    expect(textProblem('alt', `Poster ${EM_DASH} kelabu`, 250)).toMatch(/em dash/);
    for (const word of ['aku', 'Kau', 'KAMI', 'pasukan']) {
      expect(textProblem('title', `Cara ${word} kira lead`, 80)).toMatch(new RegExp(`"${word.toLowerCase()}"`));
    }
    // Whole words only: these hold the letters but are other words.
    expect(textProblem('title', 'Bakul, akur dan kaum', 80)).toBeNull();
  });

  test('slugify and targetWidths', () => {
    expect(slugify('Kos lead: apa nak tengok?')).toBe('kos-lead-apa-nak-tengok');
    expect(slugify('  Café 2026  ')).toBe('cafe-2026');
    expect(targetWidths([720, 1440], 3000)).toEqual([720, 1440]);
    expect(targetWidths([720, 1440], 1000)).toEqual([720, 1000]);
    expect(targetWidths([720, 1440], 300)).toEqual([300]);
  });

  test('appendRecord keeps every byte that was there', () => {
    const first = appendRecord(EMPTY, 'posters', recordYaml(poster(1)));
    expect(first.startsWith('# Catatan di atas.\n#   - id: contoh\n\nposters:\n  - id: p1\n')).toBe(true);
    const second = appendRecord(first, 'posters', recordYaml(poster(2)));
    expect(second.startsWith(first)).toBe(true);
    expect(parseYaml(second).posters.map((record) => record.id)).toEqual(['p1', 'p2']);
    expect(parseYaml(second).posters[0]).toEqual(poster(1));
    expect(() => appendRecord('posters: []\nlain: 1\n', 'posters', recordYaml(poster(1)))).toThrow(/not the last line/);
    expect(() => appendRecord(`${first}# nota\n`, 'posters', recordYaml(poster(2)))).toThrow(/not the last thing/);
  });

  test.each([
    ['a missing source', (root) => ['poster', join(root, 'sumber/tiada.png'), ...args(root).slice(2)], 1, /does not exist/],
    ['a folder as the source', (root) => ['poster', join(root, 'sumber'), ...args(root).slice(2)], 1, /is not a file/],
    ['a source that is not an image', (root) => ['poster', join(root, 'sumber/nota.txt'), ...args(root).slice(2)], 1, /is not a PNG, JPEG or WebP image/],
    ['a wildcard, which is taken as one literal path', (root) => ['poster', join(root, 'sumber/*.png'), ...args(root).slice(2)], 1, /does not exist/],
    ['two sources', (root) => [...args(root), join(root, 'sumber/kecil.png')], 2, /exactly one image path/],
    ['an unknown kind', (root) => ['audio', ...args(root).slice(1)], 2, /kind must be poster or video/],
    ['an unknown option', (root) => [...args(root), '--force', 'ya'], 2, /unknown option --force/],
    ['an empty alt', (root) => args(root, { alt: ' ' }), 1, /--alt is empty/],
    ['an alt that is too long', (root) => args(root, { alt: 'a'.repeat(300) }), 1, /--alt is 300 characters/],
    ['an em dash in the alt', (root) => args(root, { alt: `Poster ${EM_DASH} kelabu` }), 1, /--alt contains an em dash/],
    ['an em dash in the title', (root) => args(root, { title: `Poster ${EM_DASH} kelabu` }), 1, /--title contains an em dash/],
    ['"aku" in the alt', (root) => args(root, { alt: 'Poster tentang cara aku kira' }), 1, /--alt contains "aku"/],
    ['"kau" in the title', (root) => args(root, { title: 'Kau kira dulu' }), 1, /--title contains "kau"/],
    ['"kami" in the title', (root) => args(root, { title: 'Poster kami' }), 1, /--title contains "kami"/],
    ['"pasukan" in the alt', (root) => args(root, { alt: 'Gambar pasukan di pejabat' }), 1, /--alt contains "pasukan"/],
    ['a date that is not real', (root) => args(root, { date: '2026-02-30' }), 1, /--date must be a real date/],
    ['a YouTube id on a poster', (root) => args(root, { youtube: 'abcdefghijk' }), 2, /--youtube is for a video only/],
    ['a title that makes no id', (root) => args(root, { title: '???' }), 1, /pass --id/],
  ])('%s is refused and changes nothing', async (_name, argv, code, message) => {
    const root = helperRoot();
    const result = await runHelper(root, argv(root));
    expect(result.code).toBe(code);
    expect(result.text).toMatch(message);
    expect(readFileSync(join(root, 'content/poster.yaml'), 'utf8')).toBe(EMPTY);
    expect(readdirSync(join(root, 'public/img/poster')).sort()).toEqual(['p1-1440.webp', 'p1-720.webp']);
  });

  test('a video needs a valid YouTube id', async () => {
    const root = helperRoot();
    const base = ['video', join(root, 'sumber/poster.png'), '--title', 'Video ujian', '--alt', 'Gambar kecil kelabu', '--date', '2026-12-25'];
    expect((await runHelper(root, base)).text).toMatch(/--youtube must be the 11 characters/);
    expect((await runHelper(root, [...base, '--youtube', 'https://youtu.be/abcdefghijk'])).code).toBe(1);
    expect(readFileSync(join(root, 'content/video.yaml'), 'utf8')).toBe('videos: []\n');
  });

  test('an id already in the list is refused', async () => {
    const yaml = `posters:\n${recordYaml(poster(1))}`;
    const root = helperRoot(yaml);
    const result = await runHelper(root, args(root, { id: 'p1' }));
    expect(result.code).toBe(1);
    expect(result.text).toMatch(/id "p1" is already in content\/poster\.yaml/);
    expect(readFileSync(join(root, 'content/poster.yaml'), 'utf8')).toBe(yaml);
  });

  test('a missing cwebp is named, and nothing is written', async () => {
    const root = helperRoot();
    const result = await runHelper(root, args(root), { cwebp: join(root, 'tiada/cwebp') });
    expect(result.code).toBe(1);
    expect(result.text).toMatch(/cwebp is not at .*tiada\/cwebp/);
    expect(readFileSync(join(root, 'content/poster.yaml'), 'utf8')).toBe(EMPTY);
  });

  // cwebp is on Akmal's Mac only, so CI skips the two conversions.
  test.skipIf(!existsSync(CWEBP))('converts a poster without upscaling and appends a valid record', async () => {
    const root = helperRoot();
    const result = await runHelper(root, args(root));
    expect(result.text).toMatch(/added poster "poster-ujian"/);
    expect(result.code).toBe(0);

    const yaml = readFileSync(join(root, 'content/poster.yaml'), 'utf8');
    expect(yaml.startsWith('# Catatan di atas.\n#   - id: contoh\n\nposters:\n  - id: poster-ujian\n')).toBe(true);
    const [record] = loadGallery('poster', { root });
    expect(record).toMatchObject({ id: 'poster-ujian', date: '2026-12-25', image: 'img/poster/poster-ujian-1000.webp', width: 1000, height: 1250 });
    expect(record.srcset).toEqual([
      { path: 'img/poster/poster-ujian-720.webp', w: 720 },
      { path: 'img/poster/poster-ujian-1000.webp', w: 1000 },
    ]);
    expect(webpSize(readFileSync(join(root, 'public/img/poster/poster-ujian-720.webp')))).toEqual({ width: 720, height: 900 });

    // The same title again is a duplicate id; a second poster is appended.
    expect((await runHelper(root, args(root))).text).toMatch(/already in content\/poster\.yaml/);
    const again = await runHelper(root, [...args(root, { title: 'Poster kecil', date: '2026-12-26' }).map((value) => (value.endsWith('poster.png') ? join(root, 'sumber/kecil.png') : value))]);
    expect(again.code).toBe(0);
    expect(readFileSync(join(root, 'content/poster.yaml'), 'utf8').startsWith(yaml)).toBe(true);
    const all = loadGallery('poster', { root });
    expect(all.map((item) => item.id)).toEqual(['poster-kecil', 'poster-ujian']);
    expect(all[0]).toMatchObject({ width: 300, height: 200, srcset: [{ path: 'img/poster/poster-kecil-300.webp', w: 300 }] });
  });

  test.skipIf(!existsSync(CWEBP))('converts a video thumbnail and records its YouTube id', async () => {
    const root = helperRoot();
    const argv = ['video', join(root, 'sumber/poster.png'), '--title', 'Video ujian', '--alt', 'Gambar kecil kelabu', '--date', '2026-12-25', '--youtube', 'abc_DEF-123'];
    const result = await runHelper(root, argv);
    expect(result.code).toBe(0);
    const [record] = loadGallery('video', { root });
    expect(record).toMatchObject({ id: 'video-ujian', youtubeId: 'abc_DEF-123', image: 'img/video/video-ujian-960.webp', width: 960, height: 1200 });
    expect(record.srcset.map((item) => item.w)).toEqual([480, 960]);
  });
});
