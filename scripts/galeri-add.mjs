// Adds one poster or one video thumbnail to the galleries. A local helper for
// Akmal's Mac: it needs the cwebp binary, so it never runs in CI and nothing
// in the build, the generator or the audits imports it.
//
//   npm run galeri:add -- poster <image> --title "..." --alt "..." --date YYYY-MM-DD
//   npm run galeri:add -- video  <image> --title "..." --alt "..." --date YYYY-MM-DD --youtube <id>
//   optional: --id <slug>       (default: made from the title)
//             --series <id>     (poster only: a heading in content/poster.yaml;
//                                without it the poster is shown first)
//
// What it does, in order, stopping with a message at the first problem:
//   1. checks the arguments: kind, title, alt, date (not after today in
//      Asia/Kuala_Lumpur), the YouTube id for a video, and that the id is not
//      already in the list. A title or alt with a currency amount ("RM" and
//      digits) or a percentage is refused: a result figure needs a
//      Source_Record and the owner's confirmation first
//   2. checks the source: the one path given, a regular file whose first
//      bytes are PNG, JPEG or WebP. No globbing and no shell: cwebp is
//      started with execFile and an argument array. A JPEG whose EXIF
//      Orientation tag is not 1 is refused, because cwebp drops the tag and
//      the picture would be published sideways
//   3. converts it to WebP in a temporary folder at the widths the page uses
//      (GALLERIES in build/gallery.js), never wider than the source
//   4. reads the real pixel size of every file it made
//   5. builds the record, adds it to the end of content/<kind>.yaml as text,
//      so the comments and the records already there keep their bytes, and
//      checks the new file with the build's own validator
//   6. only then copies the WebP files to public/img/<kind>/, never over a
//      file or a link that is already there, and writes the YAML: to a
//      temporary file beside it, which is then renamed over it. If the YAML
//      changed on disk since step 1 (another run, an editor), it stops. On a
//      refusal or an error the pictures it copied are removed and the YAML is
//      as it was
//
// It never stages, commits or pushes. Afterwards run `npm run generate` and
// the checks (CONTENT-GUIDE.md, "How to add a poster or a video").
//
// Exit codes: 0 added, 1 refused or failed, 2 bad arguments.

import { execFile } from 'node:child_process';
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { parse as parseYaml } from 'yaml';
import { GALLERIES, GALLERY_ID, isIsoDate, validateGallery, webpSize, YOUTUBE_ID } from '../build/gallery.js';

const run = promisify(execFile);

export const CWEBP = '/opt/homebrew/bin/cwebp';
export const MAX_TITLE = 80;
export const MAX_ALT = 250;
export const QUALITY = 82;

const ROOT = resolve(import.meta.dirname, '..');
const USAGE = [
  'usage: npm run galeri:add -- <poster|video> <image> --title "..." --alt "..." --date YYYY-MM-DD [--series <id>] [--youtube <id>] [--id <slug>]',
  '  <image>    one PNG, JPEG or WebP file',
  '  --series   the id of a series in content/poster.yaml (poster only, optional)',
  '  --youtube  the 11 characters after "v=" in the YouTube address (video only, required)',
].join('\n');

// Words the copy rules keep off the Malay pages (CONTENT-GUIDE.md "Voice").
const BANNED_WORDS = Object.freeze(['aku', 'kau', 'kami', 'pasukan']);
const EM_DASH = '\u2014';

// A result figure in a title or an alt text: "RM" followed by digits, or a
// percentage. CONTENT-GUIDE.md: a Result_Figure is published only with a
// Source_Record and Akmal's confirmation, and this helper has neither.
const CURRENCY = /(?<![\p{L}\p{N}])RM\s*\d/iu;
const PERCENTAGE = /\d\s*(?:%|\uFF05|peratus|percent)/iu;
const TIME_ZONE = 'Asia/Kuala_Lumpur';

class Refusal extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}

function refuse(message, code = 1) {
  throw new Refusal(message, code);
}

export function parseArgs(argv) {
  const options = {};
  const positional = [];
  const flags = { '--title': 'title', '--alt': 'alt', '--date': 'date', '--youtube': 'youtube', '--id': 'id', '--series': 'series' };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (Object.hasOwn(flags, arg)) {
      if (i + 1 >= argv.length) refuse(`${arg} needs a value`, 2);
      if (flags[arg] in options) refuse(`${arg} is given twice`, 2);
      options[flags[arg]] = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--')) {
      refuse(`unknown option ${arg}`, 2);
    } else {
      positional.push(arg);
    }
  }
  if (positional.length !== 2) refuse('give the kind and exactly one image path', 2);
  return { kind: positional[0], source: positional[1], ...options };
}

// The reason a title or an alt text is refused, or null.
export function textProblem(name, value, max) {
  if (typeof value !== 'string' || value.trim() === '') return `--${name} is empty`;
  const text = value.trim();
  if ([...text].length > max) return `--${name} is ${[...text].length} characters, over ${max}`;
  if (/[\r\n]/.test(text)) return `--${name} must be one line`;
  if (text.includes(EM_DASH)) return `--${name} contains an em dash; use a full stop, a comma or a colon`;
  for (const word of BANNED_WORDS) {
    if (new RegExp(`(?<![\\p{L}\\p{N}])${word}(?![\\p{L}\\p{N}])`, 'iu').test(text)) {
      return `--${name} contains "${word}"; the site says "saya" and "anda" and names no team`;
    }
  }
  const figure = CURRENCY.test(text) ? 'a currency amount' : PERCENTAGE.test(text) ? 'a percentage' : null;
  if (figure) {
    return `--${name} contains ${figure}; result figures need a Source_Record and the owner's confirmation, so leave the figure out`;
  }
  return null;
}

// Today's date in Malaysia as YYYY-MM-DD.
export function todayInMalaysia(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

// "Kos lead: apa nak tengok?" -> "kos-lead-apa-nak-tengok"
export function slugify(text) {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// 'png', 'jpeg' or 'webp' from the first bytes, or null.
export function imageType(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg';
  if (bytes.length >= 12 && bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

// The EXIF Orientation tag (1 to 8) of a JPEG, or null when the bytes are
// not a JPEG or carry no such tag. Reads the first IFD of the Exif APP1
// segment, which is where cameras and phones write it.
export function jpegOrientation(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let at = 2;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at += 1; // a fill byte before the marker
      continue;
    }
    if (marker === 0xda || marker === 0xd9) return null; // picture data starts: no Exif before it
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      at += 2; // markers without a length
      continue;
    }
    const length = bytes.readUInt16BE(at + 2);
    if (length < 2) return null;
    const end = Math.min(at + 2 + length, bytes.length);
    if (marker === 0xe1 && bytes.toString('latin1', at + 4, at + 10) === 'Exif\0\0') {
      const tiff = at + 10;
      if (tiff + 8 > end) return null;
      const order = bytes.toString('latin1', tiff, tiff + 2);
      if (order !== 'II' && order !== 'MM') return null;
      const u16 = (offset) => (order === 'II' ? bytes.readUInt16LE(offset) : bytes.readUInt16BE(offset));
      const u32 = (offset) => (order === 'II' ? bytes.readUInt32LE(offset) : bytes.readUInt32BE(offset));
      if (u16(tiff + 2) !== 42) return null;
      const ifd = tiff + u32(tiff + 4);
      if (ifd + 2 > end) return null;
      const count = u16(ifd);
      for (let i = 0; i < count; i += 1) {
        const entry = ifd + 2 + i * 12;
        if (entry + 12 > end) return null;
        if (u16(entry) === 0x0112) return u16(entry + 8);
      }
      return null;
    }
    at += 2 + length;
  }
  return null;
}

function checkSource(path) {
  let stats;
  try {
    stats = statSync(path);
  } catch {
    refuse(`source ${path} does not exist`);
  }
  if (!stats.isFile()) refuse(`source ${path} is not a file`);
  const bytes = readFileSync(path);
  const type = imageType(bytes);
  if (type === null) refuse(`source ${path} is not a PNG, JPEG or WebP image`);
  const orientation = type === 'jpeg' ? jpegOrientation(bytes) : null;
  if (orientation !== null && orientation !== 1) {
    refuse(
      `source ${path} has EXIF Orientation ${orientation}: its pixels are stored turned or mirrored, and the converted file would be published that way. ` +
        'Rotate or re-export the picture first so it is upright with Orientation 1 or no tag, then run this again',
    );
  }
}

function quote(text) {
  return JSON.stringify(text);
}

// The YAML text of one record, in the shape the comment block documents.
export function recordYaml(record) {
  const lines = [
    `  - id: ${quote(record.id)}`,
    `    title: ${quote(record.title)}`,
    `    alt: ${quote(record.alt)}`,
    `    date: ${quote(record.date)}`,
    ...(record.youtube_id ? [`    youtube_id: ${quote(record.youtube_id)}`] : []),
    ...(record.series ? [`    series: ${quote(record.series)}`] : []),
    `    image: ${record.image}`,
    `    width: ${record.width}`,
    `    height: ${record.height}`,
    '    srcset:',
    ...record.srcset.map((item) => `      - { path: ${item.path}, w: ${item.w} }`),
  ];
  return `${lines.join('\n')}\n`;
}

// The YAML file with one record added at the end. Text in, text out: every
// byte already there stays, except that an empty "key: []" line becomes
// "key:". Throws when the file is not laid out the way this helper writes it.
export function appendRecord(source, key, block) {
  const empty = new RegExp(`^${key}:[ \\t]*\\[\\][ \\t]*$`, 'm');
  if (empty.test(source)) {
    const index = source.search(empty);
    const end = source.indexOf('\n', index);
    if (source.slice(end === -1 ? source.length : end + 1).trim() !== '') {
      refuse(`"${key}: []" is not the last line of the file; add the record by hand`);
    }
    return `${source.slice(0, index)}${key}:\n${block}`;
  }
  const lines = source.replace(/\n+$/, '').split('\n');
  const last = lines.at(-1) ?? '';
  if (!new RegExp(`^${key}:[ \\t]*$`, 'm').test(source) || !/^ {4,}\S/.test(last)) {
    refuse(`the list "${key}" is not the last thing in the file; add the record by hand`);
  }
  return `${lines.join('\n')}\n${block}`;
}

// The widths to make from a source `width` px wide: each page width, capped
// at the source, without repeats. Never an upscale.
export function targetWidths(widths, width) {
  return [...new Set(widths.map((w) => Math.min(w, width)))].sort((a, b) => a - b);
}

async function convert(cwebp, args) {
  try {
    await run(cwebp, args, { maxBuffer: 16 * 1024 * 1024 });
  } catch (error) {
    refuse(`cwebp failed: ${(error.stderr || error.message).toString().trim().split('\n').at(-1)}`);
  }
}

// Returns the exit code; never throws. `root`, `cwebp` and `now` are for tests.
export async function main(argv = process.argv.slice(2), { root = ROOT, cwebp = CWEBP, now = new Date(), log = console.log, error = console.error } = {}) {
  let work = null;
  let tempYaml = null;
  let lock = null;
  const moved = [];
  try {
    const args = parseArgs(argv);
    const config = GALLERIES[args.kind];
    if (!Object.hasOwn(GALLERIES, args.kind)) refuse(`kind must be poster or video, not "${args.kind}"`, 2);

    for (const [name, max] of [['title', MAX_TITLE], ['alt', MAX_ALT]]) {
      const problem = textProblem(name, args[name], max);
      if (problem) refuse(problem);
    }
    if (!isIsoDate(args.date)) refuse('--date must be a real date written as YYYY-MM-DD');
    const today = todayInMalaysia(now);
    if (args.date > today) refuse(`--date ${args.date} is in the future; today is ${today} in Malaysia`);
    if (config.kind === 'video') {
      if (!YOUTUBE_ID.test(args.youtube ?? '')) refuse('--youtube must be the 11 characters after "v=" in the YouTube address');
    } else if (args.youtube !== undefined) {
      refuse('--youtube is for a video only', 2);
    }
    if (args.series !== undefined && config.seriesKey === undefined) refuse('--series is for a poster only', 2);
    const id = args.id ?? slugify(args.title);
    if (!GALLERY_ID.test(id)) refuse(`id "${id}" must be lower case letters, digits and hyphens; pass --id`);
    // The id becomes the public file name and the page anchor, so the rule on
    // result figures in text covers it too (a slug has hyphens, not spaces).
    if (/(?:^|-)rm-?\d/.test(id) || /\d-?(?:peratus|percent)(?:-|$)/.test(id)) {
      refuse(`id "${id}" holds a result figure; file names are public, so pass an --id without it`);
    }

    const yamlPath = join(root, config.file);
    if (!existsSync(yamlPath)) refuse(`${config.file} is missing`);
    // One run at a time: two runs that read the same list would each write
    // their own record over the other's. mkdir is atomic, so it is the lock.
    const lockPath = `${yamlPath}.galeri-add.lock`;
    try {
      mkdirSync(lockPath);
    } catch {
      refuse(`${config.file} is locked by another galeri:add run (${lockPath}); wait for it, or remove that empty folder if no run is active`);
    }
    lock = lockPath;
    const before = readFileSync(yamlPath, 'utf8');
    const list = parseYaml(before);
    const existing = validateGallery(config.kind, list, { root, now });
    if (args.series !== undefined) {
      const known = (list[config.seriesKey] ?? []).map((series) => series.id);
      if (!known.includes(args.series)) refuse(`--series "${args.series}" is not in ${config.file}; use ${known.join(', ') || 'none, the file holds no series'}`);
    }
    if (existing.some((record) => record.id === id)) refuse(`id "${id}" is already in ${config.file}; pass another --id`);

    const source = resolve(args.source);
    checkSource(source);
    if (!existsSync(cwebp)) refuse(`cwebp is not at ${cwebp}; install it with "brew install webp"`);

    // Full size first, to learn the source width; then each smaller width.
    work = mkdtempSync(join(tmpdir(), 'galeri-add-'));
    const full = join(work, 'full.webp');
    await convert(cwebp, ['-quiet', '-q', String(QUALITY), '-metadata', 'none', source, '-o', full]);
    const fullSize = webpSize(readFileSync(full));
    if (fullSize === null) refuse('cwebp wrote a file that is not a WebP image');

    const files = [];
    for (const width of targetWidths(config.widths, fullSize.width)) {
      const temp = join(work, `${width}.webp`);
      if (width === fullSize.width) copyFileSync(full, temp);
      else await convert(cwebp, ['-quiet', '-q', String(QUALITY), '-metadata', 'none', '-resize', String(width), '0', source, '-o', temp]);
      const size = webpSize(readFileSync(temp));
      if (size === null || size.width !== width) refuse(`cwebp did not write a ${width} px wide file`);
      const path = `${config.imageDir}/${id}-${width}.webp`;
      if (existsSync(join(root, 'public', path))) refuse(`public/${path} already exists; pass another --id`);
      files.push({ temp, path, w: width, height: size.height });
    }

    const largest = files.at(-1);
    const record = {
      id,
      title: args.title.trim(),
      alt: args.alt.trim(),
      date: args.date,
      ...(config.kind === 'video' ? { youtube_id: args.youtube } : {}),
      ...(args.series !== undefined ? { series: args.series } : {}),
      image: largest.path,
      width: largest.w,
      height: largest.height,
      srcset: files.map((file) => ({ path: file.path, w: file.w })),
    };
    const after = appendRecord(before, config.key, recordYaml(record));

    // Copy the pictures in, then check the new YAML against them with the
    // build's validator before it is written. A target goes on the rollback
    // list before its copy starts, so a copy that stops halfway is removed
    // too. COPYFILE_EXCL never writes over a file or through a link that is
    // already there; such a target is not ours, so it leaves the list.
    mkdirSync(join(root, 'public', config.imageDir), { recursive: true });
    for (const file of files) {
      const target = join(root, 'public', file.path);
      moved.push(target);
      try {
        copyFileSync(file.temp, target, constants.COPYFILE_EXCL);
      } catch (failure) {
        if (failure.code !== 'EEXIST') throw failure;
        moved.pop();
        refuse(`public/${file.path} already exists; pass another --id`);
      }
    }
    const checked = validateGallery(config.kind, parseYaml(after), { root, now });
    if (checked.length !== existing.length + 1 || !checked.some((item) => item.id === id)) {
      refuse(`the new ${config.file} does not read back as ${existing.length + 1} records; nothing was changed`);
    }
    // Another run or an editor may have changed the list since it was read.
    if (readFileSync(yamlPath, 'utf8') !== before) {
      refuse(`${config.file} changed while this ran; nothing was changed. Run the command again`);
    }
    // Write beside the list and rename over it, so the list is never half
    // written. "wx" refuses a temporary file that is already there.
    tempYaml = `${yamlPath}.galeri-add-${process.pid}.tmp`;
    writeFileSync(tempYaml, after, { flag: 'wx' });
    renameSync(tempYaml, yamlPath);
    tempYaml = null;
    moved.length = 0;

    log(`added ${config.kind} "${id}" to ${config.file}`);
    for (const file of files) log(`wrote public/${file.path} (${file.w}x${file.height})`);
    log('next: npm run generate, then npm run build, npm test and npm run audit. Nothing was committed.');
    return 0;
  } catch (failure) {
    for (const path of moved) rmSync(path, { force: true });
    if (tempYaml !== null) rmSync(tempYaml, { force: true });
    error(`galeri:add: ${failure.message}`);
    if (failure instanceof Refusal && failure.code === 2) error(USAGE);
    return failure instanceof Refusal ? failure.code : 1;
  } finally {
    if (lock !== null) rmSync(lock, { recursive: true, force: true });
    if (work !== null) rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await main();
}
