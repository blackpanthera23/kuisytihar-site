# kuisytihar.com

Vite static site for Kuisytihar Digital Hub (KDH).

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build     # writes dist/, multi-page
npm run preview
```

## Pages

Hand-written HTML entries are wired in `vite.config.js`:

| File | Language | Purpose |
|---|---|---|
| `index.html` | BM | Landing page: services, process, working systems, fit check, contact |
| `about.html` | English | Who runs the business, when it started, what it does not claim |
| `facts.html` | English | Registration number, entity type, dates, domain details |
| `changelog.html` | English | Dated site and business history, newest first |
| `consulting.html` | BM | Booking page for the 30 minute funnel review session: agenda, preparation, fit, questions. Links out to the Google Calendar appointment schedule |
| `privacy.html` | English | Privacy policy for the Meta apps built by this business (data, sharing, retention, deletion, contact) |
| `blog/index.html` | BM | Blog index, newest article first. Built from `content/blog/` |
| `blog/<slug>/index.html` | BM | One page per article in `content/blog/<slug>.md`. Written by `npm run generate`; how to add one is in `CONTENT-GUIDE.md` |
| `branding.html` | EN | The brand guideline 2.0, served at `/branding`, in its own look: `branding/` for tokens, layout, pictures and script, `build/branding.js` for its data, `public/brand/` for the logo files and the kit |
| `poster.html` | BM | Poster gallery, served at `/poster`, one series at a time. Built from `content/poster.yaml`, and only while that list has a record. Each poster links to its large WebP file |
| `video.html` | BM | Video gallery, served at `/video`, newest first. Built from `content/video.yaml`, and only while that list has a record. Self-hosted thumbnails that link out to YouTube; nothing is embedded |

`poster.html` and `video.html` are in the repository all the time, but
`site.manifest.js` lists each one only while its YAML list has a record, and
the build inputs come from the manifest. With an empty list the page is not
built, linked or put in the sitemap. `npm run galeri:add` adds a record on the
Mac (it needs `cwebp`); the steps are in `CONTENT-GUIDE.md`, "How to add a
poster or a video".

The three English pages exist so a crawler or an automated review system can
confirm the business and the site are real and how old they are. They carry
`Organization`, `AboutPage` and `WebPage` JSON-LD, and they are listed with
`lastmod` in `public/sitemap.xml`.

`privacy.html` additionally serves as the Privacy Policy URL for Meta app
review. Reviewers must be able to fetch it without a login, so it stays at the
domain root and must never be moved behind the Pages build's `404.html` or a
client-side route. Its URL for the Meta dashboard is
`https://kuisytihar.com/privacy.html`.

Facts on those pages must stay sourced. Current sources: SSM certificate
202403000557 (JM0997416-U), SSM renewal receipt 25 September 2025, domain
registration 16 March 2025, WordPress install 5 August 2026, static build
16 September 2026. Never invent or round a date to look older.

## Weekly improvement loop

Every Monday a loop outside this repository measures the site, picks one
improvement and opens a pull request here. This repository gives it three
things (added 2026-12-25):

| What | Command | What it does |
|---|---|---|
| Byte budget | `npm run audit -- budget` | Fails when a page has more than 150 KB of CSS and JavaScript after gzip, or more than 400 KB of images in the first viewport. No browser: the markup decides which images count (see the limits below, and `audits/lib/weight.js`). |
| Article audits | `npm run audit -- meta styles` | The blog index and the articles follow the same metadata and style rules as the main pages. Each article's `BlogPosting` and breadcrumb data must match the page. |
| Snapshot | `npm run --silent loop:snapshot` | Prints one JSON document: articles, page weights, internal links and structured data. It reads `dist/`, so run `npm run build` first. |

The two audits are part of `npm run audit`, which runs on every pull request
into `main` and again before every deploy.

How the loop uses them on a Monday:

1. `npm run build`, then `npm run loop:snapshot -- --live --out <file outside the repo>`.
   `--live` adds the status and timing of every sitemap page on
   kuisytihar.com, two home page headers and Google PageSpeed Insights numbers
   for the home page, `/consulting` and the newest article. The folder of the
   `--out` file must exist already. A relative path starts at the folder you
   run the command from, also with `npm --prefix`, not at this repository.
2. Compare the file with last week's and pick one improvement.
3. Make the change, run the checks, and take a second snapshot without
   `--live` to show the difference in the pull request.

Limits to know:

- The image budget counts every image without `loading="lazy"`, and lazy images
  that are marked (`data-above-fold`, `data-first-view`) or sit at the top of
  `<main>`: up to the end of the first section, or up to the first `<h2>` in an
  article. A lazy image further down counts as 0, even if a tall screen shows
  it at once. Mark such an image `data-above-fold`.
- CSS background images are not counted at all. Check the size of a new one by
  hand.
- PageSpeed Insights needs an API key. Without one Google answers with HTTP 429
  and a daily quota of 0 (seen on 2026-12-25 and 2026-12-28), and the snapshot
  records `"status": "unavailable"` with the reason. Do not read that as a
  score. The key is Akmal's: he enables "PageSpeed Insights API" in Google
  Cloud, creates a key restricted to that API, and stores it on his Mac with
  `security add-generic-password -a "$USER" -s kdh-pagespeed -w`, which asks for
  the key without showing it. The snapshot reads it from there, or from the
  variable `PAGESPEED_API_KEY`. Never put it in a file here: the repository is
  public.
- The speed targets of the spec (Performance 90, LCP 2.5 s, CLS 0.1, TBT
  200 ms) need a browser, so no check here fails on them.
- The timings of the live pages depend on the network of the machine that runs
  the snapshot. Compare them only between runs on the same machine.

## Deploy

GitHub Actions builds and publishes `dist/` to GitHub Pages on every push to
`main` (`.github/workflows/deploy-pages.yml`). `dist/` is not committed.

Live: **https://kuisytihar.com/** (custom domain on the repo's Pages site)

TLS is a Let's Encrypt certificate for `kuisytihar.com`, issued by GitHub Pages
and auto-renewed. HTTPS is enforced: `http://` and both `www` forms 301 to
`https://kuisytihar.com/`.

Fallback: https://blackpanthera23.github.io/kuisytihar-site/ (301s to the domain)

### DNS

The zone lives in Cloudflare. Apex `kuisytihar.com` has four `A` records to the
GitHub Pages addresses (185.199.108-111.153), all **DNS only**. `www` is a
DNS-only `CNAME` to `blackpanthera23.github.io`. Both must stay DNS only, because
Cloudflare's proxy would intercept the certificate issuance and the Pages custom
domain check.

Mail records (MX `smtp.google.com`, SPF, DKIM, DMARC) and the five Google
Workspace `CNAME`s (`business`, `calendar`, `drive`, `g`, `sites`) are untouched.
A pre-cutover snapshot is in
`claude-outbox/kuisytihar/2026-10-11/dns-backup-pre-cutover-20261011.json`.

`base` is `./` in `vite.config.js` so the same build works at a domain root
and at a project subpath.

## Booking

Every "Tempah sesi 30 minit" button leads to `consulting.html`. The one booking
button on that page opens this Google Calendar appointment schedule:

`https://calendar.app.google/xdUFWLS56EgWv47c6`

Title `Semak funnel · 30 minit`, 30 minutes, Monday to Friday 09:00–17:00
`Asia/Kuala_Lumpur`, Google Meet link generated at booking, 60 days in advance,
4 hours minimum notice. Owner account is `akmal@kuisytihar.com`. The booking
page is public and needs no login. The footer of every page also links to it as
plain text, and `/book/` redirects to it. If that schedule is deleted, change
`BOOKING_URL` in `site.manifest.js`, then run `npm run generate`.

## Content integrity

The portfolio presents real KDH working systems. It does not claim client outcomes, certifications, testimonial quotes or performance figures. Replace the email or booking CTA only with a confirmed, monitored destination.

## Short links

| Path | Behaviour |
|---|---|
| `/book/` | Redirects to the Google Calendar appointment schedule. `<meta refresh>` plus `location.replace`, a visible fallback button for JavaScript-off, `noindex` and `Disallow: /book/` in robots.txt |

Add another one by copying `book/index.html` to `<name>/index.html` and adding
`<name>: resolve(import.meta.dirname, '<name>/index.html')` to the `rollupOptions.input`
list in `vite.config.js`. The directory layout is what makes the extensionless URL
work on GitHub Pages.
