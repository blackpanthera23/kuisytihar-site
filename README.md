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
| `poster.html` | BM | Poster gallery, served at `/poster`, newest first. Built from `content/poster.yaml`, and only while that list has a record. Each poster links to its large WebP file |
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
