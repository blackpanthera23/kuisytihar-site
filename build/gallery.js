// Gallery data for /poster and /video: content/poster.yaml and
// content/video.yaml -> checked records -> the Handlebars context that
// partials/poster-grid.html and partials/video-grid.html read.
//
// A page exists only while its list holds a record: site.manifest.js asks
// loadGallery() for the records and adds the page when there is at least one.
// This file must not import site.manifest.js, because the manifest imports it
// (build/blog.js follows the same rule).
//
// Every problem in the data throws, naming the file and the record, so a bad
// record fails the build, the generator, the tests and the audits at once:
//   - the file must be a mapping with exactly one key (`posters` or `videos`)
//     whose value is a list. content/poster.yaml may also hold `series`, the
//     headings of the page in page order: { id, title, note }
//   - id: lower case letters, digits and hyphens, unique in the file
//   - title and alt: non-empty strings
//   - date: a real calendar date written as a YYYY-MM-DD string, at most one
//     day after today in UTC. scripts/galeri-add.mjs is stricter (nothing after
//     today in Asia/Kuala_Lumpur); the build runs in UTC in CI, where Malaysia
//     is up to a day ahead, so it leaves that one day of room
//   - image: the large WebP under public/, a path of the form
//     img/<kind>/<name>.webp; width and height are its pixel size as positive
//     integers and must equal the size read from the file itself; the size
//     the file's RIFF header states must equal the file's real size, so a
//     file cut short fails
//   - srcset: a non-empty list of { path, w }; every file exists, every w
//     equals that file's real width, and `image` is one of them
//   - posters only: series, the id of one entry in `series`. A poster without
//     one is shown first on the page, under no heading. A series that no poster
//     names is an error, so the page never shows a heading over nothing
//   - videos only: youtube_id matches YOUTUBE_ID
// Records come back newest first; equal dates keep their order in the file.
//
// The images are self-hosted, so the pages ask no other origin for anything.
// A video record links out to YouTube and never embeds it.

import { closeSync, existsSync, fstatSync, openSync, readFileSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

export const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
export const GALLERY_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// One entry per gallery. `widths` are the files scripts/galeri-add.mjs makes
// (never wider than the source); `sizes` matches the columns in
// src/galeri.css; `eager` is how many images load without loading="lazy".
export const GALLERIES = Object.freeze({
  poster: Object.freeze({
    kind: 'poster',
    file: 'content/poster.yaml',
    key: 'posters',
    seriesKey: 'series',
    imageDir: 'img/poster',
    widths: Object.freeze([720, 1440]),
    sizes: '(min-width: 1296px) 24rem, (min-width: 768px) 31vw, 46vw',
    eager: 1,
  }),
  video: Object.freeze({
    kind: 'video',
    file: 'content/video.yaml',
    key: 'videos',
    imageDir: 'img/video',
    widths: Object.freeze([480, 960]),
    sizes: '(min-width: 1024px) 33vw, (min-width: 480px) 50vw, 100vw',
    eager: 1,
  }),
});

const MONTHS_MS = Object.freeze(['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis']);

function gallery(kind) {
  const config = GALLERIES[kind];
  if (!config) throw new Error(`gallery: unknown kind "${kind}"; use ${Object.keys(GALLERIES).join(' or ')}`);
  return config;
}

function fail(where, message) {
  throw new Error(`gallery: ${where}: ${message}`);
}

function isFilled(value) {
  return typeof value === 'string' && value.trim() !== '';
}

export function isIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// The latest date the build accepts: the day after `now` in UTC.
export function latestDate(now = new Date()) {
  return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// "2026-12-25" -> "25 Dis 2026", the short label under each picture.
export function dateLabel(date) {
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS_MS[month - 1]} ${year}`;
}

// The pixel size of a WebP file from its header (lossy VP8, lossless VP8L or
// extended VP8X), or null when the bytes are not a WebP image.
export function webpSize(bytes) {
  if (!bytes || bytes.length < 30) return null;
  if (bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WEBP') return null;
  const chunk = bytes.toString('latin1', 12, 16);
  if (chunk === 'VP8 ') {
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) return null;
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    if (bytes[20] !== 0x2f) return null;
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  if (chunk === 'VP8X') {
    return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  }
  return null;
}

// Reads the header of a file under public/ and the file's size on disk.
// `riffBytes` is the size the RIFF header states for the whole file: its size
// field (bytes 4 to 7) plus the 8 bytes before the payload.
function readWebpFile(path) {
  const header = Buffer.alloc(32);
  const fd = openSync(path, 'r');
  try {
    const read = readSync(fd, header, 0, header.length, 0);
    const size = webpSize(header.subarray(0, read));
    if (size === null) return null;
    return { ...size, riffBytes: header.readUInt32LE(4) + 8, fileBytes: fstatSync(fd).size };
  } finally {
    closeSync(fd);
  }
}

function imageFile(path, at, field, config, root) {
  const pattern = new RegExp(`^${config.imageDir}/[a-z0-9]+(?:-[a-z0-9]+)*\\.webp$`);
  if (typeof path !== 'string' || !pattern.test(path)) {
    fail(at, `${field} must be a path of the form ${config.imageDir}/<name>.webp`);
  }
  const full = join(root, 'public', path);
  if (!existsSync(full)) fail(at, `${field} ${path} does not exist under public/`);
  const size = readWebpFile(full);
  if (size === null) fail(at, `${field} ${path} is not a WebP image`);
  if (size.riffBytes !== size.fileBytes) {
    fail(at, `${field} ${path} is cut short or damaged: its header says ${size.riffBytes} bytes, the file is ${size.fileBytes} bytes`);
  }
  return size;
}

function positiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

// The `series` list of content/poster.yaml: Map of id -> { id, title, note,
// order }, in the order of the file. Empty when the file holds none.
function checkSeries(data, config) {
  const list = config.seriesKey === undefined ? undefined : data[config.seriesKey];
  if (list === undefined) return new Map();
  if (!Array.isArray(list) || list.length === 0) fail(config.file, `"${config.seriesKey}" must be a non-empty list, or left out`);
  const series = new Map();
  for (const [index, item] of list.entries()) {
    const at = `${config.file}: series ${isFilled(item?.id) ? item.id : index + 1}`;
    if (item === null || typeof item !== 'object' || Array.isArray(item)) fail(at, 'must be a mapping');
    for (const field of ['id', 'title', 'note']) {
      if (!isFilled(item[field])) fail(at, `${field} must be a non-empty string`);
    }
    if (!GALLERY_ID.test(item.id)) fail(at, 'id must be lower case letters, digits and hyphens');
    if (series.has(item.id)) fail(at, 'id is used twice');
    series.set(item.id, Object.freeze({ id: item.id, title: item.title.trim(), note: item.note.trim(), order: index }));
  }
  return series;
}

function checkRecord(record, index, config, root, latest, series) {
  const name = isFilled(record?.id) ? record.id : `record ${index + 1}`;
  const at = `${config.file}: ${name}`;
  if (record === null || typeof record !== 'object' || Array.isArray(record)) fail(at, 'must be a mapping');

  for (const field of ['id', 'title', 'alt', 'date', 'image']) {
    if (record[field] === undefined || record[field] === null) fail(at, `missing field ${field}`);
    if (typeof record[field] !== 'string') fail(at, `${field} must be a string`);
  }
  if (!GALLERY_ID.test(record.id)) fail(at, 'id must be lower case letters, digits and hyphens');
  if (!isFilled(record.title)) fail(at, 'title is empty');
  if (!isFilled(record.alt)) fail(at, 'alt is empty');
  if (!isIsoDate(record.date)) fail(at, `date "${record.date}" is not a YYYY-MM-DD date`);
  if (record.date > latest) fail(at, `date "${record.date}" is in the future (after ${latest})`);

  for (const field of ['width', 'height']) {
    if (record[field] === undefined || record[field] === null) fail(at, `missing field ${field}`);
    if (!positiveInteger(record[field])) fail(at, `${field} must be a positive integer`);
  }
  const size = imageFile(record.image, at, 'image', config, root);
  if (size.width !== record.width || size.height !== record.height) {
    fail(at, `width and height say ${record.width}x${record.height}, but ${record.image} is ${size.width}x${size.height}`);
  }

  if (record.srcset === undefined || record.srcset === null) fail(at, 'missing field srcset');
  if (!Array.isArray(record.srcset) || record.srcset.length === 0) fail(at, 'srcset must be a non-empty list');
  const srcset = record.srcset.map((item) => {
    if (item === null || typeof item !== 'object') fail(at, 'each srcset item must be { path, w }');
    if (!positiveInteger(item.w)) fail(at, 'srcset w must be a positive integer');
    const itemSize = imageFile(item.path, at, 'srcset path', config, root);
    if (itemSize.width !== item.w) fail(at, `srcset says ${item.path} is ${item.w}w, but the file is ${itemSize.width} px wide`);
    return { path: item.path, w: item.w };
  });
  if (!srcset.some((item) => item.path === record.image)) fail(at, `srcset must list the image ${record.image}`);

  const clean = {
    id: record.id,
    title: record.title.trim(),
    alt: record.alt.trim(),
    date: record.date,
    image: record.image,
    width: record.width,
    height: record.height,
    srcset,
  };
  if (record.series !== undefined) {
    if (config.seriesKey === undefined) fail(at, 'series is for posters only');
    if (!series.has(record.series)) fail(at, `series "${record.series}" is not in the "${config.seriesKey}" list`);
    clean.series = series.get(record.series);
  }
  if (config.kind === 'video') {
    if (record.youtube_id === undefined || record.youtube_id === null) fail(at, 'missing field youtube_id');
    if (typeof record.youtube_id !== 'string' || !YOUTUBE_ID.test(record.youtube_id)) {
      fail(at, 'youtube_id must be the 11 characters after "v=" in the YouTube address');
    }
    clean.youtubeId = record.youtube_id;
  }
  return Object.freeze(clean);
}

// Checks parsed YAML for one gallery and returns its records, newest first.
// `now` is the moment the dates are compared with; tests pass their own.
export function validateGallery(kind, data, { root = REPO_ROOT, now = new Date() } = {}) {
  const config = gallery(kind);
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    fail(config.file, `expected a mapping with the list "${config.key}"`);
  }
  const keys = [config.key, config.seriesKey].filter(Boolean);
  const extra = Object.keys(data).filter((key) => !keys.includes(key));
  if (extra.length > 0) fail(config.file, `unknown key ${extra.join(', ')}; the file holds only ${keys.map((key) => `"${key}"`).join(' and ')}`);
  if (!Array.isArray(data[config.key])) fail(config.file, `"${config.key}" must be a list; write "${config.key}: []" when it is empty`);

  const latest = latestDate(now);
  const series = checkSeries(data, config);
  const records = data[config.key].map((record, index) => checkRecord(record, index, config, root, latest, series));
  const seen = new Set();
  for (const record of records) {
    if (seen.has(record.id)) fail(`${config.file}: ${record.id}`, 'id is used twice');
    seen.add(record.id);
  }
  const unused = [...series.keys()].filter((id) => !records.some((record) => record.series?.id === id));
  if (unused.length > 0) fail(config.file, `series ${unused.join(', ')} has no item`);
  // Array.prototype.sort is stable, so equal dates keep their file order.
  return Object.freeze([...records].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)));
}

// Reads and checks content/<kind>.yaml under `root`.
export function loadGallery(kind, { root = REPO_ROOT, now = new Date() } = {}) {
  const config = gallery(kind);
  const path = join(root, config.file);
  if (!existsSync(path)) fail(config.file, 'file is missing');
  let data;
  try {
    data = parseYaml(readFileSync(path, 'utf8'));
  } catch (error) {
    fail(config.file, `not valid YAML: ${error.message}`);
  }
  return validateGallery(kind, data, { root, now });
}

// The newest record's date, or null for an empty list: the page's lastmod.
export function newestDate(records) {
  return records.length > 0 ? records[0].date : null;
}

// The records in the order a page shows them, as [series or null, records]
// pairs: first the records without a series, then each series in the order of
// the file. Inside a series the records keep the order they came in.
function bySeries(records) {
  const groups = new Map();
  for (const record of records) {
    const key = record.series ?? null;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }
  return [...groups].sort(([a], [b]) => (a?.order ?? -1) - (b?.order ?? -1));
}

// The `poster` or `video` object of the page's Handlebars context. `items` is
// every record in page order; `groups` is the same items under their series
// headings (`series` is null for the items without one). `prefix` is the path
// from the page to the site root ("" for a top-level page).
export function galleryContext(kind, records, { prefix = '' } = {}) {
  const config = gallery(kind);
  let shown = 0;
  const item = (record) => {
    const index = shown;
    shown += 1;
    return {
      id: record.id,
      title: record.title,
      alt: record.alt,
      date: record.date,
      dateLabel: dateLabel(record.date),
      href: config.kind === 'video' ? `https://www.youtube.com/watch?v=${record.youtubeId}` : `${prefix}${record.image}`,
      src: `${prefix}${record.image}`,
      srcset: record.srcset.map((source) => `${prefix}${source.path} ${source.w}w`).join(', '),
      sizes: config.sizes,
      width: record.width,
      height: record.height,
      lazy: index >= config.eager,
    };
  };
  const groups = bySeries(records).map(([series, list]) => ({
    series: series && { id: series.id, title: series.title, note: series.note, count: list.length },
    items: list.map(item),
  }));
  return { items: groups.flatMap((group) => group.items), groups };
}
