# Design Document

## Overview

This design rebuilds kuisytihar.com as a portfolio and credibility site whose single job is to turn a visitor into a booked 30 minute review call. It implements the 16 requirements in `requirements.md` for the Kuisytihar Digital Hub (KDH) site: a new visual identity free of AI slop, rewritten copy, provable claims, one conversion path, link and navigation integrity, a mobile-first responsive layout, WCAG 2.2 AA accessibility, performance budgets, accurate SEO and structured data, a portfolio with no unrecorded third-party data, sourced English verification pages, an unbroken privacy page for Meta review, preserved utility pages and platform behaviour, an acceptance checklist, a safe branch-based rebuild process, and a maintainable static technology approach.

The design keeps what works in the current repository and replaces what does not:

- **Kept:** the static Vite build into `dist/`, `base: './'` for relative assets, the GitHub Actions deploy to GitHub Pages, `public/CNAME`, the Cloudflare DNS, the exact URLs `privacy.html`, `/consulting`, `/book/`, `oauth-callback.html` and `start-here.html`, the sourced business facts, and the Google Calendar booking flow.
- **Replaced:** the "Declaration Sheet" visual identity, all home/portfolio/consulting copy, the duplicated per-page header and footer markup (today the header carries ten navigation links and the markup drifts page to page), the third-party revenue and ROAS data on `portfolio.html`, and the four guide files that tell future sessions to preserve the old look.

The central structural change is a **single source of truth** for the shared header, footer, navigation and page metadata, driven by a page manifest, plus a **deterministic audit library** that machine-checks the rules the owner cannot eyeball across eleven pages (dead links, root-absolute links, em dashes, banned words, placeholder text, unregistered claims, booking-URL drift, missing or malformed meta and Open Graph tags, sitemap and robots consistency). Those audits run in continuous integration and gate the deploy.

Because the final look depends on the owner's taste and the owner has not yet chosen visual references (Open Decision 2, Requirement 1.2), this design separates **taste-independent foundations** (information architecture, page templates, the design-token *structure*, the type and spacing scales, the grid, the component inventory, the copy system, and the motion and accessibility rules) from the **taste-dependent choice** (the palette values, the type pairing and the motif). The foundations are specified here in full. The choice is made at an explicit **Direction-Selection Checkpoint** (Architecture, below) where the owner supplies at least three references, two or three style tiles are built on the rebuild branch, the owner picks one, and only then is the identity rolled across the pages.

### Research summary

Findings that shaped the design, from the repository and from current tool documentation:

- **Relative base is a hard constraint.** Requirements 13.5 and 16.6 require `base: './'` so the same build works at the domain root and at the Pages project subpath. Astro does not support a relative base cleanly; its documented behaviour emits root-absolute `/_astro/...` asset URLs and needs post-build path rewriting hacks ([Astro issue #3360](https://github.com/withastro/astro/issues/3360), [SO: relative paths from Astro](https://stackoverflow.com/questions/78647258/generate-astro-static-html-with-relative-paths)). This weighs against Astro for this site. Content was rephrased for compliance with licensing restrictions.
- **Vite has no built-in HTML include**, which is why the current repo copied the header and footer into every page by hand and they drifted. A Vite `transformIndexHtml` plugin can inject shared partials at build time; `vite-plugin-handlebars` wraps exactly this and supports multi-page builds and partials, with releases current through 2026 declaring support for Vite 5 and newer ([vite-plugin-handlebars changelog](https://github.com/alexlafroscia/vite-plugin-handlebars/blob/main/CHANGELOG.md)). The installed Vite is 7.3.6 on Node 22.
- **CI alone cannot block a commit from reaching `main`.** The repository (`blackpanthera23/kuisytihar-site`) is public with no branch protection and no rulesets, and all three merge methods are enabled. A failing CI check fails the run and, if wired into the build job, stops the deploy, but the commit is already on `main`. Truly blocking a push needs branch protection or a ruleset requiring a pull request and a passing status check, which is a GitHub setting the owner must enable ([GitHub rulesets merge-method discussion](https://github.com/orgs/community/discussions/184410)). Content was rephrased for compliance with licensing restrictions.
- **An HTTP 200 does not prove a fresh build.** Production serves through a CDN with `cache-control: max-age=600`, and a past commit ("Redeploy to purge stale Pages CDN cache") shows a stale-cache incident already happened. A build marker (the commit SHA in a meta tag) checked on each live page distinguishes the new build from a cached old one.
- **Vitest with fast-check is the idiomatic test stack** for this Node and Vite project; `@fast-check/vitest` exposes `test.prop` and a configurable `numRuns` ([fast-check global settings](https://fast-check.dev/docs/configuration/global-settings/)). There are no tests in the repo today.
- **Lighthouse CI** (`@lhci/cli`) can audit a static `dist/` with `staticDistDir` and assert minimum category scores, which fits Requirements 7.13, 8.1 and 9.10 ([Lighthouse CI getting started](https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/getting-started.md)).
- **Preservation risks found by reading the code:** `start-here.html` imports the shared `/src/main.js`, `/src/start-here.css` and `/src/start-here.js`, and `start-here.css` reads tokens from the shared `style.css` (`--ink`, `--paper`, `--green-dark`, `--mono`, `--header-height` and others). Replacing `style.css` would silently break that frozen page unless it is made self-contained or retired. `oauth-callback.html` is fully self-contained (inline styles, its own script, no shared imports) and is low risk. `blog/youtube-hype/index.html` exists in the build and sitemap but is not named in the requirements' page taxonomy. The untracked `public/og-image.png` is 1200x628 (not the 1200x630 that Requirement 9.4 wants) and is byte-identical to a Declaration Sheet artifact in `variants/`, while `public/og-image.jpg` is a correct 1200x630 at 72 KB.
- **External brand-lock conflict.** The owner's knowledge base records the Declaration Sheet identity and the tagline "Diukur, bukan diagak." as "brand v1 locked until 2027-01-16." This rebuild supersedes that lock. Treated as an Open Decision to confirm, not as a repository fact.

## Architecture

### Technology approach and build-tool decision

The site stays a static build, deployed to GitHub Pages, with no server-side runtime (Requirement 16.1). The question the requirements leave open (Open Decision 5) is how to remove the duplicated header and footer markup while preserving `base: './'`, the deploy workflow, the exact URLs and a solo owner's ability to maintain it.

Four options were compared on the dimensions that matter here.

| Option | Removes duplicated header/footer | Keeps `base: './'` relative links | Keeps existing Pages workflow | Preserves `privacy.html` and `/book/` URLs | Test tooling | Solo-owner learning cost |
|---|---|---|---|---|---|---|
| **A. Vite, hand-written HTML, no includes (today)** | No. Markup is copied per page and already drifts | Yes | Yes | Yes | Vitest/fast-check add cleanly | None, but the core defect remains |
| **B. Vite + HTML partials step (`vite-plugin-handlebars` or a small first-party `transformIndexHtml` include plugin)** | Yes. One header and footer partial, injected at build | Yes. Vite rewrites asset URLs with the relative base; partials are plain HTML | Yes. No workflow change | Yes. Same files, same output paths | Vitest/fast-check, same runtime | Low. Learn the `{{> partial }}` include and a small page-data object |
| **C. Astro static output** | Yes. Components and layouts | Poor. Emits root-absolute `/_astro/...`, needs post-build rewriting to satisfy relative base | Yes, if it still outputs `dist/` | Yes, with explicit routing and `build.format` care | Vitest works; Astro adds its own concepts | High. New framework, new mental model, a dependency tree |
| **D. Eleventy (now "Build Awesome") static output** | Yes. Layouts and includes | Yes, with relative or path-prefix handling | Yes, if it outputs `dist/` | Yes, with permalink config per page | Vitest works | Medium. New generator, templating language, config |

**Decision: Option B, Vite with an HTML partials step.** It is the smallest change that fixes the actual defect (duplicated, drifting header and footer markup) while keeping every hard constraint the other options put at risk: `base: './'`, the existing GitHub Actions workflow, and the exact `privacy.html`, `/consulting` and `/book/` URLs. Astro is rejected because the relative-base requirement fights its default output and would add post-build path rewriting, which is more fragile for a solo maintainer, not less. Eleventy is a capable fit but asks the owner to learn a new generator and templating language for no benefit this site needs. Option A is rejected because it leaves the drift defect in place.

This decision is consistent with the requirements' Open Decision 5 **default** ("stay on hand-written HTML on Vite with a shared partial for Header and Footer"). The one thing the default leaves unstated is the mechanism: raw Vite has no HTML include, so the "shared partial" needs either `vite-plugin-handlebars` or a small first-party plugin.

- **Primary:** `vite-plugin-handlebars`, with a `partials/` directory for `head-meta`, `header`, `footer` and `nav`, and a per-page context object (title, description, lang, canonical, nav state, Open Graph fields). It is declarative, needs no custom code to maintain, and its context mechanism also solves per-page metadata and current-page marking.
- **Fallback (documented in the Project_Guide):** a roughly forty-line first-party Vite plugin using `transformIndexHtml` with `order: 'pre'` that expands `{{> partials/header.html }}` includes and substitutes page variables. It carries no third-party dependency. Chosen only if a future Vite major breaks the plugin.

A build smoke test (Testing Strategy) fails the build if a partial token survives unexpanded into `dist/`, so a plugin incompatibility is caught immediately rather than shipping a broken page.

Client-side JavaScript stays limited to what the mobile menu, the optional hero video and anchor behaviour need (Requirement 16.5). Dependencies are pinned in `package-lock.json` and the build runs with `npm ci` on Node 22 (Requirement 16.4). All new dependencies are dev-only; nothing new ships to the browser.

### Direction-Selection Checkpoint

The build proceeds in two stages so that work is not blocked on taste and the final look is still the owner's choice.

```mermaid
flowchart TD
  A[Phase 0: taste-independent foundation<br/>IA, templates, token structure,<br/>type and spacing scales, grid,<br/>components, copy system, motion and a11y rules] --> B{Direction-Selection Checkpoint}
  B -->|Owner supplies >= 3 references<br/>Requirement 1.2| C[Build 2 to 3 style tiles<br/>same components, different palette,<br/>type pairing and motif]
  C --> D{Owner picks one}
  D -->|chosen direction| E[Phase 1: roll the identity<br/>across all pages]
  D -->|none fit| C
  E --> F[Audits, acceptance checklist, release]
```

- **Phase 0 (no taste input needed).** Build everything specified in this document that does not depend on palette, type pairing or motif: the information architecture, the page templates and partials, the design-token *names and structure*, the fluid type scale, the spacing scale, the responsive grid, the component inventory, the copy system, and the motion and accessibility rules. Tokens are referenced by name (`--color-ink`, `--fs-05`, `--space-4`); their values are placeholders held in one `tokens.css` file.
- **Checkpoint.** The owner supplies at least three visual references with a one-line note on what to take from each (Requirement 1.2), naming likes and dislikes and any palette or font preference. The owner's archived `variants/` experiments and the taste notes in the knowledge base are inputs to this conversation, not pre-approved winners.
- **Style tiles.** Two or three style tiles are built on the rebuild branch. A style tile applies a candidate palette, type pairing and motif to the *same* shared components (header, a service block, a portfolio entry, a button, a fact table) at 390 and 1280 CSS pixels, so the owner compares identities, not page layouts. Each tile ships its contrast table (Requirement 7.2).
- **Selection and rollout.** The owner picks one tile. Its token values are written into `tokens.css`, and only then is the identity rolled across all pages. The Design_Brief (`DESIGN.md`) records the chosen references, the palette as named hex values, the type stacks with fallbacks, the spacing scale, the grid, the contrast table, and every AI_Slop_Pattern as a banned item with a visible-in-review test (Requirements 1.1 to 1.4, 7.2).

This checkpoint is the one place the design deliberately stops for the owner. Everything else proceeds without per-step approval.

### Site structure and request flow

```mermaid
flowchart LR
  subgraph Source[Repository source]
    M[site.manifest.js<br/>page list + metadata]
    P[partials/<br/>head-meta, header, nav, footer]
    T[tokens.css + components.css]
    H[per-page HTML bodies]
    CR[claims/registry + source records]
  end
  subgraph Build[npm run build -> Vite + partials plugin]
    direction TB
    B1[inject partials + page context]
    B2[inject build marker commit SHA]
    B3[emit dist/*.html, hashed assets, copy public/]
  end
  subgraph Gate[CI audits and tests]
    direction TB
    G1[link check]
    G2[copy audit]
    G3[claim register check]
    G4[meta / OG / canonical check]
    G5[sitemap + robots consistency]
    G6[booking-URL consistency]
    G7[vitest + fast-check unit and property tests]
  end
  Source --> Build --> Gate
  Gate -->|all pass| D[Deploy workflow -> GitHub Pages]
  Gate -->|any fail| X[Fail run, hold deploy]
  D --> V[Post-release verify:<br/>fetch each core page from production,<br/>assert 200 and build marker matches]
```

The deploy workflow on push to `main` is unchanged in shape (Node 22, `npm ci`, `npm run build`, upload `dist/`); the audits and tests are added as build-job steps that run before the artifact upload, so any failure stops the publish (Requirements 5.8, 14.1). The post-release verification runs against the live production URL after the deploy finishes (Requirements 15.9, 15.10).

### Claim gate and the GitHub setting the owner must change

Requirement 3.6 asks that a commit which adds or changes a Claim without updating the claim register be blocked from reaching `main`. This splits into two mechanisms, and only one can live in the repository:

1. **In-repo (automatic): the Claim_Register_Check.** Claims are made machine-detectable by marking each claim-bearing element in the HTML with a `data-claim="<id>"` attribute. The check reconciles the set of `data-claim` IDs (and a short hash of each claim's text) found in `dist/` against the claim register file, and in CI it diffs the commit: if the page claim set changed but the register did not, it exits non-zero. Wired into the build job, a failure fails the run and holds back the deploy. This ships in the repo and needs no GitHub setting.
2. **Platform (manual setting): blocking the push itself.** CI cannot stop a commit from landing on `main`; it can only fail after the fact. To block it before it lands, the owner must enable **branch protection or a ruleset on `main`** that requires a pull request and the Claim_Register_Check status check to pass. This is a one-time GitHub setting change the owner performs in the repository settings. The rebuild therefore flows through pull requests into `main` (consistent with Requirement 15.1's branch-based process), and the Project_Guide documents the exact setting.

The design delivers part 1 in full and specifies part 2 as a required owner action, called out again in Open Decisions.

## Components and Interfaces

### Build and shared-layout components

- **Page manifest (`site.manifest.js`).** One array of page records that is the single source of truth for which pages exist, their language, titles, descriptions, canonical URLs, navigation and footer membership, sitemap inclusion and indexability. The partials plugin, the sitemap generator, the robots generator and every audit read from it. Interface: an exported array of `PageRecord` (Data Models).
- **Partials (`partials/`).** `head-meta.html` (charset, viewport, title, description, canonical, Open Graph, Twitter card, theme-color, favicon, build marker, optional JSON-LD slot), `header.html` (logo link, mobile-menu toggle, nav), `nav.html` (the five-or-fewer header links plus the Primary_CTA, rendered from the manifest with `aria-current="page"` on the active page), and `footer.html` (links to every Core_Page except `404.html`, the Business_Email, and the Booking_URL link). Changing navigation is a one-file edit (Requirement 16.2).
- **Design tokens (`src/tokens.css`).** All palette, type, spacing, grid, radius and motion values as CSS custom properties. Every page uses only these values through `var(...)` (Requirement 1.3). Values are placeholders until the Direction-Selection Checkpoint.
- **Component styles (`src/components.css`) and base (`src/base.css`).** Mobile-first base styles plus the component inventory. Cascade layers keep ordering stable: `@layer reset, base, components, utilities, responsive`.
- **Site script (`src/main.js`).** The only shared script. Progressive enhancement: the mobile-menu toggle (sets `aria-expanded`, closes on Escape returning focus to the toggle, closes on link activation), the optional hero-video loader (loads after first paint, respects reduced motion and data-saver), and smooth anchor behaviour. Without JavaScript, navigation stays a visible list of links (Requirements 6.7 to 6.10, 7.10, 7.11, 8.6, 8.7).

### Page templates

- **Landing template** (`index.html`, BM). Ordered sections: positioning, the three services, selected work, how a call proceeds, fit check, booking (Requirement 4.3). First viewport states who KDH is for, what KDH does, and the Primary_CTA at 390 and 1280 CSS pixels (Requirement 4.2). At least two distinct section layouts because it has four or more sections (Requirement 1.8).
- **Portfolio template** (`portfolio.html`, BM). Lists Portfolio_Entry blocks in a stated order, each with business category, problem or context, work performed, decision logic and a redacted screenshot or diagram. Anonymized by default; a single reconciled ad-account count; no blended headline total (Requirement 10).
- **Booking template** (`consulting.html`, BM). States session length, the weekday and hour window in `Asia/Kuala_Lumpur`, Google Meet, what the visitor prepares, what the operator delivers, and what the session does not cover (Requirement 4.8). The Primary_CTA opens the Booking_URL in at most one intermediate step (Requirement 4.7).
- **Document template** (`about.html`, `facts.html`, `changelog.html`, `privacy.html`, English). Shared header, footer and identity; `facts.html` renders a captioned table with `scope` header cells; verification pages carry their `Organization`, `AboutPage` and `WebPage` JSON-LD (Requirements 11, 12, 9.8).
- **404 template** (`public/404.html`, BM). A link to `index.html` and the Primary_CTA (Requirement 4.10). Because GitHub Pages serves it at arbitrary depths, its internal links use **absolute `https://kuisytihar.com/...` URLs**, the documented exception to the relative-link rule (Error Handling).

### Utility pages and short link (preserve behaviour)

- **`book/index.html`.** Kept as the redirect to the Booking_URL via `<meta http-equiv="refresh">` and `location.replace`, with a visible fallback link, `noindex`, and the `Disallow: /book/` line in robots (Requirement 13.1).
- **`oauth-callback.html`.** Self-contained today (inline styles, own script, no shared imports). Kept at its URL with behaviour unchanged, subject to the owner confirming it is still in use (Requirement 13.2). Low preservation risk.
- **`start-here.html`.** Kept at its URL. **Preservation risk:** it depends on the shared `style.css` tokens and the shared menu script. To keep it unchanged while `style.css` is replaced, it is made **self-contained**: a one-time snapshot of the legacy token values is inlined into `start-here.css` (a scoped `:root` block) and its menu behaviour is pinned, so the page survives the new identity. If the owner retires it instead (Open Decision 6), it is removed from `rollupOptions.input` and kept in git history. It stays `noindex` and out of navigation and the sitemap either way.
- **`blog/youtube-hype/index.html`.** In the build and sitemap but outside the requirements' page taxonomy. Treated as a content page: brought under the shared partials and the audits, listed in the footer under a single link, kept indexable with its own canonical and Open Graph. Flagged in Open Decisions for the owner to confirm keep versus archive.

### Audit library and scripts (the deterministic gate)

A pure-function library (`audits/`) parses built HTML with a lightweight parser and exposes the checks below. Each pure function is unit- and property-tested; each script runs the function over real `dist/` and exits non-zero on any violation.

- **Link checker (`audits/links`).** Resolves every internal `href`, `src` and `srcset` and every in-page anchor against `dist/`; classifies root-absolute, `localhost` and `javascript:` and empty `href="#"` as violations (Requirements 5.1 to 5.3, 5.6 to 5.8).
- **Copy audit (`audits/copy`).** Counts em dashes, banned words and phrases, and placeholder text across the in-scope pages. Emits exactly three counts (Requirements 2.4, 2.5, 2.11, 14.9).
- **Claim register check (`audits/claims`).** Reconciles `data-claim` IDs and text hashes against the register and the existence of each Source_Record; in CI, diffs claim changes against register changes (Requirement 3, Architecture above).
- **Meta and Open Graph check (`audits/meta`).** Verifies per core page: unique title at most 60 characters, unique description at most 160, absolute `canonical`, the five Open Graph tags and `twitter:card`, the `noindex` pages, valid JSON-LD, and the favicon and `theme-color` (Requirement 9).
- **Sitemap and robots consistency (`audits/sitemap`).** Confirms the sitemap lists exactly the indexable core pages with a `lastmod`, excludes `404.html`, `book/`, `start-here.html` and `oauth-callback.html`, and that robots allows the core pages, disallows `/book/` and references the sitemap (Requirements 9.5 to 9.7).
- **Booking-URL and email consistency (`audits/booking`).** Confirms every booking reference across pages and in each JSON-LD `potentialAction` equals the single Booking_URL constant, and the Business_Email is identical wherever it appears (Requirements 4.1, 13.8, 13.9).
- **Portfolio count check (`audits/portfolio`).** Confirms the one published ad-account count equals the sum across all entries, and that no blended headline total and no Third_Party_Identifier or Result_Figure appears without the required record (Requirement 10.3 to 10.9).
- **Post-release verifier (`scripts/verify-release`).** After deploy, fetches each Core_Page including `privacy.html` from `https://kuisytihar.com`, asserts HTTP 200 and that the page's build marker equals the released commit SHA, retrying with backoff to outlast the CDN `max-age=600` window, and records the result for the Acceptance_Checklist (Requirements 12.5, 15.9, 15.10).
- **Measurement harnesses (semi-automated).** Lighthouse CI over `dist/` for Performance, Accessibility, Best Practices and SEO thresholds; an overflow harness that loads each page at 360, 390, 768, 1024 and 1280 CSS pixels and asserts zero page-level horizontal overflow; an axe-core pass for accessibility. These feed the Acceptance_Checklist (Requirements 6.2, 7.13, 8.1, 8.2, 14).

## Data Models

### PageRecord (page manifest entry)

```
PageRecord {
  id:            string          // stable key, e.g. "home", "portfolio"
  file:          string          // source path, e.g. "index.html"
  outPath:       string          // built path in dist, e.g. "index.html", "book/index.html"
  url:           string          // canonical path, e.g. "/", "/consulting", "/privacy.html"
  lang:          "ms" | "en"     // Requirement 7.5, 11.1
  group:         "core" | "verification" | "utility" | "content"
  title:         string          // <= 60 chars, unique   (Requirement 9.1)
  description:   string          // <= 160 chars, unique  (Requirement 9.1)
  inHeaderNav:   boolean         // header shows <= 5 of these (Requirement 4.4)
  inFooter:      boolean         // footer shows all core pages except 404 (Requirement 4.5)
  indexable:     boolean         // false => noindex meta  (Requirement 9.7)
  inSitemap:     boolean         // Requirement 9.5
  lastmod:       string          // ISO date of last content change (Requirement 9.5)
  ogImage:       string          // absolute URL, 1200x630 (Requirement 9.3, 9.4)
  jsonld:        object | null   // structured data, facts sourced (Requirement 9.8, 9.9)
}
```

Invariants enforced by audits: header-nav members number five or fewer; every core page except `404.html` is a footer member; `inSitemap` is false for `404.html`, `book/`, `start-here.html` and `oauth-callback.html`; `indexable` is false exactly for the `noindex` pages; titles and descriptions are unique across core pages and within their length caps.

### Design tokens (names fixed now, values at the checkpoint)

```
Color:   --color-bg  --color-surface  --color-ink  --color-muted
         --color-accent  --color-accent-ink  --color-rule  --color-focus
Type:    --font-display  --font-body  --font-mono           (stacks with fallbacks, Requirement 1.3)
         --fs-00 .. --fs-07   fluid clamp() steps, ratio ~1.25 mobile to ~1.333 desktop
Space:   --space-0 .. --space-9   based on a 4px unit: 4,8,12,16,24,32,48,64,96
Measure: --measure: 66ch          body line length (Requirement 2.9)
Grid:    --page-x: clamp(20px,5vw,76px)  --content-max: 1200px  --grid-cols: 12  --gutter
Radius:  --radius-0 --radius-1
Motion:  --motion-fast --motion-base --ease   (disabled under reduced motion, Requirement 7.10)
Layout:  --header-height
Breakpoints (min-width, mobile-first): 480, 768, 1024, 1280   (tested at 360,390,768,1024,1280; Requirements 6.1, 6.2)
Web fonts: at most two files, each font-display: swap, or system stacks only (Requirements 1.11, 1.12, 8.5)
```

### Claim register and Source_Record

```
ClaimRegisterEntry {
  id:            string   // matches data-claim in HTML
  page:          string   // PageRecord.id
  text_hash:     string   // short hash of the claim's visible text, to detect changes
  source_record: string   // repo path outside dist/ and public/   (Requirement 3.8)
  confirmed:     string    // ISO date the Owner confirmed the claim (Requirement 3.4)
}

SourceRecord {            // file under claims/sources/, never built into dist/
  claim_ids:     string[]
  document:      string   // the source document or system name
  date:          string
  confirmed_by:  string   // the Owner
  note:          string
}
```

The register lives at `claims/registry.(yaml|md)`; source records live under `claims/sources/`. Both are outside `dist/` and `public/`, so the build output contains none of them (Requirement 3.8).

### PortfolioEntry

```
PortfolioEntry {
  order:              integer         // the list order is stated on the page (Requirement 10.11)
  category:           string          // business category, no brand name by default
  context:            string          // the problem or context
  work:               string          // the work performed
  decision_logic:     string          // the decision logic applied
  artifact:           string          // redacted screenshot or diagram path
  adAccountCount:     integer         // summed into the one published count (Requirement 10.9)
  hasPermissionRecord: boolean        // false => Anonymized_Entry (Requirement 10.6)
  resultFigures:      ResultFigure[]  // empty unless Permission_Record and Source_Record exist
}

ResultFigure {        // only when permitted and sourced (Requirement 10.4, 10.7)
  value:        string
  source_system: string
  extracted:    string   // extraction date
  window:       string   // time window
  direction:    "gain" | "loss"   // losses shown with equal prominence (Requirement 10.7)
}
```

By default (Open Decision 4) every entry is an Anonymized_Entry: `hasPermissionRecord = false`, `resultFigures = []`, no Third_Party_Identifier. An entry with no rows to show omits its table or `details` control (Requirement 10.10).

### Site constants and build marker

```
BOOKING_URL   = "https://calendar.app.google/xdUFWLS56EgWv47c6"   // single source (Requirements 4.1, 13.8, 13.9)
BUSINESS_EMAIL = "akmal@kuisytihar.com"
SITE_ORIGIN   = "https://kuisytihar.com"
PRIMARY_CTA_LABEL = "Tempah sesi 30 minit"                         // identical on every page (Requirement 4.1)
BUILD_COMMIT  = <git commit SHA>   // injected into <meta name="build-commit"> at build (post-release check)
```

Changing the Booking_URL means updating this one constant, which flows to every page and every JSON-LD `potentialAction` in a single release (Requirement 13.9).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system, essentially a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Here, property-based testing applies to the **deterministic audit and validator library**: pure functions over HTML strings, URL strings, manifest records, the claim register and the portfolio model. These are the parts where behaviour varies meaningfully with input and where generating hundreds of inputs finds edge cases (odd casing, skipped heading levels, root-absolute paths, orphan claims, blended totals). The visual identity, Lighthouse scores, horizontal overflow, keyboard focus, console errors and the release process are verified by integration tests, Lighthouse, axe and the manual Acceptance_Checklist, not by property tests, because their behaviour does not vary with a generatable input or needs a real browser or a human eye.

The properties below are consolidated after the prework reflection to remove redundancy.

### Property 1: Copy audit detects em dashes, banned words and placeholder text

*For any* visible text content, the copy audit reports an em-dash count equal to the number of U+2014 characters in that text, a banned-word count equal to the number of occurrences of the banned terms (seamless, cutting-edge, revolutionary, unlock, elevate, empower, game-changing, solusi, synergy, one-stop) regardless of letter case and surrounding punctuation, and a placeholder count equal to the number of placeholder tokens (lorem, TODO, coming soon, xxx); benign text containing none of these yields three counts of zero, and across the Core_Pages all three counts are zero.

**Validates: Requirements 2.4, 2.5, 2.11, 14.9**

### Property 2: Internal references resolve to existing targets

*For any* page in the built site and *any* internal `href`, `src`, `srcset` entry or in-page anchor it contains, the link resolver maps the reference to a file that exists in `dist/` or to an `id` present on the same page, and reports a broken reference if and only if no such target exists; over the whole built site the count of broken internal references is zero.

**Validates: Requirements 5.1, 5.2, 5.7, 5.8**

### Property 3: Internal links are relative, never root-absolute or localhost

*For any* `href`, `src` or `srcset` value on a built page other than `404.html`, the link classifier passes it if and only if it is a relative path or an absolute `https://kuisytihar.com` URL, and flags it if it is root-absolute (begins with `/`), contains `localhost`, or uses a `javascript:` scheme; `404.html` is checked against the same rule with absolute `https://kuisytihar.com` URLs permitted as the documented exception.

**Validates: Requirements 5.3, 16.6**

### Property 4: No dead controls

*For any* anchor or button on a built page, the dead-control detector flags it if and only if it is an anchor with `href="#"`, an empty `href`, or a `javascript:` href, or a button with no bound handler marker; a passing site contains none.

**Validates: Requirements 5.6, 14.2**

### Property 5: Navigation integrity from the manifest

*For any* page manifest, the header renders the logo link, at most five navigation links, and the Primary_CTA, and the footer renders a link to every Core_Page except `404.html` plus the Business_Email and the Booking_URL; the generated header and footer are identical in structure across all pages because they derive from one partial.

**Validates: Requirements 4.4, 4.5, 16.2**

### Property 6: Current page is marked once

*For any* page built from the manifest, exactly the navigation link whose destination is that page carries `aria-current="page"`, and no other navigation link on that page does.

**Validates: Requirements 5.4**

### Property 7: External and new-tab links are safe and self-describing

*For any* link on a built page that targets a new tab, its `rel` attribute contains `noopener` and its accessible name states that it opens a new tab; and *for any* link at all, its accessible name is not solely a generic phrase such as "click here" or "read more".

**Validates: Requirements 5.5, 7.9**

### Property 8: One Booking_URL and one Business_Email everywhere

*For any* built page and the JSON-LD it contains, every booking reference (in a visible link, an `href`, or a JSON-LD `potentialAction` target) equals the single `BOOKING_URL` constant, and every published email equals the `BUSINESS_EMAIL` constant; the Primary_CTA appears exactly once per page with the label `PRIMARY_CTA_LABEL` and a destination that reaches the Booking_URL directly or through `consulting.html` in at most one intermediate step, and no competing secondary call to action is present.

**Validates: Requirements 4.1, 4.7, 4.9, 13.8, 13.9**

### Property 9: Required head metadata on every core page

*For any* Core_Page, its head contains a unique `title` of at most 60 characters, a unique meta description of at most 160 characters, a `canonical` link equal to `SITE_ORIGIN` joined to that page's URL, the Open Graph tags `og:title`, `og:description`, `og:type`, `og:url` and `og:image`, a `twitter:card`, a favicon link, a `theme-color` meta, and a `viewport` meta equal to `width=device-width, initial-scale=1` that does not disable zoom.

**Validates: Requirements 6.5, 9.1, 9.2, 9.3, 9.11**

### Property 10: Sitemap, robots and noindex agree with the manifest

*For any* page manifest, the generated `sitemap.xml` lists exactly the pages marked indexable and in-sitemap, each with a `lastmod`, and omits `404.html`, `book/`, `start-here.html` and `oauth-callback.html`; the set of pages carrying a `noindex` robots meta equals the set of non-indexable pages; and `robots.txt` allows the Core_Pages, disallows `/book/`, and references `https://kuisytihar.com/sitemap.xml`.

**Validates: Requirements 9.5, 9.6, 9.7**

### Property 11: Document structure is well formed

*For any* built page, it contains the landmarks `header`, `nav`, `main` and `footer`, exactly one `h1`, a heading outline whose levels never increase by more than one step, a skip link as the first focusable element whose `#main` target exists, and an `html` `lang` attribute equal to that page's manifest language.

**Validates: Requirements 4.6, 7.4, 7.5, 7.6**

### Property 12: Every image and table carries its accessibility attributes

*For any* `img` on a built page, an `alt` attribute is present (empty only for a decorative image), and *for any* content image it declares `width` and `height`, uses a WebP or AVIF source, provides `srcset` when more than one display size exists, and sets `loading="lazy"` when it is below the first viewport; *for any* `table`, it has a caption or `aria-label` and every header cell carries `scope`.

**Validates: Requirements 7.7, 7.8, 8.4, 11.7**

### Property 13: Documented colour pairs meet WCAG AA contrast

*For any* foreground and background colour pair drawn from the token set and used together, the computed contrast ratio is at least 4.5 to 1 for body text, at least 3 to 1 for large text, and at least 3 to 1 for UI components and focus indicators.

**Validates: Requirements 7.1, 7.2**

### Property 14: Only token values and no unapproved third-party resources

*For any* stylesheet or inline style in the built site, colour and length values that denote palette, type, spacing or grid come from the defined CSS custom properties rather than ad-hoc literals; and *for any* external resource reference (script, style or font) on a Core_Page, its origin is same-origin unless it is on the approved list recorded in the Project_Guide.

**Validates: Requirements 1.3, 8.5**

### Property 15: Web fonts load with swap

*For any* `@font-face` block the built site loads, it declares `font-display: swap`, and the total number of web font files is at most two (or zero when only system stacks are used).

**Validates: Requirements 1.11, 1.12**

### Property 16: BM sentence length stays within budget

*For any* Core_Page written in BM, the average sentence length of its body copy is at most 20 words.

**Validates: Requirements 2.9**

### Property 17: Service descriptions are complete

*For any* service description block, all five required parts are present and non-empty: who the service is for, what the operator does, what the visitor provides, what the visitor receives, and what happens next.

**Validates: Requirements 2.10**

### Property 18: Section layout variety on dense pages

*For any* Core_Page that has four or more sections, at least two distinct section-layout variants are used.

**Validates: Requirements 1.8**

### Property 19: Claims are registered, sourced, and change-tracked

*For any* set of published Claims and the claim register, every Claim marked in the HTML has a register entry whose Source_Record file exists, and the register reconciliation passes if and only if that holds; and *for any* change to a Claim's text or to the set of Claim IDs on a page, the Claim_Register_Check fails unless the register is updated in the same commit (a matching register update makes it pass again).

**Validates: Requirements 3.1, 3.4, 3.6, 3.7**

### Property 20: Source records never reach the build output

*For any* Source_Record file path, it lies outside `dist/` and outside `public/`, and no Source_Record content appears in the built output.

**Validates: Requirements 3.8**

### Property 21: Portfolio contains no unrecorded third-party data

*For any* Portfolio_Entry, it publishes a Third_Party_Identifier only when a Permission_Record exists for it and a Result_Figure only when both a Permission_Record and a Source_Record exist; an entry lacking a Permission_Record renders as an Anonymized_Entry with no identifier and no figure; no Meta ad account ID, token, API response body or internal tooling name appears; and no published headline total blends Result_Figures from entries lacking a Permission_Record.

**Validates: Requirements 10.3, 10.4, 10.5, 10.6, 10.8**

### Property 22: The ad-account count reconciles

*For any* set of Portfolio_Entries, the single published ad-account count equals the sum of the per-entry ad-account counts across all entries, Anonymized_Entries and permitted entries alike.

**Validates: Requirements 10.9**

### Property 23: Empty portfolio controls are omitted

*For any* Portfolio_Entry, a table or `details` control is rendered if and only if the entry has at least one row to show.

**Validates: Requirements 10.10**

### Property 24: Changelog is ordered and verification facts are sourced

*For any* changelog entry list, the entry dates are in non-increasing order (newest first) and an entry for the rebuild exists dated on the release date; and *for any* date, number or credential on a Verification_Page, it appears in the fixed sourced fact set or in a Source_Record, with the Verification_Pages in English and keeping their existing URLs.

**Validates: Requirements 11.1, 11.2, 11.3, 11.4, 11.8**

### Property 25: The build emits exactly the declared pages

*For any* `rollupOptions.input` list, the set of emitted `dist/*.html` files equals the set of declared inputs, and every Core_Page and Utility_Page appears in that set; `privacy.html` is emitted at `dist/privacy.html` and `404.html` at `dist/404.html`.

**Validates: Requirements 12.5, 13.4, 13.7**

### Property 26: JSON-LD parses and stays sourced

*For any* JSON-LD block on any page, `JSON.parse` succeeds and re-serialising it round-trips, and every fact value it contains appears on a Verification_Page or in a Source_Record.

**Validates: Requirements 9.8, 9.9**

## Error Handling

### Build-time

- **Missing or unexpanded partial.** If the partials plugin cannot resolve a partial, or a `{{> ... }}` token or an unsubstituted page variable survives into `dist/`, the build smoke test fails the build with the offending file named. This turns a Vite-version incompatibility into an immediate, visible failure rather than a shipped broken page (Requirement 14.1).
- **Manifest and page mismatch.** If a page listed in the manifest has no source file, or a built page is missing from the manifest, or a required `PageRecord` field is empty, the build fails before the audits run. This keeps the nav, footer, sitemap and robots generators from emitting half-correct output.
- **Missing asset.** Vite warnings about missing assets fail the build (Requirement 14.1). Images referenced without `width`/`height`, or in a non-WebP/AVIF format, are reported by the image audit.
- **404 link exception.** The link and relative-link audits treat `404.html` specially: its internal links must be absolute `https://kuisytihar.com/...` so they work when GitHub Pages serves the page at an arbitrary depth. Root-absolute `/` and relative links on `404.html` are reported as errors, since relative links break at depth and root-absolute is banned elsewhere.

### Audit and CI

- **Any audit violation fails the run.** Each audit script exits non-zero with a human-readable report (the page, the element, the value) on the first class of violations found, and the CI build job stops before uploading the artifact, so a failing audit holds back the deploy (Requirements 5.8, 14.13).
- **Claim gate.** If a commit changes a page's claim set or a claim's text without a matching register change, the Claim_Register_Check fails and names the claim. Reaching `main` is additionally blocked only when the owner has enabled the branch-protection or ruleset status check (Architecture; Open Decisions).
- **Copy audit output.** The copy audit always prints exactly three counts (em dashes, banned words, placeholders). Non-zero on any count fails the run and lists the offending occurrences (Requirement 14.9).

### Runtime (in the browser)

- **JavaScript absent or failed.** The navigation is a visible list of links and the content is fully reachable without the script; the mobile-menu enhancement is layered on only after `main.js` runs (Requirements 6.10, 16.5).
- **Reduced motion or data saver.** When `prefers-reduced-motion: reduce` or a data-saver preference is set, transitions and animations are disabled and the hero shows its static poster instead of loading the video (Requirements 7.10, 8.7).
- **Mobile menu edge cases.** Escape closes the menu and returns focus to the toggle; activating a link closes the menu; the toggle's `aria-expanded` always matches the open state (Requirements 6.7 to 6.9).
- **Booking short link without JavaScript.** `book/index.html` falls back from `location.replace` to the `<meta http-equiv="refresh">` and then to a visible link, so the redirect degrades gracefully (Requirement 13.1).

### Post-release

- **Stale CDN cache.** Because production serves with `cache-control: max-age=600`, the post-release verifier does not trust a lone HTTP 200. It fetches each Core_Page, reads the `build-commit` meta marker, and if the marker does not yet equal the released commit SHA it retries with backoff until it matches or a timeout elapses, then reports per-page status for the Acceptance_Checklist (Requirements 15.9, 15.10).
- **Meta app page change.** If a Meta-related page (notably `privacy.html`) is removed or renamed, the release gate requires an Acceptance_Checklist entry recording the Meta dashboard update; absent that entry, the Rebuild_Branch stays unreleased (Requirements 12.6, 12.7).

## Testing Strategy

### Approach

Two layers, matched to what each requirement actually needs:

- **Property-based and unit tests (Vitest + fast-check)** cover the deterministic audit and validator library, where behaviour varies with input. This is the idiomatic stack for a Node and Vite project and is added as the repository's first test suite.
- **Integration and measurement tests** cover what needs a real browser or a whole-site view: the link scan over the real `dist/`, horizontal overflow at the five widths, console-error checks, keyboard and focus passes, Lighthouse category and metric thresholds, axe accessibility, asset-size budgets, and the live post-release verification. Several of these also feed the manual Acceptance_Checklist of Requirement 14.

Unit tests carry the concrete examples and edge cases (the 404 absolute-link exception, the `/consulting` extensionless URL, the `book/` directory redirect, the 25-versus-44 ad-account defect as a regression fixture). Property tests carry the universal rules. The two are complementary: unit tests pin known cases, property tests find unknown ones.

### Property-based testing

- **Library:** `fast-check` with `@fast-check/vitest` (`test.prop`). Each correctness property above maps to a single property test.
- **Iterations:** at least 100 runs per property (`numRuns: 100` or higher), the fast-check default or configured globally.
- **Tag:** each property test is tagged with a comment in the form `Feature: site-revamp, Property <number>: <property text>` so the test traces back to this document.
- **Generators:** synthetic HTML fragments (elements with chosen attributes), URL strings (relative, root-absolute, absolute-https, localhost, `javascript:`), manifest arrays, claim-and-register pairs, portfolio-entry sets (with and without permission records and with varied ad-account counts), colour-pair sets, and changelog date lists. Testing the pure detectors with generated inputs is where property testing earns its keep: it probes casing, whitespace, Unicode, skipped heading levels, orphan claims and blended totals that fixed fixtures miss.
- **Mapping:** Properties 1 to 26 above each become one property-based test. The whole-`dist/` scans (link check, copy audit, meta, sitemap, booking, portfolio, claim) run the same pure functions over the real build as integration assertions, so the properties and the live gate share one implementation.

### Integration and measurement tests

- **Link and structure scan:** run the audit library over the real `dist/` after the build; assert zero broken references, zero banned-copy counts, consistent sitemap and robots, single Booking_URL, reconciled portfolio counts, and valid JSON-LD.
- **Horizontal overflow:** load each page in a headless browser at 360, 390, 768, 1024 and 1280 CSS pixels; assert `scrollWidth <= clientWidth` (Requirements 6.2, 14.4).
- **Console errors and dead controls:** headless load at 390 and 1280; assert no console errors and that every control acts (Requirement 14.2).
- **Lighthouse CI:** `@lhci/cli` over `dist/` asserting Performance at least 90, Accessibility at least 95, Best Practices at least 95 and SEO at least 95 per Core_Page, and LCP at most 2.5 s, CLS at most 0.1 and TBT at most 200 ms on the home page (Requirements 7.13, 8.1, 8.2, 9.10, 14.7).
- **Accessibility:** axe-core pass per Core_Page plus a recorded keyboard-only pass through the home, `consulting.html` and `portfolio.html` pages for focus order and visibility (Requirements 7.3, 14.6).
- **Asset budgets:** measure gzipped CSS plus JS for the home entry (at most 150 KB) and first-viewport image bytes (at most 400 KB), and the Open Graph image (1200x630, at most 300 KB) (Requirements 8.3, 9.4).
- **Post-release verification:** against `https://kuisytihar.com`, assert HTTP 200 and a matching build marker on each Core_Page including `privacy.html`, recording results for the checklist (Requirements 12.5, 15.9, 15.10).
- **Build smoke:** `npm ci` then `npm run build` on Node 22 exits 0 with no missing-asset warnings and no unexpanded partial tokens, and `npm run preview` serves at a root path (Requirements 14.1, 16.4, 16.6).

### Acceptance checklist (Requirement 14)

The manual checklist records the evidence the automated layers cannot assert by themselves: per-page screenshots at 390, 768 and 1280; the overflow table; the click-through of every navigation link, the mobile-menu toggle, Escape and each CTA; the keyboard pass; the Lighthouse scores; the claim audit against the register; the three copy-audit counts; the slop audit against each AI_Slop_Pattern; and the home-page Open Graph preview. The Project_Guide lists the checklist and the exact commands that produce each piece of evidence (Requirement 14.12).

## Design Decisions and Rationale

1. **Vite with an HTML partials step, not Astro or Eleventy.** Smallest change that fixes the duplicated header and footer while keeping `base: './'`, the deploy workflow and the exact URLs. Matches the requirements' Open Decision 5 default; adds only the include mechanism the default left unstated.
2. **One page manifest drives nav, footer, sitemap, robots and the audits.** Removes the drift that let the header grow to ten links and the per-page markup diverge. A navigation change is one edit (Requirement 16.2).
3. **A pure-function audit library gated in CI.** The rules a human cannot reliably eyeball across eleven pages (dead links, root-absolute links, em dashes, banned words, placeholders, unregistered claims, booking-URL drift, meta and Open Graph completeness, sitemap and robots agreement, portfolio count reconciliation) are machine-checked and block the deploy. This is also the part property testing fits.
4. **Claims are marked in HTML with `data-claim` and reconciled against a register.** Makes Requirement 3.6 mechanically enforceable. The in-repo check holds back the deploy; truly blocking a push to `main` needs an owner-enabled branch protection or ruleset, stated plainly as a required setting.
5. **A build-commit meta marker, checked live after release.** An HTTP 200 cannot tell a fresh build from a cached old one behind the `max-age=600` CDN; the marker can.
6. **Direction-Selection Checkpoint.** Everything taste-independent is built first; the owner then supplies at least three references, picks among two or three style tiles, and only then is the identity rolled out. This unblocks the work without pre-empting the owner's taste.
7. **Frozen utility pages are made self-contained.** `start-here.html` is snapshotted off the shared tokens so replacing `style.css` cannot silently break it; `oauth-callback.html` is already standalone.
8. **Guide files are rewritten, not just edited.** `DESIGN.md`, `CONTENT-GUIDE.md`, `CLAUDE.md` and `README.md` are replaced so a later session cannot restore the Declaration Sheet look from stale instructions; `RESEARCH.md` is kept and marked superseded where the Design_Brief replaces its conclusions. Previous versions remain in git history (Requirements 15.11 to 15.13).

## Open Decisions for the Owner

The design proceeds on the requirements' conservative defaults and does not block on these, except where a hard gate is noted.

1. **Visual references (Requirement 1.2).** None chosen yet. Needed at the Direction-Selection Checkpoint: at least three references with a like/dislike note and any palette or font preference. Blocks only the final rollout, not Phase 0.
2. **Brand-lock conflict.** The owner's knowledge base records the Declaration Sheet identity and the tagline "Diukur, bukan diagak." as locked until 2027-01-16. This rebuild supersedes that. Confirm the supersede so later sessions do not treat the lock as current.
3. **GitHub setting for the claim gate (required for Requirement 3.6).** To block a non-compliant commit from reaching `main`, the owner enables branch protection or a ruleset on `main` requiring a pull request and the Claim_Register_Check status check. Without it, CI can only fail the run and hold the deploy. This is the one owner action the in-repo work cannot cover.
4. **`start-here.html`:** freeze self-contained (default) or retire (Open Decision 6). Confirm.
5. **`oauth-callback.html`** still in use (Requirement 13.2)? Default keep unchanged.
6. **`blog/youtube-hype/index.html`:** keep as a content page under the shared templates and audits (default) or archive. It is outside the requirements' page taxonomy.
7. **Hero video and image assets.** Record keep, replace or archive for each: `public/hero-lead-path.mp4` and `public/hero-lead-path-poster.jpg` (default: archive the current Declaration Sheet footage, use a static authored hero to hit the performance budget, revisit video after the direction is chosen), `public/og-image.jpg` (default: keep as interim, it is correct at 1200x630 and 72 KB, plan an on-identity replacement), `public/og-image.png` (default: archive, it is 1200x628 and a Declaration Sheet artifact), `img/plate-*.webp` (default: decide at the checkpoint), and `variants/` and `.backups/` (default: archive on disk, out of commits).
8. **Language per page (Open Decision 1).** Default kept: BM for home, portfolio and consulting; English for the verification pages and privacy; 404 in BM.
9. **Named brands in the portfolio (Open Decision 4).** Default: Anonymized_Entry only, no named brands, no ad account IDs, no personal names, no Result_Figures, until a Permission_Record exists for each.
10. **Analytics (Open Decision 8).** Default: none. Any counter needs owner approval and a Project_Guide record.
11. **Branch and preview (Open Decision 9).** Default: a `site-revamp` branch, previewed locally with `npm run preview`; pull requests into `main` so the claim gate can run pre-merge.

## Requirements Coverage

| Requirement | Addressed by |
|---|---|
| 1 New visual identity, no slop | Direction-Selection Checkpoint, tokens structure, Design_Brief, Properties 13, 14, 15, 18; slop audit in checklist |
| 2 Copy rewritten | Copy system, Content_Guide, Properties 1, 16, 17 |
| 3 Claim integrity | Claim register, `data-claim` marking, Claim_Register_Check, Properties 19, 20; owner branch-protection setting |
| 4 IA and single conversion path | Page manifest, templates, Properties 5, 8, 11; first-viewport in overflow/screenshot harness |
| 5 Navigation and link integrity | Audit library, Properties 2, 3, 4, 6, 7 |
| 6 Mobile-first responsive | Mobile-first tokens and grid, menu script, Property 9 (viewport); overflow and tap-target harnesses |
| 7 Accessibility AA | Document-structure, image/table, contrast Properties 11, 12, 13; axe and Lighthouse; reduced-motion handling |
| 8 Performance | Budgets, image rules, video deferral, Properties 12, 14; Lighthouse and asset-budget tests |
| 9 SEO and structured data | Head-metadata, sitemap/robots, JSON-LD Properties 9, 10, 26; Lighthouse SEO |
| 10 Portfolio, no unrecorded data | Portfolio model and template, Properties 21, 22, 23 |
| 11 Verification pages | Document template, Property 24; exact-fact examples |
| 12 Privacy and Meta continuity | Exact URL preserved, required sections, Property 25; baseline diff and Meta dashboard gate |
| 13 Utility pages and platform | book/oauth/start-here preservation, Property 25; config and live 404 checks |
| 14 Functionality and checklist | Audit gate plus the manual Acceptance_Checklist and its commands in the Project_Guide |
| 15 Safe rebuild process | Rebuild branch, no-delete-without-approval, asset decisions, gitignore, post-release verifier, rewritten guides |
| 16 Technology approach | Vite plus partials decision, manifest single source, minimal JS, `npm ci` on Node 22, relative base, Property 3 |
