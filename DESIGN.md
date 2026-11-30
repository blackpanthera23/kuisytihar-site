# Kuisytihar Design Brief (interim)

Status: the visual identity is direction B "Majalah kerja", picked by Akmal on 2026-11-30 at task 20.3 (tile `styletiles/tile-b.html` with `styletiles/tokens-b.css` and `styletiles/motif-b.css`). See "Chosen identity" below. Do not take a palette, type pairing or motif from tiles A or C, from `variants/` or from older notes. Task 21.3 completes this file as the Design_Brief, with the references, the palette as named hex values, the type stacks, the motif and the contrast table.

This file holds the rules that apply whatever identity is chosen. They come from `.kiro/specs/site-revamp/design.md` and `requirements.md`. If this file and the spec disagree, the spec wins.

## How the identity will be chosen (task 20)

1. Akmal supplies at least three visual references, each with a one-line note on what to take from it, plus likes, dislikes and any palette or font preference (Requirement 1.2). They are recorded in this file.
2. Two or three style tiles are built in `styletiles/`, outside the build inputs. Each applies a candidate palette, type pairing and motif through its own token file to the same components (header, a service block, a portfolio entry, a button, a fact table) at 390 and 1280 CSS pixels, and ships its own contrast table.
3. Akmal picks one tile or rejects all with notes. The pick is recorded here and in `acceptance/owner-decisions.md`. Only then is the identity rolled across the pages.

The new identity must differ from the retired Declaration Sheet in palette, type pairing, layout system and motif (Requirement 1.1). The archived `variants/` experiments are inputs to that conversation, not pre-approved choices.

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
- Task 21 moves these values into `src/tokens.css` and the site styles; task 21.3 completes this file as the full Design_Brief.

## Design tokens

All palette, type, spacing, grid, radius and motion values are CSS custom properties in `src/tokens.css` (task 11.1). Every page uses only these values, through `var(...)` (Requirement 1.3). Until task 21.1 the values are neutral placeholders: an accessible greyscale and system font stacks.

| Group | Token names |
|---|---|
| Colour | `--color-bg`, `--color-surface`, `--color-ink`, `--color-muted`, `--color-accent`, `--color-accent-ink`, `--color-rule`, `--color-focus` |
| Type families | `--font-display`, `--font-body`, `--font-mono`, each a stack with fallbacks |
| Type sizes | `--fs-00` to `--fs-07` |
| Space | `--space-0` to `--space-9` |
| Measure | `--measure` |
| Grid | `--page-x`, `--content-max`, `--grid-cols`, `--gutter` |
| Radius | `--radius-0`, `--radius-1` |
| Motion | `--motion-fast`, `--motion-base`, `--ease` |
| Layout | `--header-height` |

The style audit (task 8.6) flags colour and length literals for palette, type, spacing or grid anywhere outside `src/tokens.css`.

## Type scale

- `--fs-00` to `--fs-07` are fluid `clamp()` steps. The ratio is about 1.25 on mobile, rising to about 1.333 on desktop.
- Body line length is capped by `--measure: 66ch`.
- Web fonts: system stacks only, or at most two self-hosted font files in total. Each `@font-face` declares `font-display: swap`, and each font's licence must allow self-hosting (Requirements 1.11 and 1.12). No remote font service unless Akmal approves it and `CLAUDE.md` records the approval.

## Spacing scale

- Based on a 4 px unit: 4, 8, 12, 16, 24, 32, 48, 64 and 96 px, named `--space-0` to `--space-9`.
- Resolved in task 11.1: the design lists ten names and nine values, so `--space-0` is `0` and `--space-1` to `--space-9` take the nine values in order (4 px for `--space-1` up to 96 px for `--space-9`). `src/tokens.css` writes them in rem (16 px = 1rem) and records the same resolution.

## Grid

- `--page-x: clamp(20px, 5vw, 76px)` for the horizontal page padding.
- `--content-max: 1200px`.
- `--grid-cols: 12`, with `--gutter` between columns. Task 11.1 sets the gutter value.
- Mobile-first: base styles target narrow viewports, and wider layouts are added through `min-width` media queries (Requirement 6.1).

## Breakpoints

- `min-width` only: 480, 768, 1024 and 1280 CSS pixels. The style audit flags `max-width` media queries.
- Test widths: 360, 390, 768, 1024 and 1280 CSS pixels. Each page shows zero page-level horizontal overflow at every one (Requirement 6.2).
- A table or code block wider than its container scrolls inside its own container.
- Below 768 CSS pixels, every tap target is at least 44 by 44 CSS pixels.

## CSS structure

- `src/tokens.css`, `src/base.css` and `src/components.css`. `src/style.css` becomes the entry that imports the three, so no file is deleted (task 11.1).
- Cascade layers: `@layer reset, base, components, utilities, responsive`.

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

- Landing: `index.html`. Sections in this order: positioning, the three services (`id="servis"`), selected work (`id="kerja"`), how a call proceeds (`id="proses"`), fit check, booking. Keep those three ids, because `start-here.html` and existing links target them. The first viewport at 390 and 1280 CSS pixels states who KDH is for, what KDH does and the Primary_CTA.
- Portfolio: `portfolio.html`.
- Booking: `consulting.html`.
- Document: `about.html`, `facts.html`, `changelog.html` and `privacy.html`.
- 404: `public/404.html`, generated in task 17.1, with absolute `https://kuisytihar.com/` URLs and no script.

## Motion rules

- Motion on the Core_Pages is limited to hover, focus, menu state, anchor navigation and one optional authored hero motion piece (Requirement 7.11). Anything else is banned, including scroll reveals, parallax and animated counters.
- `@keyframes` and `animation` appear only on the one element marked as the hero motion piece. The style audit flags them anywhere else.
- Durations and easing come from `--motion-fast`, `--motion-base` and `--ease`.
- Under `prefers-reduced-motion: reduce`: no smooth scrolling, no transitions, no animations, and a static poster in place of any video (Requirement 7.10).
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
| Body text on canvas | `--color-ink` #1e1f23 | `--color-bg` #eeefe9 | 14.24:1 | body, 4.5:1 | pass |
| Headings on canvas | `--color-ink` #1e1f23 | `--color-bg` #eeefe9 | 14.24:1 | large, 3:1 | pass |
| Links and wordmark on canvas (inherit ink) | `--color-ink` #1e1f23 | `--color-bg` #eeefe9 | 14.24:1 | body, 4.5:1 | pass |
| Text, links and headings on surface (bands, footer, pre, diagram) | `--color-ink` #1e1f23 | `--color-surface` #e2e4db | 12.82:1 | body, 4.5:1 | pass |
| Muted captions, dates and summaries on canvas | `--color-muted` #4f5058 | `--color-bg` #eeefe9 | 6.93:1 | body, 4.5:1 | pass |
| Muted captions, dates and summaries on surface | `--color-muted` #4f5058 | `--color-surface` #e2e4db | 6.24:1 | body, 4.5:1 | pass |
| Button and skip-link text on button | `--color-accent-ink` #eeefe9 | `--color-accent` #1e1f23 | 14.24:1 | body, 4.5:1 | pass |
| Button text on hover (ink fill) | `--color-accent-ink` #eeefe9 | `--color-ink` #1e1f23 | 14.24:1 | body, 4.5:1 | pass |
| Button fill and edge on canvas | `--color-accent` #1e1f23 | `--color-bg` #eeefe9 | 14.24:1 | ui, 3:1 | pass |
| Button fill and edge on surface | `--color-accent` #1e1f23 | `--color-surface` #e2e4db | 12.82:1 | ui, 3:1 | pass |
| Menu toggle border on canvas | `--color-ink` #1e1f23 | `--color-bg` #eeefe9 | 14.24:1 | ui, 3:1 | pass |
| Menu toggle border, open (surface fill) | `--color-ink` #1e1f23 | `--color-surface` #e2e4db | 12.82:1 | ui, 3:1 | pass |
| Diagram lines on surface | `--color-ink` #1e1f23 | `--color-surface` #e2e4db | 12.82:1 | ui, 3:1 | pass |
| Focus ring on canvas | `--color-focus` #a3401a | `--color-bg` #eeefe9 | 5.49:1 | focus, 3:1 | pass |
| Focus ring on surface | `--color-focus` #a3401a | `--color-surface` #e2e4db | 4.95:1 | focus, 3:1 | pass |
| Rules and borders on canvas | `--color-rule` #7c7f74 | `--color-bg` #eeefe9 | 3.53:1 | ui, 3:1 | pass |
| Rules and borders on surface | `--color-rule` #7c7f74 | `--color-surface` #e2e4db | 3.18:1 | ui, 3:1 | pass |
| Warm section rule on canvas | `--color-warm` #a3401a | `--color-bg` #eeefe9 | 5.49:1 | ui, 3:1 | pass |
| Warm section rule on surface | `--color-warm` #a3401a | `--color-surface` #e2e4db | 4.95:1 | ui, 3:1 | pass |
| Warm service labels on canvas | `--color-warm` #a3401a | `--color-bg` #eeefe9 | 5.49:1 | body, 4.5:1 | pass |
| Warm service labels on surface | `--color-warm` #a3401a | `--color-surface` #e2e4db | 4.95:1 | body, 4.5:1 | pass |

Lowest ratio: 3.18:1 (Rules and borders on surface).
<!-- contrast:end -->

## Images

- Only authored images that show real KDH work or a real KDH system. No fabricated client, result or person (Requirement 1.9), and no stock photographs.
- WebP or AVIF, with `width` and `height`, `srcset` when more than one display size exists, and `loading="lazy"` below the first viewport.

## Banned: AI_Slop_Patterns

Each pattern below is banned on the site (Requirement 1.4). The visible-in-review test is what Akmal checks by eye on the home page at 1280 and 390 CSS pixels and on every Core_Page screenshot, recording absent or present for each pattern in the Acceptance_Checklist (Requirement 1.10, task 26.2). The lint column names what the style audit catches automatically (task 8.6). A clean lint does not replace the eye test.

| Pattern | Visible-in-review test: it fails if | Lint |
|---|---|---|
| Gradient wash | any background area blends two or more colours instead of showing one flat token colour | `linear-gradient`, `radial-gradient` and `conic-gradient` backgrounds |
| Glow or blur effect, including blurred orbs | any element has a soft halo or a coloured shadow spreading past its edge, or a blurred shape sits behind content | `filter: blur`, glow `box-shadow` |
| Glassmorphism | any translucent panel shows blurred content through it | `backdrop-filter` |
| Bento grid | any section is a grid of tiles in mixed sizes, each boxing a separate feature, number or claim | eye test only |
| Row of identical icon cards | three or more cards repeat the same shape with the same icon, heading and short-text pattern | eye test only |
| Stock imagery | Akmal cannot name the real KDH work or system an image or video shows, or it is a stock photo or a picture of an invented person, client or result | eye test only |
| Template hero section | with the logo covered, the first viewport could belong to any other agency, or it does not state who KDH is for, what KDH does and the Primary_CTA | eye test only |
| Filler copy | a sentence can be removed without changing what the visitor learns, or pasted onto another business's site unchanged, or a section heading is a bare label that states no point | eye test; the content audit checks sentence length and headings (task 6.4) |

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
