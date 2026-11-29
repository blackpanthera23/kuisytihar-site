# Implementation Plan: site-revamp

## Overview

Rebuild kuisytihar.com on a `site-revamp` branch cut from `main`. The design fixes the stack: JavaScript (ES modules) on Node 22, Vite 7 with `vite-plugin-handlebars` for shared partials, and Vitest with fast-check for tests. The plan follows the design's phases:

- **Phase 0 (tasks 1 to 19):** taste-independent work. Branch, guide files, asset decisions, tooling, page manifest, audit library and its tests, partials, utility-page preservation, base styles and script, claims and portfolio systems, CI checks, information architecture and copy, measurement and release harnesses.
- **Direction-Selection Checkpoint (task 20):** stops for the owner. No task from 21 onward may start until 20.3 is checked.
- **Phase 1 rollout (tasks 21 to 25):** apply the chosen identity across the pages, the conditional YouTube Hype guide, the final guide files.
- **Verification (tasks 26 and 27), release (task 28), post-release checks against the live production URL (task 29).**

Conventions for every task:

- **[OWNER]** marks an action only Akmal can take. The agent prepares what the action needs, records the decision in `acceptance/owner-decisions.md` with the date and Akmal's words, then stops and waits.
- No file is deleted without the owner's explicit approval of that path. Prefer archiving: copy to `.backups/site-revamp-archive/` and verify the checksum, or move with `git mv`. "ok" or silence is not approval of a deletion.
- Never run `git reset`, `git checkout -- <file>`, `git restore` on uncommitted work, `git clean`, `git stash drop`, a force push, or a rebase of a pushed branch.
- Stage files by path, never `git add -A`. Never commit `dist/`, `node_modules/`, `.backups/`, `variants/`, other `.kiro/` content, or the uncommitted hero files and `public/og-image.png` before the owner decides on them.
- Tracked files may be rewritten in place because git keeps the previous version. Untracked or uncommitted files are never overwritten without the owner's approval of that file.
- Never change DNS or `public/CNAME`. Never run `deploy-pages.yml` by `workflow_dispatch` from `site-revamp`. Never weaken an audit to make CI pass.

## Tasks

### Phase 0: taste-independent foundation

- [-] 1. Create the `site-revamp` branch from `main` and commit the spec
  - Preflight, read-only: confirm `main` and `origin/main` are both `b2ec0dd`; confirm `git log main..feature/youtube-hype-bm` shows only `3a1eabe` and that `origin/feature/youtube-hype-bm` contains it; confirm `git diff --quiet main feature/youtube-hype-bm -- public/hero-lead-path-poster.jpg public/hero-lead-path.mp4` exits 0, so the switch can carry the two modified files
  - Save the output of `git status --porcelain` and the `shasum -a 256` of `public/hero-lead-path-poster.jpg`, `public/hero-lead-path.mp4`, `public/og-image.png` and every file under `variants/` into a new `.backups/site-revamp-preflight-<timestamp>/` folder, and copy the three binaries there with `cp -n` as a precaution (`.backups/` is already git-ignored)
  - Run `git switch -c site-revamp main`. Git carries the two modified hero files and leaves the untracked `public/og-image.png`, `variants/` and `.kiro/` untouched. `blog/youtube-hype/index.html` leaves the working tree because `main` does not track it; it stays in `3a1eabe` on `origin/feature/youtube-hype-bm`
  - If git refuses the switch, stop and ask the owner. Do not add `--force`, `--discard-changes` or `--merge`
  - After the switch, compare `git status --porcelain` and the checksums with the preflight record; they must match
  - Stage only `.kiro/specs/site-revamp/` by path, confirm `git diff --cached --name-only` lists only `.config.kiro`, `requirements.md`, `design.md` and `tasks.md`, and commit `docs(spec): add site-revamp requirements, design and tasks`. Leave the hero files, `public/og-image.png`, `variants/`, `.kiro/specs/portfolio-website/` and `.kiro/specs/reference-library-redesign/` unstaged
  - Do not push yet; task 14.1 asks the owner first
  - _Requirements: 15.1, 15.2, 15.4, 15.5, 15.6_

- [ ] 2. Retire the Declaration Sheet in the guide files
  - [~] 2.1 [OWNER] Confirm that this rebuild supersedes the Declaration Sheet brand lock
    - Agent: show the owner that the knowledge base records the Declaration Sheet identity and the tagline "Diukur, bukan diagak." as "brand v1 locked until 2027-01-16", and that `CLAUDE.md` and `CONTENT-GUIDE.md` still say "Preserve the Declaration Sheet identity"
    - Owner: confirm in writing that the rebuild supersedes the lock, and update or annotate the knowledge-base entry (or tell the agent to append a note to it) so later sessions do not treat the lock as current
    - Agent: record the confirmation in `acceptance/owner-decisions.md`; do not start 2.2 without it
    - _Requirements: 1.1, 15.11_
  - [~] 2.2 Rewrite `CLAUDE.md`, `DESIGN.md` and `CONTENT-GUIDE.md` as interim guides and mark `RESEARCH.md` superseded
    - `CLAUDE.md`: the spec in `.kiro/specs/site-revamp/` is the source of truth; the Declaration Sheet is retired (cite 2.1); the conventions from the Overview; the owner-only actions; keep the relative-link and no-em-dash rules; drop "Read DESIGN.md and RESEARCH.md before changing UI" and the ENERGY/RHYTHM/MOTION dial
    - `DESIGN.md`: identity "pending the Direction-Selection Checkpoint (task 20)"; the taste-independent rules from the design (token names, type and spacing scales, grid, breakpoints, component inventory, motion and accessibility rules); every AI_Slop_Pattern as a banned item with a visible-in-review test; a "retired, do not restore" list naming the old palette, the Georgia and Arial pairing, margin section numbers, registration marks and the availability stamp
    - `CONTENT-GUIDE.md`: the voice (saya, short specific sentences, natural BM-English code-switching, what happens next at each decision point), banned words, no em dash, no placeholder text, solo operation, abbreviations spelled out at first use, the claim process (`data-claim`, register, Source_Record, same-commit rule), and the steps to add a Portfolio_Entry with the Permission_Record check; remove the old "Claude prompt" block. State that the repository is public, so a Source_Record names a private source by a neutral label and never holds a third-party identifier, account ID or token
    - `RESEARCH.md`: add a superseded notice at the top and keep the file
    - _Requirements: 1.4, 2.2, 2.4, 2.5, 2.6, 2.7, 2.8, 3.5, 10.12, 15.11, 15.13_

- [ ] 3. Record and apply the asset decisions
  - [~] 3.1 Write the asset decision table in `acceptance/owner-decisions.md`
    - One row each for `public/hero-lead-path-poster.jpg` and `public/hero-lead-path.mp4` (modified, uncommitted), `public/og-image.png` (untracked, 1200x628, a Declaration Sheet artifact), `public/og-image.jpg` (tracked, 1200x630, 72 KB), `img/plate-*.webp` (tracked, used by the old home and portfolio pages), `variants/` (untracked, 41 MB) and `.backups/` (git-ignored)
    - Columns: path, git status, size, SHA-256 from the task 1 record, where it is used, the design default, and the owner's decision (keep, replace, archive, or decide at task 20)
    - _Requirements: 15.4_
  - [~] 3.2 [OWNER] Decide keep, replace or archive for each asset
    - Owner: fill in the decision column; removing any file from `public/` or from the project tree needs the owner's explicit approval of that path
    - _Requirements: 15.3, 15.4_
  - [~] 3.3 Carry out the decisions that do not wait for the visual direction
    - Keep: commit the file on its own, with a message naming the decision
    - Archive: copy the file to `.backups/site-revamp-archive/` and verify the checksum; then, only with the owner's approval of that path, move it out of `public/` so it stops shipping (`git mv` for tracked files, `mv` for untracked ones). For `variants/`, archive means leaving it on disk and adding `variants/` to `.gitignore`
    - Replace, or decide at task 20: leave the file untouched until task 23.5
    - Confirm `.gitignore` still lists `dist/`, `node_modules/` and `.backups/`
    - _Requirements: 15.3, 15.4, 15.5, 15.6_

- [~] 4. Set up the test tooling
  - Install pinned dev dependencies with `npm install --save-dev --save-exact`: `vitest` (a version that supports Vite 7.3), `fast-check`, `@fast-check/vitest`, an HTML parser such as `linkedom`, `yaml`, and `happy-dom` for DOM tests
  - Add `vitest.config.js` with a setup file that calls `fc.configureGlobal({ numRuns: 100 })`, and the script `test` (`vitest --run`)
  - Confirm `npm ci` and `npm test` work on Node 22 with the updated `package-lock.json`
  - _Requirements: 16.4_

- [ ] 5. Create the page manifest and the generated public files
  - [~] 5.1 Write `site.manifest.js`
    - Export `BOOKING_URL`, `BUSINESS_EMAIL`, `SITE_ORIGIN`, `PRIMARY_CTA_LABEL` ("Tempah sesi 30 minit") and one PageRecord per page on `main`: home, portfolio, consulting (`/consulting`), about, facts, changelog, privacy, 404, `book/`, `start-here.html` and `oauth-callback.html`
    - Set languages per Open Decision 1 (BM for home, portfolio, consulting and 404; English for the Verification_Pages and privacy), the group, `frozen: true` for `start-here.html` and `oauth-callback.html`, header-nav membership (five links or fewer), footer membership, `indexable`, `inSitemap`, `lastmod`, the canonical URL, `ogImage` (interim `og-image.jpg`), and draft titles and descriptions
    - Export `validateManifest(pages)`, which throws on more than five header links, a Core_Page other than 404 missing from the footer, `inSitemap` true for `404.html`, `book/`, `start-here.html` or `oauth-callback.html`, `indexable` true on a noindex page, a duplicate or over-length title (60) or description (160), or an empty required field
    - _Requirements: 2.3, 4.1, 4.4, 4.5, 7.5, 9.1, 9.5, 9.7, 11.1, 13.4, 13.8, 13.9, 16.2_
  - [~] 5.2 Write the sitemap and robots generator and the sitemap audit
    - `scripts/generate.mjs` renders `public/sitemap.xml` (indexable pages with `lastmod`) and `public/robots.txt` (allow crawling, `Disallow: /book/`, the sitemap URL) from the manifest; `npm run generate` writes them, and `npm run generate -- --check` exits non-zero when the committed files are stale and never writes
    - `audits/sitemap.js`: pure functions that compare a sitemap, a robots file and the set of `noindex` pages against the manifest
    - _Requirements: 9.5, 9.6, 9.7_
  - [ ]* 5.3 Write property test for sitemap, robots and noindex agreement
    - **Property 10: Sitemap, robots and noindex agree with the manifest**
    - **Validates: Requirements 9.5, 9.6, 9.7**
  - [ ]* 5.4 Write unit tests for `validateManifest`
    - One failing fixture per invariant, and the real manifest passing
    - _Requirements: 4.4, 4.5, 9.1, 9.5, 9.7_

- [ ] 6. Build the audit runner and the copy and content audits
  - [~] 6.1 Write the shared HTML helpers and the audit runner
    - `audits/lib/`: parse built HTML, extract visible text (outside `script`, `style` and `template`, plus `alt` text), and resolve a URL to a file in `dist/` the way GitHub Pages does (`consulting` to `consulting.html`, `book/` to `book/index.html`, `https://kuisytihar.com/...` to the matching file)
    - `audits/run.js`: loads every `audits/*.js` module that exports `run`, scopes each audit by the manifest's page groups and `frozen` flags, prints a report (page, element, value) and exits non-zero on any violation; `npm run audit` runs all audits and `npm run audit -- <name>` runs one
    - Frozen pages are reported as exempt, never skipped silently
    - _Requirements: 5.7, 14.1, 14.13_
  - [~] 6.2 Write the copy audit `audits/copy.js`
    - Print exactly three counts for the Core_Pages and content pages: em dashes (U+2014), banned words and phrases (seamless, cutting-edge, revolutionary, unlock, elevate, empower, game-changing, solusi, synergy, one-stop, in any case and next to any punctuation) and placeholders (lorem, TODO, coming soon, xxx)
    - Register checks: fail on "aku" or "kau" on BM pages; flag "kami", "pasukan", "we", "our team" and superlatives about other operators ("terbaik", "paling", "nombor satu", "best", "#1") for review
    - Legacy-sentence check: fail on any sentence whose normalized SHA-256 matches a sentence from `main`'s `index.html`, `portfolio.html` or `consulting.html`, unless it is listed in `audits/config/approved-legacy-sentences.txt` with an owner approval in `acceptance/owner-decisions.md`; store hashes, not text, in `audits/config/legacy-sentence-hashes.txt` so the old third-party text is not republished
    - _Requirements: 2.1, 2.4, 2.5, 2.6, 2.7, 2.11, 3.3, 14.9_
  - [ ]* 6.3 Write property test for the copy audit
    - **Property 1: Copy audit detects em dashes, banned words and placeholder text**
    - **Validates: Requirements 2.4, 2.5, 2.11, 14.9**
  - [~] 6.4 Write the content audit `audits/content.js`
    - Average sentence length of 20 words or fewer on each BM Core_Page; service blocks (`data-service`) with all five parts present and non-empty (`data-part` values for, do, provide, receive, next); at least two distinct `data-layout` values on pages with four or more sections; a heading in every section; the home `data-section` order positioning, services, work, process, fit, booking; any section whose text repeats on another page (header and footer excluded)
    - _Requirements: 1.7, 1.8, 2.9, 2.10, 4.3, 4.6_
  - [ ]* 6.5 Write property test for BM sentence length
    - **Property 16: BM sentence length stays within budget**
    - **Validates: Requirements 2.9**
  - [ ]* 6.6 Write property test for service description completeness
    - **Property 17: Service descriptions are complete**
    - **Validates: Requirements 2.10**
  - [ ]* 6.7 Write property test for section layout variety
    - **Property 18: Section layout variety on dense pages**
    - **Validates: Requirements 1.8**

- [ ] 7. Build the link and structure audits
  - [~] 7.1 Write the link audit `audits/links.js`
    - Resolver for every internal `href`, `src`, `srcset` entry and anchor, including cross-page fragments such as `index.html#servis`
    - Classifier that passes relative paths and absolute `https://kuisytihar.com` URLs and flags root-absolute, `localhost` and `javascript:` values; on `404.html`, internal links must be absolute `https://kuisytihar.com` URLs
    - Dead-control detector for `href="#"`, an empty `href`, `javascript:` links and buttons without a handler marker (`data-action` or `type="submit"`)
    - External links need `rel="noopener"`; new-tab links also need a name that says they open a new tab; generic link names ("click here", "read more", "klik sini", "baca lagi") fail
    - _Requirements: 5.1, 5.2, 5.3, 5.5, 5.6, 5.7, 5.8, 7.9, 16.6_
  - [ ]* 7.2 Write property test for link resolution
    - **Property 2: Internal references resolve to existing targets**
    - **Validates: Requirements 5.1, 5.2, 5.7, 5.8**
  - [ ]* 7.3 Write property test for relative-link classification
    - **Property 3: Internal links are relative, never root-absolute or localhost**
    - **Validates: Requirements 5.3, 16.6**
  - [ ]* 7.4 Write property test for dead controls
    - **Property 4: No dead controls**
    - **Validates: Requirements 5.6, 14.2**
  - [ ]* 7.5 Write property test for external and new-tab links
    - **Property 7: External and new-tab links are safe and self-describing**
    - **Validates: Requirements 5.5, 7.9**
  - [~] 7.6 Write the structure audit `audits/structure.js`
    - Landmarks `header`, `nav`, `main` and `footer`; one `h1`; no skipped heading level; a skip link as the first focusable element with an existing `#main` target; `html lang` equal to the manifest language
    - Every `img` has `alt`; content images declare `width` and `height`, use WebP or AVIF, carry `srcset` unless marked `data-single-size`, and use `loading="lazy"` unless marked `data-above-fold`; every `table` has a caption or `aria-label` and `scope` on its header cells
    - _Requirements: 4.6, 7.4, 7.5, 7.6, 7.7, 7.8, 8.4, 11.7_
  - [ ]* 7.7 Write property test for document structure
    - **Property 11: Document structure is well formed**
    - **Validates: Requirements 4.6, 7.4, 7.5, 7.6**
  - [ ]* 7.8 Write property test for image and table attributes
    - **Property 12: Every image and table carries its accessibility attributes**
    - **Validates: Requirements 7.7, 7.8, 8.4, 11.7**

- [ ] 8. Build the metadata, booking and style audits
  - [~] 8.1 Write the metadata audit `audits/meta.js`
    - Per Core_Page: a unique `title` of 60 characters or fewer, a unique description of 160 or fewer, `canonical` equal to `SITE_ORIGIN` plus the manifest URL, `og:title`, `og:description`, `og:type`, `og:url`, `og:image`, `twitter:card`, a favicon, `theme-color`, and `viewport` equal to `width=device-width, initial-scale=1` with no zoom lock
    - JSON-LD: every block parses and round-trips, and every fact value appears in `claims/facts.yaml` or a Source_Record (task 12.1 creates both; until then the check reads an empty set and fails loudly)
    - _Requirements: 6.5, 9.1, 9.2, 9.3, 9.8, 9.9, 9.11_
  - [ ]* 8.2 Write property test for head metadata
    - **Property 9: Required head metadata on every core page**
    - **Validates: Requirements 6.5, 9.1, 9.2, 9.3, 9.11**
  - [ ]* 8.3 Write property test for JSON-LD
    - **Property 26: JSON-LD parses and stays sourced**
    - **Validates: Requirements 9.8, 9.9**
  - [~] 8.4 Write the booking audit `audits/booking.js`
    - Every booking reference (visible link, `href`, JSON-LD `potentialAction`) equals `BOOKING_URL`, and every email equals `BUSINESS_EMAIL`
    - The element marked `data-cta="primary"` appears exactly once per page with `PRIMARY_CTA_LABEL` and reaches the Booking_URL directly or through `consulting.html`; no other call to action exists except the email link
    - If a page design needs the CTA in more than one place, ask the owner before relaxing "exactly once" to "one label and one destination"
    - _Requirements: 4.1, 4.7, 4.9, 13.8, 13.9_
  - [ ]* 8.5 Write property test for booking and email consistency
    - **Property 8: One Booking_URL and one Business_Email everywhere**
    - **Validates: Requirements 4.1, 4.7, 4.9, 13.8, 13.9**
  - [~] 8.6 Write the style audit `audits/styles.js`
    - WCAG contrast ratio for hex pairs with thresholds of 4.5 for body text, 3 for large text and 3 for UI components and focus indicators
    - Token lint that flags colour and length literals for palette, type, spacing or grid outside `src/tokens.css`; origin check of scripts, styles and fonts against `audits/config/approved-origins.json` (empty by default); every `@font-face` declares `font-display: swap` and the site loads at most two font files
    - Slop lint: flag `linear-gradient`, `radial-gradient` and `conic-gradient` backgrounds, `filter: blur`, `backdrop-filter`, glow `box-shadow`, `max-width` media queries, and `@keyframes` or `animation` outside the one element marked as the hero motion piece
    - The frozen `start-here.html` styles are excluded and reported as exempt
    - _Requirements: 1.3, 1.5, 1.11, 1.12, 6.1, 7.1, 7.11, 8.5_
  - [ ]* 8.7 Write property test for contrast
    - **Property 13: Documented colour pairs meet WCAG AA contrast**
    - **Validates: Requirements 7.1, 7.2**
  - [ ]* 8.8 Write property test for token-only values and origins
    - **Property 14: Only token values and no unapproved third-party resources**
    - **Validates: Requirements 1.3, 8.5**
  - [ ]* 8.9 Write property test for web fonts
    - **Property 15: Web fonts load with swap**
    - **Validates: Requirements 1.11, 1.12**

- [ ] 9. Wire the shared partials into the build
  - [~] 9.1 Add the partials step to `vite.config.js`
    - Install `vite-plugin-handlebars` pinned; create `partials/head-meta.html`, `partials/header.html`, `partials/nav.html` and `partials/footer.html`; build each page's context from the manifest (title, description, lang, canonical, Open Graph, nav state with `aria-current="page"`, footer links, the site constants)
    - Derive `rollupOptions.input` from the manifest, keep `base: './'`, skip partial processing for frozen pages, and call `validateManifest` when the config loads
    - A `closeBundle` step adds `<meta name="build-commit">` (from `GITHUB_SHA`, else `git rev-parse HEAD`) to each built HTML file except frozen pages, and fails the build if a `{{` token or an unsubstituted variable survives into `dist/` or Vite warns about a missing asset
    - The header shows the nav as a visible list of links until `main.js` adds the menu enhancement
    - Requirement 16.3 applies only to a framework switch; this build keeps its static output in `dist/`, the URLs and the workflow
    - _Requirements: 4.4, 4.5, 5.4, 6.10, 13.4, 13.5, 14.1, 15.9, 16.1, 16.2, 16.3, 16.6_
  - [~] 9.2 Write the navigation audit `audits/nav.js`
    - Header: a logo link to `index.html`, five or fewer nav links and the Primary_CTA; footer: every Core_Page except 404, the Business_Email and the Booking_URL; `aria-current="page"` on exactly the link to the current page; header and footer markup identical in structure across templated pages
    - _Requirements: 4.4, 4.5, 5.4, 16.2_
  - [ ]* 9.3 Write property test for navigation from the manifest
    - **Property 5: Navigation integrity from the manifest**
    - **Validates: Requirements 4.4, 4.5, 16.2**
  - [ ]* 9.4 Write property test for current-page marking
    - **Property 6: Current page is marked once**
    - **Validates: Requirements 5.4**
  - [~] 9.5 Write the build-output audit `audits/build-output.js`
    - The emitted `dist/*.html` set equals the declared inputs plus `public/404.html`; `dist/privacy.html` and `dist/404.html` exist; `vite.config.js` keeps `base: './'`; `public/CNAME` equals the copy on `main`
    - _Requirements: 12.5, 13.4, 13.5, 13.7, 14.1, 15.7_
  - [ ]* 9.6 Write property test for emitted pages
    - **Property 25: The build emits exactly the declared pages**
    - **Validates: Requirements 12.5, 13.4, 13.7**

- [ ] 10. Preserve the utility pages before the shared CSS and script change
  - [~] 10.1 [OWNER] Confirm the utility pages
    - Owner: say whether `oauth-callback.html` is still in use, and whether `start-here.html` stays frozen or is retired
    - Agent: tell the owner that `start-here.html` contains em dashes and a ten-link legacy header, so if it stays it is exempt from the copy and nav audits because Requirement 13.3 freezes its content; record the answers and the exemptions in `acceptance/owner-decisions.md`
    - _Requirements: 13.2, 13.3_
  - [~] 10.2 Make `start-here.html` self-contained, or retire it
    - Keep: snapshot what it uses from the legacy `src/style.css` and `src/main.js` into `src/legacy/` and point its two script tags there; its `<body>` stays byte-identical to `main`; compare screenshots at 390 and 1280 CSS pixels with a build of `main` made in a temporary `git worktree` under `/tmp`
    - Retire: take it out of the build in the manifest and keep the file in git; no deletion
    - _Requirements: 13.3, 15.3_
  - [~] 10.3 Keep `book/index.html` redirecting
    - Keep `<meta http-equiv="refresh">`, `location.replace`, the visible fallback link and `noindex`; take the Booking_URL from the page context; change the root-absolute `/consulting` link to `../consulting`
    - _Requirements: 5.3, 9.7, 13.1, 13.8_
  - [~] 10.4 Keep `oauth-callback.html` unchanged
    - If the owner confirmed it is in use, change only `href="/privacy.html"` to `href="privacy.html"` (same destination) and touch nothing else; it stays outside the partials, `noindex`, and out of the nav and the sitemap
    - _Requirements: 5.3, 9.7, 13.2_
  - [ ]* 10.5 Write unit tests for the utility pages
    - Frozen-page body parity with `main`; the book page keeps the refresh, `location.replace`, a fallback link, `noindex` and the constant URL; `../consulting` resolves to `dist/consulting.html`
    - _Requirements: 13.1, 13.2, 13.3_

- [ ] 11. Build the taste-independent styles and the site script
  - [~] 11.1 Write `src/tokens.css`, `src/base.css` and `src/components.css`
    - Tokens with every name from the design and neutral placeholder values (an accessible greyscale and system font stacks); `@layer reset, base, components, utilities, responsive`; the fluid type scale, the 4 px spacing scale, `--measure: 66ch`, the 12-column grid, and `min-width` breakpoints at 480, 768, 1024 and 1280
    - Components: header, nav, mobile menu, footer, skip link, button, section layout variants, service block, portfolio entry, steps, fit check, fact table and code blocks that scroll inside their own container, changelog list, prose
    - Tap targets of at least 44 by 44 CSS pixels below 768; visible focus on links, buttons, form controls and `summary`; `scroll-padding-top` so the sticky header never hides focus; state shown by more than colour; reduced motion disables smooth scrolling, transitions and animations; content stays usable at 200 percent text size
    - `src/style.css` becomes the entry that imports the three files, so nothing is deleted
    - _Requirements: 1.3, 2.9, 6.1, 6.3, 6.4, 6.6, 7.3, 7.10, 7.11, 7.12_
  - [~] 11.2 Rewrite `src/main.js`
    - Import the new stylesheet; a mobile menu toggle that sets `aria-expanded`, closes on Escape and returns focus to the toggle, and closes when a menu link is activated; anchor behaviour that respects reduced motion
    - Drop the leak-map, lightbox and hero-video code; task 23.3 adds a video loader only if the owner keeps a video
    - _Requirements: 6.7, 6.8, 6.9, 6.10, 7.10, 16.5_
  - [ ]* 11.3 Write unit tests for the menu script
    - In `happy-dom`: toggle state matches `aria-expanded`, Escape closes the menu and returns focus, link activation closes it, links stay visible without the script
    - _Requirements: 6.7, 6.8, 6.9, 6.10_

- [ ] 12. Build the claims system
  - [~] 12.1 Write the claim register, the source records and the claim check
    - `claims/registry.yaml` (id, page, text hash, Source_Record path, confirmed date), `claims/sources/` (claim ids, source document or system, date, confirmed by, note) and `claims/facts.yaml` (the Requirement 11.2 facts with their Source_Records)
    - `audits/claims.js`: reconcile the `data-claim` ids and text hashes in `dist/` with the register; fail on a missing entry, a missing Source_Record file or an empty confirmed date; fail if a Source_Record path is under `dist/` or `public/` or its content appears in the build; warn on digits, currency, percentages and dates outside a `data-claim` element so the claim audit can review them
    - Commit mode, `npm run claims:check -- --range <base>..<head>`: for each commit, compare the claim ids and text hashes in the source pages and partials with its parent, and fail, naming the claim, when they changed and `claims/registry.yaml` did not
    - _Requirements: 3.1, 3.2, 3.4, 3.5, 3.6, 3.7, 3.8, 14.8_
  - [ ]* 12.2 Write property test for claim registration and change tracking
    - **Property 19: Claims are registered, sourced, and change-tracked**
    - **Validates: Requirements 3.1, 3.4, 3.6, 3.7**
  - [ ]* 12.3 Write property test for source-record isolation
    - **Property 20: Source records never reach the build output**
    - **Validates: Requirements 3.8**
  - [~] 12.4 Write the verification-page audit `audits/verification.js`
    - Changelog `time` dates newest first; every date, number and credential on the Verification_Pages is in `claims/facts.yaml` or a Source_Record; each Requirement 11.2 fact appears exactly on `facts.html`; the rebuild-entry check runs in release mode (`--release-date <date>`)
    - _Requirements: 11.2, 11.3, 11.4_
  - [ ]* 12.5 Write property test for changelog order and sourced facts
    - **Property 24: Changelog is ordered and verification facts are sourced**
    - **Validates: Requirements 11.1, 11.2, 11.3, 11.4, 11.8**

- [ ] 13. Build the portfolio data model and audit
  - [~] 13.1 Write `content/portfolio.yaml`, its rendering and `audits/portfolio.js`
    - PortfolioEntry and ResultFigure fields from the design; `portfolio.html` renders the entries in `order` through the handlebars context, computes the one ad-account count as the sum, and renders a table or `details` control only when rows exist; a ResultFigure always shows its source system, extraction date and time window, and losses are styled like gains
    - Audit: no Third_Party_Identifier without a Permission_Record; no ResultFigure without a Permission_Record and a Source_Record; entries without a Permission_Record render anonymized; no Meta ad account ID (`act_` or long digit runs), token pattern, API response body or internal tooling name; no blended headline total; the published count equals the sum
    - Build the third-party denylist from `main`'s `portfolio.html` (brands, account IDs, personal names) plus tooling names the owner supplies, stored as SHA-256 hashes of normalized terms in `audits/config/third-party-denylist.sha256` so the tree does not republish them
    - _Requirements: 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 10.11, 10.13_
  - [ ]* 13.2 Write property test for unrecorded third-party data
    - **Property 21: Portfolio contains no unrecorded third-party data**
    - **Validates: Requirements 10.3, 10.4, 10.5, 10.6, 10.8**
  - [ ]* 13.3 Write property test for the ad-account count
    - **Property 22: The ad-account count reconciles**
    - **Validates: Requirements 10.9**
  - [ ]* 13.4 Write property test for empty portfolio controls
    - **Property 23: Empty portfolio controls are omitted**
    - **Validates: Requirements 10.10**

- [ ] 14. Wire the checks into CI
  - [~] 14.1 Add the audits to the deploy workflow and add a pull-request workflow
    - `deploy-pages.yml`: add `npm run generate -- --check`, `npm test` and `npm run audit` to the build job between `npm run build` and the artifact upload; leave the trigger, permissions, Node 22, `npm ci`, configure, upload and deploy steps as they are
    - `.github/workflows/checks.yml` on `pull_request` to `main` and `push` to `site-revamp`, with `fetch-depth: 0`: jobs `test`, `build-and-audit` and `claim-register-check` (runs `claims:check` over the pushed or pull-request commit range)
    - Write into `CLAUDE.md` the exact ruleset steps for task 28.2, and that `build-and-audit` stays red until tasks 15 to 17 finish while `claim-register-check` must stay green on every push
    - Ask the owner before the first `git push -u origin site-revamp`
    - _Requirements: 3.6, 5.8, 13.6, 14.1, 15.2, 16.4_
  - [ ]* 14.2 Write unit tests for the commit-range claim check
    - Temporary git repository fixture: a commit that changes a claim without the register fails, and the same change with a register update passes
    - _Requirements: 3.5, 3.6_

- [ ] 15. Write the home and consulting pages
  - [~] 15.1 Write `index.html` (BM) on the partials
    - Sections in order: positioning, the three services (`id="servis"`), selected work (`id="kerja"`), how a call proceeds (`id="proses"`), fit check, booking; keep those three ids because `start-here.html` and existing links target them
    - The first viewport at 390 and 1280 CSS pixels states who KDH is for, what KDH does and the Primary_CTA (marked `data-first-view`); service blocks carry the five parts; at least two section layouts; no hero video yet
    - New copy in the Content_Guide voice, with `lang="en"` on any English block longer than one sentence; every Claim wrapped in `data-claim` with its register entry and Source_Record in the same commit; title and description updated in the manifest
    - _Requirements: 1.7, 1.8, 2.1, 2.2, 2.3, 2.6, 2.7, 2.8, 2.10, 3.1, 3.2, 3.3, 3.5, 4.2, 4.3, 4.6, 5.2, 7.5_
  - [~] 15.2 Write `consulting.html` (BM) on the partials
    - State the session length (30 minutes), the weekday and hour window in `Asia/Kuala_Lumpur`, Google Meet, what the visitor prepares, what saya deliver at the end and what the session does not cover; its Primary_CTA opens the Booking_URL; JSON-LD `potentialAction` comes from the constant; the URL stays `/consulting`
    - _Requirements: 2.1, 2.3, 3.1, 3.5, 4.7, 4.8, 13.8, 13.9_

- [ ] 16. Write the portfolio, verification and privacy pages
  - [~] 16.1 Write `portfolio.html` (BM) from `content/portfolio.yaml`
    - Anonymized_Entries only, describing real KDH systems and work: business category, context, work performed, decision logic and an inline SVG diagram of the real system (an owner-redacted screenshot only if the owner supplies one); state the list order; show an ad-account count only if the owner confirms a sourced total; the old third-party data stays only in git history
    - _Requirements: 1.9, 2.1, 2.3, 10.1, 10.2, 10.6, 10.11, 10.13_
  - [~] 16.2 Rebuild `about.html` (English) on the partials
    - Who runs KDH, that KDH is a solo operation, what KDH does and does not claim, and the contact route through the Business_Email; keep the JSON-LD types it has on `main`
    - _Requirements: 2.6, 9.8, 11.1, 11.6, 11.8_
  - [~] 16.3 Rebuild `facts.html` (English) on the partials
    - A captioned table with `scope` header cells and the Requirement 11.2 facts exactly as written there; keep its JSON-LD types from `main`
    - _Requirements: 9.8, 11.1, 11.2, 11.3, 11.7, 11.8_
  - [~] 16.4 Rebuild `changelog.html` (English) on the partials
    - Dated entries newest first with `time` elements; remove any Result_Figure that fails Requirement 10; keep its JSON-LD types from `main`; task 28.1 adds the rebuild entry
    - _Requirements: 9.8, 11.1, 11.3, 11.4, 11.5, 11.8_
  - [~] 16.5 Rebuild `privacy.html` (English) at the same URL
    - Write `acceptance/privacy-baseline.md` listing every statement of `main`'s `privacy.html`, and `scripts/privacy-diff.mjs`, which lists baseline statements missing from or changed on the new page
    - Shared header and footer; sections for the data the Meta_Apps collect, why, who it is shared with, how long it is kept, how to request deletion and how to contact KDH; no redirect and no login; no statement removed without task 16.6
    - _Requirements: 2.6, 12.1, 12.2, 12.3, 12.4_
  - [~] 16.6 [OWNER] Review every privacy statement the diff reports as removed or changed
    - Agent: show the `privacy-diff` output; restore any statement the owner does not approve removing
    - _Requirements: 12.3_
  - [ ]* 16.7 Write unit tests for the privacy diff
    - A removed statement is reported, and a reworded statement is flagged for review
    - _Requirements: 12.3_

- [ ] 17. Generate the 404 page and confirm every claim
  - [~] 17.1 Render `public/404.html` from the shared partials
    - Extend `scripts/generate.mjs`: BM copy, a link to `index.html` and the Primary_CTA, absolute `https://kuisytihar.com/` URLs for every link and asset, CSS inlined from the three style files, no script (the nav falls back to the visible list), `noindex`, canonical and Open Graph tags; `generate --check` covers the file
    - _Requirements: 4.10, 9.7, 13.7, 16.2_
  - [ ]* 17.2 Write unit tests for the 404 output
    - Only absolute `https://kuisytihar.com` internal URLs, no `script` element, `noindex` present, and the home link and Primary_CTA present
    - _Requirements: 4.10, 13.7_
  - [~] 17.3 [OWNER] Confirm every claim and any reused sentence
    - Agent: list each register entry with its page text and Source_Record, plus the unmarked-claim warnings and any legacy sentence the copy audit flagged
    - Owner: confirm or reject each claim, and approve in writing any reused sentence from the old pages
    - Agent: write the confirmed dates into the register, and remove every rejected or unconfirmed claim from the pages in the same commit
    - _Requirements: 2.1, 3.1, 3.2, 3.4, 3.5, 3.7, 10.1_

- [ ] 18. Build the measurement and release harnesses
  - [~] 18.1 Write the browser evidence harness in `scripts/evidence/`
    - Install `playwright` and `@axe-core/playwright` pinned; serve `dist/` locally the way GitHub Pages does (extensionless path to `.html`, directory to `index.html`, missing path to `404.html` with status 404)
    - Per Core_Page: horizontal overflow at 360, 390, 768, 1024 and 1280 CSS pixels; console errors at 390 and 1280; screenshots at 390, 768 and 1280; tap targets below 768; 200 percent text; nav visible with JavaScript off; reduced motion and data saver; focus visible and not hidden by the sticky header; the home first-viewport content at 390 and 1280; an axe pass
    - Click-through of every nav link, the menu toggle, Escape and each CTA at 390 and 1280, with external destinations recorded from the request and not loaded; a keyboard-only pass on the home, consulting and portfolio pages recording focus order
    - Write results to `acceptance/evidence/<date>/` (git-ignored) plus a JSON summary
    - _Requirements: 4.2, 6.2, 6.4, 6.6, 6.10, 7.3, 7.10, 8.7, 14.2, 14.3, 14.4, 14.5, 14.6, 15.7_
  - [~] 18.2 Add Lighthouse CI
    - Install `@lhci/cli` pinned; `lighthouserc.cjs` with `staticDistDir: ./dist`, mobile emulation, default throttling and every Core_Page; assert Performance at least 0.9, Accessibility, Best Practices and SEO at least 0.95, and on `index.html` LCP at most 2500 ms, CLS at most 0.1 and TBT at most 200 ms
    - `404.html` must carry `noindex`, which fails Lighthouse's crawlability audit, so its SEO score cannot reach 95; record it with that reason for the owner to accept or decide
    - _Requirements: 7.13, 8.1, 8.2, 9.10, 14.7_
  - [~] 18.3 Write the budget and Open Graph preview script
    - Gzipped CSS plus JavaScript for the home entry (150 KB or less), first-viewport image bytes at 390 and 1280 (400 KB or less), the Open Graph image (1200 by 630, 300 KB or less) and any video poster (150 KB or less); render a share-card preview of the home page from its built tags
    - _Requirements: 8.3, 8.6, 9.4, 14.11_
  - [~] 18.4 Write the checklist record generator
    - `npm run checklist` builds `acceptance/checklist-record.md` (committed) with one row per Requirement 14 item, the commit and date, the numbers from the JSON summaries, and empty rows for the owner items
    - _Requirements: 14.3, 14.4, 14.7, 14.8, 14.9, 14.12_
  - [~] 18.5 Write the post-release verifier `scripts/verify-release.mjs`
    - `npm run verify:release -- --sha <commit>` fetches each Core_Page from `https://kuisytihar.com` (no redirect allowed for `privacy.html`), asserts HTTP 200 and a `build-commit` value equal to the commit, and retries with backoff for at least 15 minutes to outlast the CDN `max-age=600`
    - It also checks the `/book/` redirect markup, `oauth-callback.html` (if kept), a missing path two levels deep returning the 404 page, `robots.txt` and `sitemap.xml`, and writes the per-URL result for the checklist
    - _Requirements: 12.1, 12.5, 13.1, 13.7, 15.9, 15.10_
  - [ ]* 18.6 Write unit tests for the budget maths and the verifier
    - With a mocked `fetch`: a stale marker followed by a fresh one passes after a retry; a 404, or a redirect on `privacy.html`, fails; budget sums over a fixture `dist/`
    - _Requirements: 8.3, 15.9, 15.10_

- [~] 19. Checkpoint: Phase 0 complete
  - Ensure all tests pass, ask the user if questions arise.
  - `npm test`, `npm run build`, `npm run audit` and `npm run claims:check` pass, and the browser harness shows zero overflow and zero console errors with the placeholder tokens
  - _Requirements: 14.1, 14.13_

### Direction-Selection Checkpoint: stops for the owner and blocks every rollout task

- [ ] 20. Direction-Selection Checkpoint
  - [~] 20.1 [OWNER] Supply at least three visual references
    - Agent: send the owner the Phase 0 screenshots and ask for at least three references (sites, posters, print work or brands), each with a one-line note on what to take from it, plus likes, dislikes and any palette or font preference; the archived `variants/` experiments and earlier taste notes are inputs, not pre-approved choices
    - Agent: record the references and notes in `DESIGN.md`, and stop until they arrive
    - _Requirements: 1.2_
  - [~] 20.2 Build two or three style tiles on the branch
    - `styletiles/tile-a.html` and onward, outside `rollupOptions.input` and viewed with `npm run dev`; each applies a candidate palette, type pairing and motif through its own token file to the same components (header, a service block, a portfolio entry, a button, a fact table) at 390 and 1280 CSS pixels
    - Each tile differs from the Declaration Sheet in palette, type pairing, layout system and motif, contains no AI_Slop_Pattern, uses system stacks or at most two self-hosted font files with `font-display: swap` and a licence that allows self-hosting, and ships a contrast table produced with the style audit's contrast function
    - Capture each tile at 390 and 1280 with the harness
    - _Requirements: 1.1, 1.4, 1.5, 1.6, 1.11, 1.12, 7.1, 7.2, 8.5_
  - [~] 20.3 [OWNER] Pick one style tile
    - Owner: pick one tile, or reject all with notes, which sends the work back to 20.2
    - Agent: record the pick, the date and the owner's words in `DESIGN.md` and `acceptance/owner-decisions.md`, plus any asset decision deferred to this point
    - No task from 21 onward may start until this sub-task is checked
    - _Requirements: 1.1, 1.2_

### Phase 1: roll out the chosen identity

- [ ] 21. Apply the chosen identity to the shared foundation
  - [~] 21.1 Write the chosen tokens, fonts and motif
    - Copy the picked tile's values into `src/tokens.css`; self-host any font files under `public/fonts/` so the 404 can reference them by absolute URL; apply the motif in `src/components.css`
    - _Requirements: 1.1, 1.3, 1.11, 1.12, 8.5_
  - [~] 21.2 Write the contrast pairs and table
    - `src/tokens.pairs.json` lists every foreground and background pair in use; a script writes the contrast table into `DESIGN.md` and fails on any pair below its threshold
    - _Requirements: 7.1, 7.2, 7.12_
  - [~] 21.3 Complete `DESIGN.md` as the Design_Brief
    - The references and notes, the palette as named hex values, the type stacks with fallbacks, the spacing scale, the grid, the motif, the motion rules, the contrast table, every AI_Slop_Pattern with its visible-in-review test, and the retired Declaration Sheet list
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 7.2, 15.11_
  - [ ]* 21.4 Write unit test for the real token pairs
    - Every pair in `src/tokens.pairs.json` passes the Property 13 thresholds
    - _Requirements: 7.1, 7.2_

- [ ] 22. Roll the identity across the pages
  - [~] 22.1 Apply the identity to `index.html` and `consulting.html`
    - The hero is a static authored image of real KDH work, or type only, unless task 23.3 adds a video; recheck the first viewport at 390 and 1280, the section-layout variety and the slop lint
    - _Requirements: 1.4, 1.5, 1.6, 1.8, 1.9, 4.2_
  - [~] 22.2 Apply the identity to `portfolio.html`
    - Restyle the SVG diagrams with tokens; any raster image is WebP or AVIF with `width`, `height`, `srcset` and lazy loading below the first viewport
    - _Requirements: 1.4, 1.9, 8.4, 10.2_
  - [~] 22.3 Apply the identity to the Verification_Pages, `privacy.html` and the 404
    - Run `npm run generate` so `public/404.html` picks up the new tokens and fonts
    - _Requirements: 11.8, 12.4, 13.7_

- [ ] 23. Finish the identity assets and the remaining asset decisions
  - [~] 23.1 Add the favicon and `theme-color`
    - Take both from the chosen palette through the manifest and `partials/head-meta.html`; the favicon must also work on the 404 at any depth (inline SVG data URI or absolute URL)
    - _Requirements: 9.11_
  - [~] 23.2 Produce the Open Graph image, if the owner chose replace
    - `scripts/render-og.mjs` renders a 1200 by 630 JPEG of 300 KB or less from an HTML card in the new identity, with no claim that lacks a register entry; archive the old file first, then update `ogImage` in the manifest
    - _Requirements: 9.3, 9.4, 15.4_
  - [~] 23.3 Add the hero video, only if the owner kept or replaced it
    - If the decision was archive, skip this sub-task and leave `main.js` without a loader
    - Otherwise: footage of real KDH material, a poster of 150 KB or less, and a loader in `main.js` that starts after first paint, plays muted with no autoplay audio, and shows only the poster under reduced motion or data saver
    - _Requirements: 1.9, 7.10, 7.11, 8.6, 8.7, 16.5_
  - [ ]* 23.4 Write unit tests for the hero loader
    - Reduced motion and save-data make no video request; otherwise the request starts after first paint
    - _Requirements: 8.6, 8.7_
  - [~] 23.5 Carry out the remaining asset decisions
    - Commit each kept file on its own; archive replaced or retired files to `.backups/site-revamp-archive/` before their replacement lands; removing any file from `public/` or the tree needs the owner's approval of that path; confirm `git status` shows no asset without a decision
    - _Requirements: 15.3, 15.4, 15.6_

- [ ] 24. Conditional: bring the YouTube Hype guide onto the templates
  - [~] 24.1 [OWNER] Decide whether to merge `feature/youtube-hype-bm` into `main`
    - If the owner does not merge it, mark 24.1 and 24.2 as skipped: `blog/` stays out of the rebuild, the manifest, the sitemap and the build inputs
    - _Requirements: 15.6_
  - [~] 24.2 If it was merged, merge `main` into `site-revamp` and move the page onto the templates
    - Run `git merge main` (no rebase, no reset); resolve conflicts in `vite.config.js`, `public/sitemap.xml`, `index.html` and `README.md` by keeping the rebuild's versions and adding the page through a manifest record (content group, BM, canonical, Open Graph, sitemap entry, one footer link)
    - Put `blog/youtube-hype/index.html` on the partials and fix every audit failure in it; any sentence change needs the owner's approval
    - _Requirements: 2.4, 2.5, 5.1, 5.3, 9.5, 13.4, 15.6, 16.2_

- [ ] 25. Finalize the guide files
  - [~] 25.1 Finalize `CLAUDE.md` as the Project_Guide
    - Working rules, owner-only actions, the Acceptance_Checklist with the exact command for each evidence item, the approved third-party origins (none by default), the frozen-page exemptions, the first-party partials-plugin fallback, and the ruleset steps
    - _Requirements: 8.5, 14.12, 15.11, 16.2_
  - [~] 25.2 Rewrite `README.md`
    - Every page in the build with its language and purpose, including the Utility_Pages; the run, build, test, audit, generate and evidence commands; deployment; where the Booking_URL constant lives
    - _Requirements: 13.9, 15.11, 15.12_
  - [~] 25.3 Finalize `CONTENT-GUIDE.md` and check `RESEARCH.md`
    - The final voice, allowed claims, the claim and Permission_Record process, and the public-repository rule for Source_Records; confirm the superseded notice on `RESEARCH.md`
    - _Requirements: 2.2, 10.12, 15.11, 15.13_

### Verification

- [ ] 26. Run the full Acceptance_Checklist
  - [~] 26.1 Run every automated check and record the evidence
    - `npm ci`, `npm run generate -- --check`, `npm test`, `npm run build` (exit 0, no missing-asset warning), `npm run audit` (copy-audit counts all zero), `npm run claims:check`, the evidence harness, Lighthouse CI, the budget script, then `npm run checklist`
    - Fix every failure and rerun the full checklist, not only the failed item
    - _Requirements: 6.2, 7.13, 8.1, 8.2, 8.3, 9.10, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.8, 14.9, 14.11, 14.13_
  - [~] 26.2 [OWNER] Run the slop audit
    - Owner: review the home page at 1280 and 390 CSS pixels and every Core_Page screenshot against each AI_Slop_Pattern, and record absent or present for each pattern in the checklist record
    - _Requirements: 1.4, 1.5, 1.6, 1.7, 1.10, 14.10_
  - [~] 26.3 Check Meta_Apps page continuity
    - Agent: compare the built URL list with `main` and record in the checklist that `privacy.html` and `oauth-callback.html` keep their URLs
    - [OWNER] If any Meta_Apps-related page was removed or renamed, record the Meta dashboard update in the checklist; without that entry the whole branch stays unreleased
    - _Requirements: 12.6, 12.7_

- [~] 27. Checkpoint: release gate
  - Ensure all tests pass, ask the user if questions arise.
  - Every checklist row passes or carries an exception the owner accepted in writing
  - _Requirements: 14.13, 15.1_

### Release

- [ ] 28. Release through a pull request
  - [~] 28.1 Prepare the release commit
    - `git log site-revamp..main` must be empty; if it is not, stop and go to task 24.2 or ask the owner
    - Add the factual rebuild entry to `changelog.html` dated on the planned release date, with its register entry; set `lastmod` for the changed pages; run `npm run generate`; rerun 26.1
    - _Requirements: 9.5, 11.4, 14.13_
  - [~] 28.2 [OWNER] Enable branch protection or a ruleset on `main`
    - Owner: require a pull request and the `claim-register-check` status check, following the steps in `CLAUDE.md`
    - _Requirements: 3.6_
  - [~] 28.3 Push and open the release pull request
    - With the owner's go-ahead, push `site-revamp`, open a pull request into `main` that links the checklist record, and wait for every check to pass
    - _Requirements: 3.6, 15.1_
  - [~] 28.4 [OWNER] Approve and merge the pull request
    - Owner: merge on the date in the changelog entry; if the day changes, the agent updates the date and reruns the checks first; the deploy workflow then publishes the site
    - _Requirements: 15.1, 15.8_

### Post-release

- [ ] 29. Verify production after publication
  - [~] 29.1 Run the post-release checks against `https://kuisytihar.com`
    - Wait until the `deploy-pages.yml` run for the merge commit has finished with success (`gh run list --workflow deploy-pages.yml`), then run `npm run verify:release -- --sha <merge commit>`
    - Every Core_Page, including `privacy.html`, returns HTTP 200 with the matching build marker; `/book/`, `oauth-callback.html`, the 404 at depth, `robots.txt` and `sitemap.xml` behave as before
    - If a page still fails after the retry window, report it to the owner; do not revert or force push
    - _Requirements: 12.1, 12.5, 13.1, 13.7, 15.9, 15.10_
  - [~] 29.2 Record the post-release results
    - Write the per-URL status and marker into `acceptance/checklist-record.md` on a branch from `main` and open a docs-only pull request; [OWNER] merges it, which redeploys the same pages with a new build marker
    - _Requirements: 15.10_

## Notes

- Tasks marked with `*` are optional test sub-tasks and can be skipped for a faster MVP. Checkpoints run every test that exists.
- Property tests use Vitest with fast-check (`@fast-check/vitest`) and at least 100 runs. Each lives in its own file in a `__tests__/` folder next to the module it tests (`pNN-<slug>.property.test.js`), so parallel tasks never write the same file, and carries the tag comment `// Feature: site-revamp, Property N: <title>`.
- Each property test sits directly after the code it tests. Properties 1 to 26 each map to exactly one sub-task.
- The owner can send the visual references for 20.1 at any time; the checkpoint needs them only by then.
- Owner-only actions: 2.1 (brand-lock supersede), 3.2 (asset decisions), 10.1 (utility pages), 16.6 (privacy removals), 17.3 (claims and reused sentences), 20.1 and 20.3 (references and pick), 24.1 (YouTube Hype merge), 26.2 (slop audit), 26.3 (Meta dashboard update, only if a Meta_Apps page moved), 28.2 (ruleset on `main`), 28.4 and 29.2 (merges), and approval of any file deletion at any point.
- Open points to raise with the owner rather than resolve silently: Property 8 says the Primary_CTA appears exactly once per page (8.4); the 404 page's required `noindex` stops it reaching the Lighthouse SEO score of 95 (18.2); `start-here.html` keeps em dashes because Requirement 13.3 freezes its content (10.1).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["3.3"] },
    { "id": 6, "tasks": ["4"] },
    { "id": 7, "tasks": ["5.1"] },
    { "id": 8, "tasks": ["5.2", "5.4"] },
    { "id": 9, "tasks": ["5.3", "6.1"] },
    { "id": 10, "tasks": ["6.2"] },
    { "id": 11, "tasks": ["6.3", "6.4"] },
    { "id": 12, "tasks": ["6.5", "6.6", "6.7", "7.1"] },
    { "id": 13, "tasks": ["7.2", "7.3", "7.4", "7.5", "7.6"] },
    { "id": 14, "tasks": ["7.7", "7.8", "8.1"] },
    { "id": 15, "tasks": ["8.2", "8.3", "8.4"] },
    { "id": 16, "tasks": ["8.5", "8.6"] },
    { "id": 17, "tasks": ["8.7", "8.8", "8.9", "9.1"] },
    { "id": 18, "tasks": ["9.2", "9.5"] },
    { "id": 19, "tasks": ["9.3", "9.4", "9.6", "10.1"] },
    { "id": 20, "tasks": ["10.2", "10.3", "10.4"] },
    { "id": 21, "tasks": ["10.5", "11.1"] },
    { "id": 22, "tasks": ["11.2"] },
    { "id": 23, "tasks": ["11.3", "12.1"] },
    { "id": 24, "tasks": ["12.2", "12.3", "12.4"] },
    { "id": 25, "tasks": ["12.5", "13.1"] },
    { "id": 26, "tasks": ["13.2", "13.3", "13.4", "14.1"] },
    { "id": 27, "tasks": ["14.2", "15.1"] },
    { "id": 28, "tasks": ["15.2"] },
    { "id": 29, "tasks": ["16.1"] },
    { "id": 30, "tasks": ["16.2"] },
    { "id": 31, "tasks": ["16.3"] },
    { "id": 32, "tasks": ["16.4"] },
    { "id": 33, "tasks": ["16.5"] },
    { "id": 34, "tasks": ["16.6", "16.7"] },
    { "id": 35, "tasks": ["17.1"] },
    { "id": 36, "tasks": ["17.2", "17.3"] },
    { "id": 37, "tasks": ["18.1"] },
    { "id": 38, "tasks": ["18.2"] },
    { "id": 39, "tasks": ["18.3"] },
    { "id": 40, "tasks": ["18.4"] },
    { "id": 41, "tasks": ["18.5"] },
    { "id": 42, "tasks": ["18.6"] },
    { "id": 43, "tasks": ["19"] },
    { "id": 44, "tasks": ["20.1"] },
    { "id": 45, "tasks": ["20.2"] },
    { "id": 46, "tasks": ["20.3"] },
    { "id": 47, "tasks": ["21.1"] },
    { "id": 48, "tasks": ["21.2"] },
    { "id": 49, "tasks": ["21.3", "21.4"] },
    { "id": 50, "tasks": ["22.1"] },
    { "id": 51, "tasks": ["22.2"] },
    { "id": 52, "tasks": ["22.3"] },
    { "id": 53, "tasks": ["23.1"] },
    { "id": 54, "tasks": ["23.2"] },
    { "id": 55, "tasks": ["23.3"] },
    { "id": 56, "tasks": ["23.4", "23.5"] },
    { "id": 57, "tasks": ["24.1"] },
    { "id": 58, "tasks": ["24.2"] },
    { "id": 59, "tasks": ["25.1"] },
    { "id": 60, "tasks": ["25.2"] },
    { "id": 61, "tasks": ["25.3"] },
    { "id": 62, "tasks": ["26.1"] },
    { "id": 63, "tasks": ["26.2"] },
    { "id": 64, "tasks": ["26.3"] },
    { "id": 65, "tasks": ["27"] },
    { "id": 66, "tasks": ["28.1"] },
    { "id": 67, "tasks": ["28.2"] },
    { "id": 68, "tasks": ["28.3"] },
    { "id": 69, "tasks": ["28.4"] },
    { "id": 70, "tasks": ["29.1"] },
    { "id": 71, "tasks": ["29.2"] }
  ]
}
```
