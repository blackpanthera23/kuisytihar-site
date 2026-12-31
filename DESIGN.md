# Kuisytihar Design Brief

> **Superseded 2026-12-01:** Akmal picked style tile D "Satah" ("ok use d"), built from the principles of https://decocode.cz/ (`styletiles/tile-d.html`). Values now live in `src/tokens.css`, motif and motion in `src/identity.css`. Brick accent kept; inline "01 / ..." section labels and reduced-motion-safe motion allowed (`audits/styles.js` allows motion only inside `prefers-reduced-motion: no-preference`). The tile B notes below are kept as history.

Status: complete (task 21.3). The visual identity is direction B "Majalah kerja", picked by Akmal on 2026-11-30 at task 20.3. The site styles carry it since task 21.1. Do not take a palette, type pairing or motif from tiles A or C, from `variants/` or from older notes.

This file is the Design_Brief. Every value below is read from `src/tokens.css`. If this file and `src/tokens.css` disagree, `src/tokens.css` is the value in use and this file must be fixed. The rules come from `.kiro/specs/site-revamp/design.md` and `requirements.md`. If this file and the spec disagree, the spec wins.

## Satah Ukur: every page except the blog (2026-12-25)

Akmal asked for it on 2026-12-25 with his style file `GAYA-SATAH-UKUR.md` and the canvas page "Sistem: Ukur, Kira, Putus": "bro rework all look and feel kat kuisytihar.com kecuali blog". Where this section and an older one disagree, this section wins for the pages with `<html class="ukur">`. The blog keeps the look it had.

- **Planes:** paper #f7f7f5, white #fcfcfc, ink #0e1015 and lime #d9f84a, each flat and full width. A hairline grid every 108 px on paper, ink and lime planes; none on white. The accent is brick #a3401a (#e8845c on ink), for labels and one mark at a time.
- **Type:** IBM Plex Sans 700 for headings at -0.035em, 400 for text. IBM Plex Mono 400 for labels. The style file asks for Mono 500; the two-font-file limit keeps it at 400.
- **Headings:** two lines, the second in a colour block: `<span class="blok"><span>...</span></span>`. Lime with ink text on paper, white and ink; ink with lime text on lime; paper with ink text in the booking section, where lime is kept for the button.
- **Corners and depth:** square corners, 2 px ink frames, no shadows, gradients or blur.
- **One halftone object per section,** self-rendered, with one lime or brick part. See "Images".
- **Labels:** "01 / Servis" in mono above a heading comes from `data-label` and a CSS counter.
- **Header:** wordmark with "Diukur, bukan diagak." under it, a 2 px rule below. **Footer:** an ink band with a two-line question on the left and the next step on the right, then the "Lagi" block, then the page links.
- **"Lagi" (2026-12-25):** the last header link, on the blog too, jumps to `#kaki_lagi` in the footer (`partials/lagi.html`): a heading and one row of links to Poster and Video (only while those pages exist), the game Klinik Kampung, Minal and Studio. Outside links open in the same tab. The Studio link says in its name that it is for Akmal's own use, because only he can log in. With "Lagi" the header nav is full: five links, on one row from 768 px.
- **Tape:** `partials/pita.html`, an ink strip with lime ticks, at most once per page.

Files:

| Pages | Style entry | Script | Shared partials |
|---|---|---|---|
| All templated pages except the blog, and `404.html` | `src/ukur.css` (tokens, base, `ukur-system.css`, `ukur-pages.css`) | `src/ukur.js` | `ukur-header.html`, `ukur-footer.html`, `lagi.html`, `pita.html` |
| Blog | `src/style.css`, `src/blog.css` | `src/main.js` | `header.html`, `nav.html`, `footer.html`, `lagi.html` |

`src/site.js` holds the menu, anchor and calculator loading for both. `src/tokens.css` serves both: the names the blog uses keep their values, and the `.ukur` block points them at the new planes. Change a shared token value only after checking the blog.

Booking flow:

1. Every "Tempah sesi 30 minit" leads to `consulting.html`. On that page it leads to `#tempah`, so numbers already typed stay.
2. `consulting.html` opens with "Kira kebocoran" (`partials/kira.html`, a pipe that leaks), then the result, then `#tempah`.
3. `#tempah` holds the only Google Calendar button, `data-cta="booking"`. `audits/booking.js` fails if it is missing, doubled or on another page. The links at the top of the page let a visitor skip the calculator.

Motion: on the home page's puzzle (four pairs: tables, chairs, bananas, kuih) the outline of one piece moves onto the other for 900 ms after a visitor answers, because the move is the answer. It is off under reduced motion. The next pair waits for a click. The calculator's pipe is redrawn when a number changes, without movement. Nothing moves on scroll.

## Brand 2.0: /branding only (2026-12-31)

Akmal asked for his brand guideline on the site: "bro masukkan ni kat kuisytihar.com/branding". `branding.html` shows the guideline by wearing it, so this one page does not follow the sections below. The other pages keep Satah Ukur, and the two looks never share a page.

- **Files:** tokens in `branding/tokens.css`, layout in `branding/branding.css`, the eight pictures, the icons and the logo in `branding/gambar.js`, the page's data in `build/branding.js`. The style audit reads `src/` and the blog, so `tests/branding.test.js` holds this page to the same bans (no gradient, blur, shadow or colour outside the tokens) and checks the contrast of every pair and the counts in the pictures.
- **Grounds:** paper #f7f7f5 to read, lime #d9f84a to arrive, ink #0e1015 to act. Each runs edge to edge. Lime is a fill, never the colour of words on a light ground. Brick #a3401a is for a loss.
- **Type:** Newsreader 500 for titles and numbers, Hanken Grotesk 400 and 600 for the rest. Two self-hosted files, used by this page alone.
- **Layout:** one left edge for every word. No box, rule, pill, stripe, shadow or rounded corner; a corner is square or a full circle. Pictures may cross the margin.
- **Motion:** people are counted in (1,200 ms), the way is drawn (900 ms), the number is marked (360 ms), then nothing moves. A picture is hidden only while the script is watching it, so the page is whole without JavaScript and with Reduce Motion on.
- **Downloads:** `public/brand/` holds the logo files and one zip. There is no `public/branding/` folder, because GitHub Pages could serve it in place of `branding.html`.

## How the identity was chosen (task 20)

1. Akmal named the references, each with a note on what to take from it (Requirement 1.2). They are recorded below.
2. Three style tiles were built in `styletiles/`, outside the build inputs. Each applied a candidate palette, type pairing and motif through its own token file to the same components (header, a service block, a portfolio entry, a button, a fact table) at 390 and 1280 CSS pixels, and shipped its own contrast table.
3. Akmal picked tile B. The pick is recorded below and in `acceptance/owner-decisions.md`.

The identity differs from the retired Declaration Sheet in palette, type pairing, layout system and motif (Requirement 1.1). See "Retired, do not restore".

### Direction-Selection Checkpoint: references for task 20.2 (recorded 2026-11-30, task 20.1)

Deviation from task 20.1: no Phase 0 screenshots were sent. Akmal's hard rule `stack/no-new-browser-hardrule-20261030.md` forbids launching a browser on his Mac. Instead, Akmal directed that the directions be based on his reference library. The orchestrator read the site-revamp handoff note, ran `reflib query --json` with `--tag web-design`, `--tag landing-page` and `--tag design`, read `kdh/vibe-coded-tells.md` and the top results, and proposed three directions, each based on named references. Picking a direction also accepted its named references as the "three or more references". Akmal answered "All three: A, B and C", so task 20.2 builds three tiles. The decision is in `acceptance/owner-decisions.md` (2026-11-30, task 20.1).

Library paths are relative to `/Users/akmal/.hermes/references/`. Template paths are relative to the skills folder (`popular-web-designs/templates/`).

**A. "Sistem yang nampak" (real systems as the pictures)**
- References: `popular-web-designs/templates/cal.md` (Cal.com: monochrome restraint; the product UI is the main visual). `design/karpathy-ai-the-united-states-as-a-strategy-game-map.md` (real data drawn as a map; only the note's summary was read, not the page).
- Reason: vibe-coded tell #18, no real product demos.
- Take: off-white canvas (not pure white), near-black text, one signal colour used only for flow lines and the booking button, the portfolio SVG diagrams as the main imagery, square corners, thin rules, no shadows.
- Avoid: Cal's 11 shadow styles (tell #5); heavy monospace that reads like a terminal (tell #14).
- Risk: only 5 of 9 portfolio entries have diagrams.

**B. "Majalah kerja" (readable editorial page)**
- References: `popular-web-designs/templates/posthog.md` (PostHog: sage canvas `#eeefe9`, sage borders `#bfc1b7`, near-black buttons `#1e1f23`, magazine-like long pages). `design/03-logo-identity.md` (separate the fixed brand parts from the surface).
- Take: bold IBM Plex Sans headings, self-hosted, at most two font files; 66ch reading width; one warm non-green accent that does not animate.
- Avoid: PostHog's hover-only accent (tell #28).
- Rejected: `popular-web-designs/templates/claude.md`, because its parchment `#f5f4ed` canvas with serif headlines is too close to the retired "warm paper and dark ink" concept (see "Retired, do not restore").

**C. "Papan tanda" (bold signboard for phone readers)**
- References: `popular-web-designs/templates/wise.md` (Wise: billboard-scale, tight, heavy headlines; one strong accent, lime `#9fe870` with dark green text `#163300`, on the button). `popular-web-designs/templates/cal.md` for monochrome restraint.
- Take: a heavy BM headline that fills a phone screen, short dense sections, the accent only on the single booking button.
- Avoid: Wise's scale hover (tell #28); pill buttons and 30 to 40 px rounded cards (tell #19).
- Risk: lime is near neon (tell #29), so its contrast must be computed; the heavy headline needs one web font file.

**Checklist for every tile:** the 30 tells in `kdh/vibe-coded-tells.md` (0 to 3 present is acceptable) and the AI_Slop_Pattern table in this file ("Banned: AI_Slop_Patterns").

**Notes read but not used:**
- `design/robiinluca-steal-these-font-pairings.md`: holds only links, no pairings.
- `kdh/21-sites-vibe-coder.md`: a gallery index, not a taste choice.
- `design/08-inspiration-galleries.md`: a gallery index; the note says a gallery is not Akmal's taste until he picks examples.
- `design/tiktok-mega-sale-splash.md`: a promo-specific style.

### Chosen identity (recorded 2026-11-30, task 20.3)
Akmal picked tile B, verbatim: "B: Majalah kerja" (option text: "Sage background, IBM Plex Sans, brick accent, a single readable column"). He asked for no changes. The decision is in `acceptance/owner-decisions.md` (2026-11-30, task 20.3).
- Palette, from `styletiles/tokens-b.css`: `--color-bg` #eeefe9 (sage canvas), `--color-surface` #e2e4db (band surface), `--color-ink` #1e1f23 (text and headings), `--color-muted` #4f5058 (cool slate labels and captions), `--color-accent` #1e1f23 (buttons), `--color-accent-ink` #eeefe9 (text on buttons), `--color-rule` #7c7f74 (rules), `--color-focus` #a3401a (focus ring), `--color-warm` #a3401a (brick accent for section rules and service labels; never animates). Ratios are in `styletiles/contrast-b.md`.
- Fonts: IBM Plex Sans 400 and 700, SIL OFL 1.1, self-hosted from `styletiles/fonts/` (two files; see `styletiles/fonts/SOURCES.md`).
- Motif: one centred column of 66ch, with a 3 px warm rule above each section heading.
- Departures from the PostHog reference, made at task 20.2: rules darkened to #7c7f74 (3.53:1), because PostHog's #bfc1b7 measured 1.58:1 on the canvas; muted text moved to the cool slate #4f5058, away from the retired #55584E.
- Task 21.1 moved these values into `src/tokens.css` and the site styles. The fonts now live in `public/fonts/`.

## Design tokens

All palette, type, spacing, grid, radius and motion values are CSS custom properties in `src/tokens.css`. Every page uses only these values, through `var(...)` (Requirement 1.3). The style audit (task 8.6) flags colour and length literals anywhere outside `src/tokens.css`.

### Palette

| Token | Hex | Name | Role |
|---|---|---|---|
| `--color-bg` | #eeefe9 | Sage canvas | Page background (PostHog canvas) |
| `--color-surface` | #e2e4db | Band sage | Band sections, footer, code blocks, diagram frames |
| `--color-ink` | #1e1f23 | Near-black ink | Text, headings, links, diagram lines, menu toggle border |
| `--color-muted` | #4f5058 | Cool slate | Captions, dates, fact labels |
| `--color-accent` | #1e1f23 | Button black | Button fill and edge, including the Primary_CTA and the skip link |
| `--color-accent-ink` | #eeefe9 | Button text | Text on buttons |
| `--color-rule` | #7c7f74 | Rule grey | Hairline rules and borders |
| `--color-focus` | #a3401a | Brick | Focus ring |
| `--color-warm` | #a3401a | Brick | The motif: section heading rules, service part labels and the main-flow connectors in portfolio diagrams (task 22.2). It never animates. |

### Type families

- `--font-display` and `--font-body`: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif.
- `--font-mono`: ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", "DejaVu Sans Mono", monospace.
- Web fonts: two self-hosted files, the limit (Requirements 1.11 and 1.12). They are `public/fonts/ibm-plex-sans-latin-400-normal.woff2` (weight 400) and `public/fonts/ibm-plex-sans-latin-700-normal.woff2` (weight 700). Both declare `font-display: swap`. The licence is SIL OFL 1.1 (`public/fonts/LICENSE-ibm-plex-sans.txt`); sources and SHA-256 are in `public/fonts/SOURCES.md`.
- No remote font service unless Akmal approves it and `CLAUDE.md` records the approval.

### Supporting tokens

| Token | Value | Use |
|---|---|---|
| `--lh-body` | 1.65 | Body line height |
| `--lh-tight` | 1.2 | Headings and buttons |
| `--hairline` | 1px | Rules, borders; the motif rule is 3 times this |
| `--focus-width` | 3px | Focus ring width (at least 2 px, Requirement 7.3) |
| `--focus-offset` | 2px | Gap between element and ring |
| `--tap-min` | 44px | Minimum tap target (Requirement 6.4) |
| `--radius-0` | 0 | Square corners |
| `--radius-1` | 2px | Buttons, menu toggle, code blocks |
| `--header-height` | 4rem | Sticky header height and `scroll-padding-top` |

## Type scale

Fluid `clamp()` steps between 360 and 1280 CSS pixel viewports. Mobile: 16 px base, ratio 1.25. Desktop: 18 px base, ratio 1.333.

| Token | Size (360 to 1280 px) | Use |
|---|---|---|
| `--fs-00` | 12.8 to 13.5 px | Small print, captions, part labels, code |
| `--fs-01` | 16 to 18 px | Body, wordmark, h4 below 768 px, h5, h6 |
| `--fs-02` | 20 to 24 px | h3 below 768 px, h4 from 768 px |
| `--fs-03` | 25 to 32 px | h2 below 768 px, h3 from 768 px, split side heading from 1024 px |
| `--fs-04` | 31.3 to 42.6 px | h1 below 768 px, h2 from 768 px |
| `--fs-05` | 39.1 to 56.8 px | h1 from 768 px |
| `--fs-06` | 48.8 to 75.8 px | Kept for the hero display line (task 22) |
| `--fs-07` | 61 to 101 px | Kept for the hero display line (task 22) |

- Headings use `--font-display` at bold weight, `--lh-tight` and `text-wrap: balance`. Paragraphs use `text-wrap: pretty`.
- Body line length is capped by `--measure: 66ch` on `p`, `li`, `dt`, `dd`, `blockquote`, `figcaption`, `caption` and `.prose`.

## Spacing scale

A 4 px unit, written in rem (16 px = 1rem) so spacing follows the reader's text size.

| Token | Value |
|---|---|
| `--space-0` | 0 |
| `--space-1` | 0.25rem (4 px) |
| `--space-2` | 0.5rem (8 px) |
| `--space-3` | 0.75rem (12 px) |
| `--space-4` | 1rem (16 px) |
| `--space-5` | 1.5rem (24 px) |
| `--space-6` | 2rem (32 px) |
| `--space-7` | 3rem (48 px) |
| `--space-8` | 4rem (64 px) |
| `--space-9` | 6rem (96 px) |

Resolution (task 11.1): the design names ten tokens and gives nine values, so `--space-0` is 0 and `--space-1` to `--space-9` take the nine values in order.

## Grid

- `--page-x: clamp(20px, 5vw, 48px)`: the minimum side padding.
- `--content-max: 44rem`: one editorial column. The content width is the reading width.
- `--grid-cols: 12`, used by split sections.
- `--gutter: clamp(var(--space-4), 0.5rem + 2vw, var(--space-6))`: 16 px at narrow viewports to 32 px at wide ones.
- Header, footer and split sections from 1024 px use a wider frame of 1.5 times `--content-max`. The multiplier is the only number outside the tokens.
- Mobile-first: base styles target narrow viewports, and wider layouts are added through `min-width` media queries (Requirement 6.1).

## Motif

- One centred reading column: `--content-max` 44rem, with body text capped at `--measure` 66ch.
- A 3 px warm rule (`--color-warm` #a3401a) above every section heading, like a magazine section break, with `--space-3` between rule and heading.
- Split layout from 1024 px: the heading block hangs in a side column of 4 of 12 columns, and the content keeps the reading width in the other 8. Below 1024 px a split section is one column.
- Band sections: `--color-surface` with a hairline rule at both edges, because the surface is one step from the canvas.
- Service parts read as rows of a definition list (warm label, then text, a hairline between rows), not as boxed cards.
- Fact tables use editorial rules only, with no boxed cells. Corners are square or 2 px. No shadows.

## Breakpoints

- `min-width` only: 480, 768, 1024 and 1280 CSS pixels. The style audit flags `max-width` media queries. Custom properties cannot be used in media queries, so `src/components.css` writes these four values directly.
  - 480 px: footer links in two columns.
  - 768 px: inline header nav, menu toggle hidden, two-column fit check, label and text columns in service blocks, section padding 64 px, headings one step larger.
  - 1024 px: sticky header with `scroll-padding-top`, split section layout (4 + 8 columns).
  - 1280 px: section padding 96 px.
- Below 768 px, section padding is 48 px.
- Test widths: 360, 390, 768, 1024 and 1280 CSS pixels. Each page shows zero page-level horizontal overflow at every one (Requirement 6.2).
- A table or code block wider than its container scrolls inside its own container.
- Below 768 CSS pixels, every tap target is at least 44 by 44 CSS pixels.

## CSS structure

- Blog: `src/tokens.css`, `src/base.css` and `src/components.css`. Every other page: see "Satah Ukur". `src/style.css` is the entry that imports the three (task 11.1).
- Cascade layers: `@layer reset, base, components, utilities, responsive`. The tokens are unlayered, so a style tile can override them by loading its own token file after this one.

## UI/UX rules applied at task 21.1

Each rule is named in a comment in `src/base.css` or `src/components.css`. Skill paths are relative to `/Users/akmal/.hermes/skills/creative/`; `posthog.md` is `popular-web-designs/templates/posthog.md`. Library paths are relative to `/Users/akmal/.hermes/references/`.

| Rule | Where applied | Reference |
|---|---|---|
| Desktop-Sized Everything; Fixed Pixel Type | Headings one step smaller below 768 px | `antislop-layoutmobile/SKILL.md`; posthog.md section 8 |
| Readability: line length, line-height | `text-wrap: pretty` on paragraphs; 24 px between prose paragraphs | `design/06-apps-mobile-patterns.md` item 7; posthog.md section 3 |
| Weak or Invisible Focus Indicator | Brick focus ring at 5.49 and 4.95 to 1; inset ring in the portfolio scroll box | `antislop-human/SKILL.md` |
| Nav That Stays Desktop | Wider header frame so links do not wrap from 1024 px | `antislop-layoutmobile/SKILL.md` |
| Under-Sized Targets; Targets Too Close | Full-width 44 px nav rows with hairlines; gaps between footer links | `antislop-layoutmobile/SKILL.md`; `design/06-apps-mobile-patterns.md` |
| 4-Column Template Footer | One list of links in the footer | `antislop-ui/SKILL.md` |
| Huge Empty Padding; Two-State Layout | Section padding in three states: 48, 64, 96 px | `antislop-layoutmobile/SKILL.md`; posthog.md section 8 |
| Uniform Spacing | 16 px heading to content, 32 px between blocks | `antislop-ui/SKILL.md` |
| Section dividers; Surface color shifts; Non-Text Contrast | Band sections get a hairline at both edges | posthog.md section 6; `antislop-human/SKILL.md` |
| Copy-Paste Feature Cards | Service parts as definition rows, not cards | `antislop-ui/SKILL.md`; tell #6 in `kdh/vibe-coded-tells.md` |
| Excessive Accent Color | Warm accent only on section rules, part labels and the main flow of each portfolio diagram (task 22.2) | `antislop-ui/SKILL.md` |
| Horizontal Scroll Leak | Portfolio results table scrolls inside its details box | `antislop-layoutmobile/SKILL.md` |
| Uniform Section Rhythm; Monotonous Template Layout | Split layout from 1024 px | `antislop-ui/SKILL.md`; posthog.md section 5 |

## Component inventory

Shared partials (task 9.1), filled from the page manifest `site.manifest.js`. Changing the navigation is a one-file edit.

- `partials/head-meta.html`: charset, viewport, title, description, canonical, Open Graph, Twitter card, theme-color, favicon, the build-commit marker, and an optional JSON-LD slot.
- `partials/header.html`: the logo link to `index.html`, the mobile-menu toggle and the nav.
- `partials/nav.html`: five or fewer header links plus the Primary_CTA, with `aria-current="page"` on the link to the current page.
- `partials/footer.html`: links to every Core_Page except `404.html`, the Business_Email and a link to the Booking_URL.

Components (task 11.1):

- Header, nav and mobile menu. Without JavaScript the nav stays a visible list of links.
- Footer.
- Skip link: the first focusable element, targeting `#main`.
- Button. The Primary_CTA is marked `data-cta="primary"`, is labelled "Tempah sesi 30 minit", and appears once per page. If a page needs it in more than one place, ask Akmal (task 8.4).
- Section layout variants, marked `data-layout`. A page with four or more sections uses at least two different variants (Requirement 1.8). Every section has a heading.
- Service block, marked `data-service`, with the five parts `data-part="for"`, `do`, `provide`, `receive` and `next`, all present and non-empty.
- Portfolio entry. The content rules are in `CONTENT-GUIDE.md`.
- Steps, for how a call proceeds.
- Fit check.
- Fact table: a caption or `aria-label`, `scope` on header cells, and scrolling inside its own container.
- Code block, scrolling inside its own container.
- Changelog list: `time` elements, newest first.
- Prose: body text capped at `--measure`.

Page templates (design.md, Components and Interfaces):

- Landing: `index.html`. Sections in this order: positioning, the five services (`id="servis"`), selected work (`id="kerja"`), how a call proceeds (`id="proses"`), fit check, booking. Keep those three ids, because `start-here.html` and existing links target them. The first viewport at 390 and 1280 CSS pixels states who KDH is for, what KDH does and the Primary_CTA.
- Portfolio: `portfolio.html`.
- Booking: `consulting.html`.
- Document: `about.html`, `facts.html`, `changelog.html` and `privacy.html`.
- 404: `public/404.html`, generated in task 17.1, with absolute `https://kuisytihar.com/` URLs and no script.

## Motion rules

- No animation. `src/tokens.css`, `src/base.css` and `src/components.css` hold no `@keyframes`. Their only `animation` declaration is the reduced-motion off-switch in `src/base.css`, which sets it to `none`. No hero motion piece is named (`HERO_MOTION_SELECTORS` in `audits/styles.js` is empty), so the style audit allows no element to animate.
- The frozen start-here styles (`src/start-here.css` and the snapshot in `src/legacy/`) belong to the Utility_Page `start-here.html`. The style audit exempts them, and this brief does not cover them.
- Motion on the Core_Pages is limited to hover, focus, menu state and anchor navigation (Requirement 7.11). Scroll reveals, parallax, animated counters, scale hovers and animated arrows are banned.
- The one transition: buttons and the Primary_CTA change background and text colour on hover over `--motion-fast` (120ms) with `--ease` (`cubic-bezier(0.2, 0, 0, 1)`). The hover also adds an underline, so the state does not rely on colour. `--motion-base` (200ms) is defined but unused.
- Smooth anchor scrolling applies only under `prefers-reduced-motion: no-preference`.
- Under `prefers-reduced-motion: reduce` (Requirement 7.10): `--motion-fast` and `--motion-base` become 0ms, and the reset layer sets `animation: none`, `transition: none` and `scroll-behavior: auto` with `!important`, so no later layer can switch motion back on. Any video shows only its static poster.
- A hero video exists only if Akmal keeps or replaces one (tasks 3.2 and 23.3). It shows real KDH material, loads only after the first viewport has rendered, has a poster of 150 KB or less, has no autoplay audio, and shows only the poster under reduced motion or a data-saver preference (Requirements 8.6 and 8.7).

## Accessibility rules (WCAG 2.2 AA)

- Contrast: at least 4.5 to 1 for body text, 3 to 1 for large text, and 3 to 1 for UI components and focus indicators (Requirement 7.1). The measured ratio of every foreground and background pair in use is in "Contrast" below (Requirement 7.2).
- Colour is never the only way to show a state or a meaning.
- Every link, button, form control and `summary` shows a visible focus indicator. `scroll-padding-top` keeps the focused element clear of the sticky header.
- A skip link is the first focusable element on each page, and its `#main` target exists.
- `html lang` is `ms` or `en` to match the page. A block in the other language longer than one sentence carries its own `lang`.
- Each page has the landmarks `header`, `nav`, `main` and `footer`, exactly one `h1`, and no skipped heading levels.
- Informative images carry a descriptive `alt`. Decorative images carry `alt=""`.
- Every `table` has a caption or `aria-label`, and `scope` on its header cells.
- Link names make sense out of context. "click here", "read more", "klik sini" and "baca lagi" are never a whole link name. External links carry `rel="noopener"`, and a link that opens a new tab says so in its name.
- The viewport meta is `width=device-width, initial-scale=1`, with no zoom lock. Content stays usable at 200 percent text size.
- Mobile menu: one toggle button whose `aria-expanded` matches its state. Escape closes the menu and returns focus to the toggle. Activating a link inside the menu closes it.
- Lighthouse Accessibility score of at least 95 on each Core_Page.

### Contrast

Every foreground and background pair in use is listed in `src/tokens.pairs.json`. Change a colour token, update the pair hex values, then run `npm run contrast:table`; it fails when a pair is below its threshold or a hex no longer matches its token.

<!-- contrast:start -->
Generated by `npm run contrast:table` from `src/tokens.pairs.json` and `src/tokens.css`, using `contrastRatio` from `audits/styles.js`. Do not edit by hand. Thresholds (WCAG 2.2 AA): 4.5:1 for body text, 3:1 for large text, UI parts and focus rings.

| Where | Foreground | Background | Ratio | Use and threshold | Result |
|---|---|---|---|---|---|
| Body text on canvas | `--color-ink` #0e1015 | `--color-bg` #fcfcfc | 18.55:1 | body, 4.5:1 | pass |
| Headings on canvas | `--color-ink` #0e1015 | `--color-bg` #fcfcfc | 18.55:1 | large, 3:1 | pass |
| Links and wordmark on canvas (inherit ink) | `--color-ink` #0e1015 | `--color-bg` #fcfcfc | 18.55:1 | body, 4.5:1 | pass |
| Text, links and headings on surface (bands, footer, pre, diagram) | `--color-ink` #0e1015 | `--color-surface` #f1f1ef | 16.83:1 | body, 4.5:1 | pass |
| Muted captions, dates and summaries on canvas | `--color-muted` #52545b | `--color-bg` #fcfcfc | 7.37:1 | body, 4.5:1 | pass |
| Muted captions, dates and summaries on surface | `--color-muted` #52545b | `--color-surface` #f1f1ef | 6.68:1 | body, 4.5:1 | pass |
| Button and skip-link text on button | `--color-accent-ink` #fcfcfc | `--color-accent` #0e1015 | 18.55:1 | body, 4.5:1 | pass |
| Button text on hover (ink fill) | `--color-accent-ink` #fcfcfc | `--color-ink` #0e1015 | 18.55:1 | body, 4.5:1 | pass |
| Button fill and edge on canvas | `--color-accent` #0e1015 | `--color-bg` #fcfcfc | 18.55:1 | ui, 3:1 | pass |
| Button fill and edge on surface | `--color-accent` #0e1015 | `--color-surface` #f1f1ef | 16.83:1 | ui, 3:1 | pass |
| Menu toggle border on canvas | `--color-ink` #0e1015 | `--color-bg` #fcfcfc | 18.55:1 | ui, 3:1 | pass |
| Menu toggle border, open (surface fill) | `--color-ink` #0e1015 | `--color-surface` #f1f1ef | 16.83:1 | ui, 3:1 | pass |
| Diagram lines on surface | `--color-ink` #0e1015 | `--color-surface` #f1f1ef | 16.83:1 | ui, 3:1 | pass |
| Diagram main-flow connectors on surface (warm) | `--color-warm` #a3401a | `--color-surface` #f1f1ef | 5.62:1 | ui, 3:1 | pass |
| Diagram secondary box on surface (rule, dashed) | `--color-rule` #7d8086 | `--color-surface` #f1f1ef | 3.50:1 | ui, 3:1 | pass |
| Focus ring on canvas | `--color-focus` #a3401a | `--color-bg` #fcfcfc | 6.19:1 | focus, 3:1 | pass |
| Focus ring on surface | `--color-focus` #a3401a | `--color-surface` #f1f1ef | 5.62:1 | focus, 3:1 | pass |
| Rules and borders on canvas | `--color-rule` #7d8086 | `--color-bg` #fcfcfc | 3.86:1 | ui, 3:1 | pass |
| Rules and borders on surface | `--color-rule` #7d8086 | `--color-surface` #f1f1ef | 3.50:1 | ui, 3:1 | pass |
| Warm section rule on canvas | `--color-warm` #a3401a | `--color-bg` #fcfcfc | 6.19:1 | ui, 3:1 | pass |
| Warm section rule on surface | `--color-warm` #a3401a | `--color-surface` #f1f1ef | 5.62:1 | ui, 3:1 | pass |
| Warm service labels on canvas | `--color-warm` #a3401a | `--color-bg` #fcfcfc | 6.19:1 | body, 4.5:1 | pass |
| Warm service labels on surface | `--color-warm` #a3401a | `--color-surface` #f1f1ef | 5.62:1 | body, 4.5:1 | pass |
| Night plane: text | `--color-night-text` #fcfcfc | `--color-night` #0e1015 | 18.55:1 | body, 4.5:1 | pass |
| Night plane: muted text and labels | `--color-night-muted` #a9abb3 | `--color-night` #0e1015 | 8.30:1 | body, 4.5:1 | pass |
| Night plane: brick tint labels | `--color-night-warm` #e8845c | `--color-night` #0e1015 | 7.15:1 | body, 4.5:1 | pass |
| Night plane: focus ring | `--color-night-focus` #e8845c | `--color-night` #0e1015 | 7.15:1 | focus, 3:1 | pass |
| Night plane: rules | `--color-night-rule` #6f7280 | `--color-night` #0e1015 | 3.98:1 | ui, 3:1 | pass |
| Night plane: button text on light button | `--color-night` #0e1015 | `--color-night-text` #fcfcfc | 18.55:1 | body, 4.5:1 | pass |
| Lime band: text | `--color-lime-text` #0e1015 | `--color-lime` #d9f84a | 15.84:1 | body, 4.5:1 | pass |
| Lime band: muted text and labels | `--color-lime-muted` #4a4d3a | `--color-lime` #d9f84a | 7.24:1 | body, 4.5:1 | pass |
| Lime band: brick labels | `--color-lime-warm` #a3401a | `--color-lime` #d9f84a | 5.29:1 | body, 4.5:1 | pass |
| Lime band: focus and rules | `--color-lime-focus` #0e1015 | `--color-lime` #d9f84a | 15.84:1 | focus, 3:1 | pass |
| Lime band: button text on dark button | `--color-lime` #d9f84a | `--color-lime-text` #0e1015 | 15.84:1 | body, 4.5:1 | pass |
| Satah Ukur paper: text, headings and links | `--color-ink` #0e1015 | `--color-paper` #f7f7f5 | 17.74:1 | body, 4.5:1 | pass |
| Satah Ukur paper: muted text and labels | `--color-muted` #52545b | `--color-paper` #f7f7f5 | 7.05:1 | body, 4.5:1 | pass |
| Satah Ukur paper: brick labels and the puzzle reply | `--color-warm` #a3401a | `--color-paper` #f7f7f5 | 5.92:1 | body, 4.5:1 | pass |
| Satah Ukur paper: rules | `--color-rule` #7d8086 | `--color-paper` #f7f7f5 | 3.69:1 | ui, 3:1 | pass |
| Satah Ukur paper: focus ring | `--color-focus` #a3401a | `--color-paper` #f7f7f5 | 5.92:1 | focus, 3:1 | pass |
| Satah Ukur paper: button text on ink button | `--color-white` #fcfcfc | `--color-night` #0e1015 | 18.55:1 | body, 4.5:1 | pass |
| Satah Ukur white: text and ruled boxes | `--color-ink` #0e1015 | `--color-white` #fcfcfc | 18.55:1 | body, 4.5:1 | pass |
| Satah Ukur colour block on paper, white and ink: heading | `--color-ink` #0e1015 | `--color-lime` #d9f84a | 15.84:1 | large, 3:1 | pass |
| Satah Ukur ink: button fill and lime headings | `--color-lime` #d9f84a | `--color-night` #0e1015 | 15.84:1 | body, 4.5:1 | pass |

Lowest ratio: 3.50:1 (Diagram secondary box on surface (rule, dashed)).
<!-- contrast:end -->

## Images

- Only authored images that show real KDH work or a real KDH system. No fabricated client, result or person (Requirement 1.9), and no stock photographs.
- Exception approved by Akmal on 2026-11-30: up to four generated illustrations made with Magnific, all in one style (sage and brick palette from `src/tokens.css`, flat print texture). They show no people, faces, hands, screens, dashboards, logos, brand names, numbers or text, so they cannot be read as proof of work or results. One may sit in the home hero; the others are small section images. Each is decorative (`alt=""`) unless it carries meaning, is stored as WebP or AVIF with `width`, `height` and `srcset`, and is listed with its prompt and Magnific creation id in `acceptance/owner-decisions.md`. Real screenshots of KDH work still need redaction and stay the preferred image wherever proof matters.
- Exception approved by Akmal on 2026-12-24: one self-made 3D render of a congkak board, with its seed sprite, in the "Kira lubang" block on the home page (`partials/kira.html`). It is a fifth illustration and does not follow the flat print style above. It covers this board only; the record is in `acceptance/owner-decisions.md`.
- Satah Ukur (2026-12-25): the pages outside the blog use self-made 3D renders from Akmal's canvas "Poster kolaj editorial Kuisytihar", in `public/img/ukur/`: two tables, a switch panel, single switches, coins and the congkak board (the 2026-12-24 render with its shadow trimmed so the right side is not cut). No image generator and no stock. The two lime coins measure the same in the file (264 by 251 px), so the caption "Dua syiling lime ini sama besar." is true; `tests/meja.test.js` holds the same for the tables. The Magnific illustrations of 2026-11-30 are no longer on any page; their files are kept.
- Satah Ukur, second set (2026-12-25): the chairs, bananas, kuih, phones, parcels and leaking pipe in `public/img/ukur/` are drawn by a script of our own (Python, dots 10.8 px apart, one lime object), to match the first set. In each puzzle pair both pieces are the same drawing, and `tests/meja.test.js` checks the sizes. The pipe replaces the congkak board on the home page and on the booking page; the files of the board are kept. The pipe on the booking page is an SVG from `src/kira-paip.js`, whose static example is always labelled "Contoh sahaja, bukan data pelanggan."
- Posters (2026-12-31): the wall on `/poster` is a night plane, with no frame, rule or caption, two abreast on a phone and three from 768 px. Every poster is drawn by code or is a 3D render of our own; the two early posters with cut-out photographs of people are not on the page.
- Share image (2026-12-25): `public/og-ukur.jpg`, 1200x630 JPEG under 300 KB, one for every page except `/branding` (`public/og-branding.jpg`) and `/poster` (`public/og-poster.jpg`). It repeats the home page's headline, tables and question on the paper plane, with the header and the tape. Set its address in `OG_IMAGE` in `site.manifest.js`, and give a changed image a new file name.
- WebP or AVIF, with `width` and `height`, `srcset` when more than one display size exists, and `loading="lazy"` below the first viewport.

## Banned: AI_Slop_Patterns

Each pattern below is banned on the site (Requirement 1.4). The visible-in-review test is what Akmal checks by eye on the home page at 1280 and 390 CSS pixels and on every Core_Page screenshot, recording absent or present for each pattern in the Acceptance_Checklist (Requirement 1.10, task 26.2). The lint column names what the style audit catches automatically (task 8.6). A clean lint does not replace the eye test. The tells column gives the matching numbers in `/Users/akmal/.hermes/references/kdh/vibe-coded-tells.md`.

| Pattern | Visible-in-review test: it fails if | Lint | Tells |
|---|---|---|---|
| Gradient wash | any background area blends two or more colours instead of showing one flat token colour | `linear-gradient`, `radial-gradient` and `conic-gradient` backgrounds | #1 |
| Glow or blur effect, including blurred orbs | any element has a soft halo or a coloured shadow spreading past its edge, or a blurred shape sits behind content | `filter: blur`, glow `box-shadow` | #5, #22 |
| Glassmorphism | any translucent panel shows blurred content through it | `backdrop-filter` | #8 |
| Bento grid | any section is a grid of tiles in mixed sizes, each boxing a separate feature, number or claim | eye test only | #13 |
| Row of identical icon cards | three or more cards repeat the same shape with the same icon, heading and short-text pattern | eye test only | #2, #6, #24 |
| Stock imagery | Akmal cannot name the real KDH work or system an image or video shows, or it is a stock photo or a picture of an invented person, client or result | eye test only | #12, #18 |
| Template hero section | with the logo covered, the first viewport could belong to any other agency, or it does not state who KDH is for, what KDH does and the Primary_CTA | eye test only | #18, #25 |
| Filler copy | a sentence can be removed without changing what the visitor learns, or pasted onto another business's site unchanged, or a section heading is a bare label that states no point | eye test; the content audit checks sentence length and headings (task 6.4) | #7, #9, #15 |

Tile B also avoids these tells by its tokens: #3 (the canvas is sage, not pure white), #10 (IBM Plex Sans, not Inter, Geist or Space Grotesk), #19 (corners of 0 or 2 px), #28 (hover changes colour and underline only), #29 and #30 (no neon or pastel; the brick accent is measured in "Contrast").

## Retired, do not restore

These belong to the Declaration Sheet identity, which Akmal retired on kuisytihar.com at task 2.1 (2026-11-29, recorded in `acceptance/owner-decisions.md`). Do not bring any of them back, whole or in part.

- The old palette: Paper `#F3EEDF`, Paper light `#FBF8EF`, Ink `#171912`, Muted ink `#55584E`, Signal green `#116B43`, Rule `#B8B29F`.
- The Georgia and Arial pairing: Georgia (with Charter and Cambria) for display, Arial (with Helvetica) for body and UI.
- Margin section numbers.
- Registration marks at section boundaries.
- The outlined availability stamp.
- The Declaration Sheet concept as a whole: warm paper and dark ink styled as a statement of work.
- The ENERGY 2 / RHYTHM 3 / MOTION 1 dial from the old guides.

Two limits on this list:

- If Akmal keeps `start-here.html` frozen (task 10.1), it keeps its old look through a snapshot of the legacy styles in `src/legacy/` (task 10.2). That snapshot is the only place these values may live.
- The design describes the current hero video footage and `public/og-image.png` as Declaration Sheet material. Their fate, and the poster's, is Akmal's asset decision at task 3.2. This list does not decide it.
