# Requirements Document

## Introduction

kuisytihar.com is the live site of Kuisytihar Digital Hub (KDH), a Malaysian solo digital marketing operator offering Paid Lead Generation, Threads Account Management and Growth Audit & Consultation. The Owner reports four problems with the current site: the visual design is ugly, the copy is bad, the UI and UX are worse, it looks like AI slop, and parts of it do not work.

This feature is a complete rebuild of the site as a portfolio and credibility site whose single job is to convert visitors into booked 30 minute review calls. It supersedes the spec `.kiro/specs/portfolio-website`, which is left unmodified. The old visual identity ("Declaration Sheet") and the old guides (`DESIGN.md`, `CLAUDE.md`, `CONTENT-GUIDE.md`, `RESEARCH.md`) were written for the old design and are replaced or rewritten by this feature.

State of the repository found during review:

- The Vite 7 build in `vite.config.js` has ten HTML entries: `index.html`, `about.html`, `facts.html`, `changelog.html`, `consulting.html`, `book/index.html`, `start-here.html`, `privacy.html`, `oauth-callback.html` and `portfolio.html`. `README.md` documents only six of them. `start-here.html` and `oauth-callback.html` are not documented in `README.md`.
- `base` is `./`. Deployment is `.github/workflows/deploy-pages.yml` on push to `main` (Node 22, `npm ci`, `npm run build`, upload of `dist/`). `public/CNAME` holds the custom domain.
- `public/robots.txt` disallows `/book/`. `public/sitemap.xml` lists the indexed pages.
- `portfolio.html` publishes revenue and ROAS figures, third-party brand names, Meta ad account IDs and personal names with no recorded permission, and its counts disagree (25 versus 44 ad accounts).
- Uncommitted work exists: modified `public/hero-lead-path-poster.jpg` and `public/hero-lead-path.mp4`, untracked `public/og-image.png`, and the untracked `variants/` directory of design experiments. Backups sit in `.backups/`.

The requirements below turn the four problems into measurable outcomes and list the business and platform constraints that must survive the rebuild. Open decisions for the Owner are listed at the end. Each requirement assumes the conservative default for those decisions.

## Glossary

- **KDH**: Kuisytihar Digital Hub, the business operated by the Owner.
- **Owner**: Akmal, the sole operator and the only person who approves published claims, visuals and deployments.
- **Site**: The static website served at `https://kuisytihar.com`, built by Vite from the repository into `dist/`.
- **Page**: One HTML entry of the Site that a visitor can request by URL.
- **Core_Pages**: The Pages `index.html` (home), `portfolio.html` (work), `consulting.html` (booking), `about.html`, `facts.html`, `changelog.html`, `privacy.html` and `404.html`.
- **Verification_Pages**: The Pages `about.html`, `facts.html` and `changelog.html`.
- **Utility_Pages**: The Pages `start-here.html` and `oauth-callback.html`, plus the short link `book/index.html`.
- **Header**: The shared site header with the logo link, Navigation and the booking button.
- **Footer**: The shared site footer present on every Core_Page.
- **Navigation**: The set of links in the Header and Footer, including the mobile menu.
- **Mobile_Menu**: The collapsible Navigation shown at viewport widths below the desktop breakpoint.
- **Booking_URL**: `https://calendar.app.google/xdUFWLS56EgWv47c6`, the Google Calendar appointment schedule "Semak funnel · 30 minit".
- **Primary_CTA**: The single call to action on a Page that leads to the Booking_URL, directly or through `consulting.html`.
- **Business_Email**: `akmal@kuisytihar.com`.
- **Visual_Identity**: The palette, typography, layout system, imagery and motion rules that define how the Site looks.
- **Design_Brief**: The rewritten `DESIGN.md` that defines the new Visual_Identity, its references and its slop-free rules.
- **Content_Guide**: The rewritten `CONTENT-GUIDE.md` that defines voice, allowed claims and the process for adding a Portfolio_Entry.
- **Project_Guide**: The rewritten `CLAUDE.md` that holds working rules for agents and the Acceptance_Checklist.
- **AI_Slop_Pattern**: Any item on the banned list in Requirement 1: gradient washes, glow or blur effects, glassmorphism, bento grids, rows of identical icon cards, stock imagery, template hero sections and filler copy.
- **Filler_Copy**: Any sentence that can be removed without changing what the visitor learns, or that can be pasted onto another business Site unchanged.
- **Claim**: Any statement of fact on a Page about KDH, its services, its history, its clients or its results.
- **Source_Record**: A file stored in the repository, outside `dist/` and outside `public/`, that names the source document or system, the date and the person who confirmed a Claim.
- **Result_Figure**: A published number describing an outcome, such as revenue, ROAS, purchases, leads or conversion rate.
- **Third_Party_Identifier**: A client or brand name, a Meta ad account ID, a campaign name containing a brand, or a personal name that is not the Owner.
- **Permission_Record**: A Source_Record in which a brand or account owner confirms that KDH may publish a named result or Third_Party_Identifier.
- **Portfolio_Entry**: One block on `portfolio.html` describing a real internal system or piece of work.
- **Anonymized_Entry**: A Portfolio_Entry that shows a business category and the work performed with no Third_Party_Identifier and no Result_Figure.
- **Meta_Apps**: The Meta apps built by KDH whose data handling is described in `privacy.html` and reviewed by Meta.
- **Build**: The command `npm run build`.
- **Rebuild_Branch**: The git branch on which the revamp is built, separate from `main`.
- **Acceptance_Checklist**: The checklist in Requirement 14 and its recorded evidence.
- **Claim_Register_Check**: An automated continuous integration (CI) check in the repository that compares, for each commit, the Claims added or changed on the Pages with the changes to the claim register file of Requirement 3.4 in that commit.
- **Lighthouse_Run**: A Lighthouse audit of the built Site served from `dist/` with mobile emulation and default throttling.

## Requirements

### Requirement 1: New visual identity free of AI slop

**User Story:** As a Malaysian SME owner, I want the Site to look designed by a person with a point of view, so that I trust the operator behind it.

#### Acceptance Criteria

1. THE Design_Brief SHALL define a new Visual_Identity that differs from the Declaration Sheet identity in palette, type pairing, layout system and motif.
2. THE Design_Brief SHALL record at least three visual references chosen with the Owner, with a one-line note on what is taken from each.
3. THE Design_Brief SHALL state the palette as named hex values, the type stacks with their fallbacks, a spacing scale and a layout grid, and each Page SHALL use only those values through CSS custom properties.
4. THE Design_Brief SHALL list each AI_Slop_Pattern as a banned item with a visible-in-review test, and the Site SHALL contain none of them.
5. THE Site SHALL use no gradient wash, glow, blurred orb, glassmorphism panel or bento grid.
6. THE Site SHALL use no row of three or more identical icon cards and no stock photograph.
7. THE Site SHALL use no Filler_Copy, and each section on a Core_Page SHALL carry a heading that states a specific point.
8. THE Site SHALL use at least two different section layouts on each Core_Page that has four or more sections.
9. WHERE the Site shows an image or video, THE Site SHALL show only an authored image that depicts real KDH work or a real KDH system, and SHALL NOT show a fabricated client, a fabricated result or a fabricated person.
10. WHEN the Owner reviews the finished home page at 1280 and 390 CSS pixel widths, THE Owner SHALL record in the Acceptance_Checklist whether each AI_Slop_Pattern is absent.
11. WHERE the Site uses web fonts rather than system font stacks only, THE Site SHALL load no more than two web font files in total.
12. THE Site SHALL declare `font-display: swap` for each web font file that the Site loads.

### Requirement 2: Copy rewritten from scratch

**User Story:** As a Malaysian SME owner, I want to read plain, specific sentences in the way I talk, so that I understand what KDH does and what happens when I book.

#### Acceptance Criteria

1. THE Site SHALL contain copy written new for this feature, and no sentence from the previous `index.html`, `portfolio.html` or `consulting.html` SHALL be kept unless the Owner approves that sentence in writing.
2. THE Content_Guide SHALL define the voice: first-person singular ("saya"), short specific sentences, natural BM-English code-switching for familiar marketing terms, and a statement of what happens next at each decision point.
3. THE Core_Pages other than the Verification_Pages and `privacy.html` SHALL be written in BM with English limited to established marketing terms.
4. THE Site SHALL NOT contain an em dash in visible copy.
5. THE Site SHALL NOT contain the words or phrases seamless, cutting-edge, revolutionary, unlock, elevate, empower, game-changing, solusi, synergy or "one-stop".
6. THE Site SHALL describe KDH as a solo operation and SHALL NOT imply a team.
7. THE Site SHALL use one register throughout, "saya" for the operator, and SHALL NOT mix "aku" or "kau" with "saya".
8. WHEN a Page uses an abbreviation or internal shorthand, THE Page SHALL spell it out or explain it in plain words at first use.
9. THE Site SHALL keep the average sentence length in BM copy at or below 20 words, and SHALL keep body line length near 66 characters.
10. FOR ALL service descriptions, THE Site SHALL state who the service is for, what saya do, what the visitor provides, what the visitor receives and what happens next.
11. THE Site SHALL contain no placeholder text such as "lorem", "TODO", "coming soon" or "xxx".

### Requirement 3: Claim integrity and sourcing

**User Story:** As the Owner, I want every statement on the Site to be true and provable, so that no visitor, client or reviewer can catch KDH in an unsupported claim.

#### Acceptance Criteria

1. THE Site SHALL publish a Claim only WHERE a Source_Record exists for that Claim.
2. THE Site SHALL NOT publish an invented testimonial, customer logo, client count, price, guarantee, availability count, certification, partner status, award or Result_Figure.
3. THE Site SHALL NOT publish a comparative or superlative statement about other operators.
4. THE repository SHALL contain a claim register file that lists each Claim published on the Core_Pages with its Page, its Source_Record and its confirmation date.
5. WHEN a Claim is added to or changed on a Page, THE Owner SHALL update the claim register in the same commit.
6. IF a commit adds or changes a Claim on a Page and leaves the claim register unchanged in that commit, THEN THE Claim_Register_Check SHALL block that commit from reaching `main`.
7. IF a Claim has no Source_Record, THEN THE Site SHALL omit that Claim.
8. THE Source_Record files SHALL be stored outside `dist/` and outside `public/`, and the Build output SHALL contain none of them.

### Requirement 4: Information architecture and single conversion path

**User Story:** As a visitor, I want to know within seconds what KDH does, whether it fits me and how to book, so that I can decide without hunting.

#### Acceptance Criteria

1. THE Site SHALL present one Primary_CTA, labelled with the same wording on every Page, that leads to the Booking_URL either directly or through `consulting.html`.
2. THE home page SHALL state, in the first viewport at 390 and 1280 CSS pixels, who KDH is for, what KDH does and the Primary_CTA.
3. THE home page SHALL order its content as: positioning, the three services, selected work, how a call proceeds, fit check, booking.
4. THE Header SHALL contain the logo link to `index.html`, no more than five Navigation links, and the Primary_CTA.
5. THE Footer SHALL contain links to each Core_Page except `404.html`, the Business_Email and a link to the Booking_URL.
6. THE Site SHALL give each Page one purpose and one `h1`, and SHALL NOT repeat the same content block across Pages.
7. WHEN a visitor activates the Primary_CTA, THE Site SHALL open the Booking_URL, or SHALL open `consulting.html` which in turn links to the Booking_URL, in at most one intermediate step.
8. THE `consulting.html` Page SHALL state the session length (30 minutes), the weekday and hour window in the `Asia/Kuala_Lumpur` time zone, that the session runs on Google Meet, what the visitor prepares, what saya deliver at the end and what the session does not cover.
9. THE Site SHALL contain no secondary call to action that competes with the Primary_CTA, and any secondary contact link SHALL be limited to the Business_Email.
10. WHEN a visitor reaches a Page that does not exist, THE Site SHALL show `404.html` with a link to `index.html` and the Primary_CTA.

### Requirement 5: Navigation and link integrity

**User Story:** As a visitor, I want every link to take me somewhere real, so that I never hit a dead end.

#### Acceptance Criteria

1. THE Site SHALL give every Navigation link a destination that exists in the Build output.
2. THE Site SHALL give every in-page anchor link a target `id` that exists on the same Page.
3. THE Site SHALL use relative internal links, with no root-absolute `/path` value in an `href`, `src` or `srcset` and no hard-coded `localhost` URL.
4. WHEN a Page is the current Page, THE Navigation SHALL mark its link with `aria-current="page"`.
5. THE Site SHALL give every external link `rel="noopener"`, and SHALL give every link that opens a new tab an accessible name that says so.
6. THE Site SHALL contain no `href="#"`, no empty `href`, no `javascript:` link and no button without a working handler.
7. THE repository SHALL contain a link-check script that reads `dist/` after the Build, resolves every internal link, anchor, image and asset reference, and exits non-zero if any fails.
8. WHEN the Build runs, THE link-check script SHALL report zero broken internal references.

### Requirement 6: Mobile-first responsive layout

**User Story:** As a visitor on a phone, I want the Site to be comfortable to read and tap, so that I can book from my phone.

#### Acceptance Criteria

1. THE Site SHALL define base styles for narrow viewports first and add wider layouts through `min-width` media queries.
2. WHEN the viewport width is 360, 390, 768, 1024 or 1280 CSS pixels, THE Site SHALL produce zero page-level horizontal overflow on every Page.
3. WHEN a table or code block is wider than its container, THE Site SHALL scroll it within its own container.
4. THE Site SHALL give each tap target a size of at least 44 by 44 CSS pixels at viewport widths below 768 CSS pixels.
5. THE Site SHALL set a `viewport` meta tag with `width=device-width, initial-scale=1`, and SHALL NOT disable user zoom.
6. WHEN the visitor changes text size to 200 percent, THE Site SHALL keep all content reachable without loss of function.
7. THE Mobile_Menu SHALL open and close through one toggle button that sets `aria-expanded` to match its state.
8. WHEN the Mobile_Menu is open and the visitor presses Escape, THE Mobile_Menu SHALL close and return focus to the toggle button.
9. WHEN the visitor activates a link inside the Mobile_Menu, THE Mobile_Menu SHALL close.
10. IF JavaScript fails to load, THEN THE Navigation SHALL remain fully reachable as a visible list of links.

### Requirement 7: Accessibility to WCAG 2.2 AA

**User Story:** As a visitor using a keyboard, a screen reader or reduced motion settings, I want to use every part of the Site, so that I can reach and book a call.

#### Acceptance Criteria

1. THE Site SHALL meet WCAG 2.2 level AA contrast: 4.5 to 1 for body text, 3 to 1 for large text, and 3 to 1 for UI components and focus indicators.
2. THE Design_Brief SHALL include a table of every foreground and background colour pair used with its measured contrast ratio.
3. WHEN a visitor navigates by keyboard, THE Site SHALL show a visible focus indicator on every link, button, form control and `summary` element, and SHALL keep the focused element unobscured by sticky content.
4. THE Site SHALL provide a skip link as the first focusable element on each Page, and its target `#main` SHALL exist.
5. THE Site SHALL give each Page a `lang` attribute (`ms` or `en`), and SHALL set `lang` on any block in the other language longer than one sentence.
6. THE Site SHALL give each Page landmarks `header`, `nav`, `main` and `footer`, one `h1` and a heading order without skipped levels.
7. THE Site SHALL give every informative image a descriptive `alt` attribute, and SHALL give every decorative image `alt=""`.
8. THE Site SHALL give every `table` a caption or `aria-label` and `scope` on its header cells.
9. THE Site SHALL give each link a name that makes sense out of context, and SHALL NOT use "click here" or "read more" as a sole link name.
10. WHILE the visitor has `prefers-reduced-motion: reduce` set, THE Site SHALL disable smooth scrolling, transitions and animations, and SHALL show a static poster in place of any video.
11. THE Site SHALL limit motion on the Core_Pages to hover, focus, menu state, anchor navigation and one optional authored hero motion piece.
12. THE Site SHALL NOT use colour as the only way to convey a state or meaning.
13. THE Lighthouse_Run SHALL report an Accessibility score of at least 95 on each Core_Page.

### Requirement 8: Performance

**User Story:** As a visitor on a mobile connection in Malaysia, I want pages to load fast, so that I do not leave before reading.

#### Acceptance Criteria

1. THE Lighthouse_Run SHALL report a Performance score of at least 90 on each Core_Page.
2. THE Lighthouse_Run SHALL report Largest Contentful Paint at or below 2.5 seconds, Cumulative Layout Shift at or below 0.1 and Total Blocking Time at or below 200 milliseconds on `index.html`.
3. THE Site SHALL ship the home page with no more than 150 KB of CSS and JavaScript combined after compression, and no more than 400 KB of images in the first viewport.
4. THE Site SHALL serve images in WebP or AVIF with `width` and `height` attributes, `srcset` for more than one display size, and `loading="lazy"` for images below the first viewport.
5. THE Site SHALL load no third-party script, tracker, tag manager or remote font on the Core_Pages unless the Owner approves it and the approval is recorded in the Project_Guide.
6. WHERE the home page includes a video, THE Site SHALL load the video file only after the first viewport has rendered, SHALL provide a poster image of 150 KB or less, and SHALL provide no autoplay audio.
7. IF the visitor has set a data-saver preference or `prefers-reduced-motion: reduce`, THEN THE Site SHALL show the poster image instead of loading the video.

### Requirement 9: SEO, social sharing and structured data

**User Story:** As the Owner, I want search engines and link previews to describe KDH accurately, so that the right people find and trust the Site.

#### Acceptance Criteria

1. THE Site SHALL give each Core_Page a unique `title` of 60 characters or fewer and a unique meta description of 160 characters or fewer.
2. THE Site SHALL give each Core_Page a `canonical` link with the absolute `https://kuisytihar.com/` URL of that Page.
3. THE Site SHALL give each Core_Page Open Graph tags `og:title`, `og:description`, `og:type`, `og:url` and `og:image`, and `twitter:card`.
4. THE Site SHALL provide an Open Graph image of 1200 by 630 pixels, 300 KB or smaller, at `public/og-image.jpg` or `public/og-image.png`, that carries no fabricated claim.
5. THE Site SHALL list every indexable Core_Page in `public/sitemap.xml` with a `lastmod` equal to the date of that Page's last content change, and SHALL omit `404.html`, `book/`, `start-here.html` and `oauth-callback.html`.
6. THE `public/robots.txt` SHALL allow crawling of the Core_Pages, SHALL disallow `/book/`, and SHALL reference `https://kuisytihar.com/sitemap.xml`.
7. THE Site SHALL give `book/index.html`, `404.html`, `start-here.html` and `oauth-callback.html` a `noindex` robots meta tag.
8. THE Verification_Pages SHALL carry `Organization`, `AboutPage` and `WebPage` JSON-LD respectively as in the current Site, and each JSON-LD block SHALL parse as valid JSON.
9. THE JSON-LD on every Page SHALL contain only facts that appear in the Verification_Pages or in a Source_Record.
10. THE Lighthouse_Run SHALL report an SEO score of at least 95 on each Core_Page.
11. THE Site SHALL provide a favicon and a `theme-color` meta tag that match the Visual_Identity.

### Requirement 10: Portfolio of real work with no unrecorded third-party data

**User Story:** As a prospective client, I want to see real examples of how KDH works, so that I can judge fit, and as the Owner, I want no client data published without permission.

#### Acceptance Criteria

1. THE `portfolio.html` Page SHALL present only real internal systems and real work performed by KDH.
2. THE `portfolio.html` Page SHALL present each Portfolio_Entry with a business category, the problem or context, the work performed, the decision logic applied and a redacted screenshot or diagram.
3. THE `portfolio.html` Page SHALL NOT publish a Third_Party_Identifier WHERE no Permission_Record exists for that identifier.
4. THE `portfolio.html` Page SHALL NOT publish a Result_Figure WHERE no Permission_Record and no Source_Record exist for that figure.
5. THE `portfolio.html` Page SHALL NOT publish a Meta ad account ID, a token, an API response body or a name of internal tooling.
6. IF a Portfolio_Entry lacks a Permission_Record, THEN THE `portfolio.html` Page SHALL present it as an Anonymized_Entry.
7. WHERE a Result_Figure is published, THE `portfolio.html` Page SHALL show next to it the source system, the extraction date and the time window, and SHALL show losses with the same prominence as gains.
8. THE `portfolio.html` Page SHALL NOT publish a headline total that blends Result_Figures from Portfolio_Entries lacking a Permission_Record.
9. WHERE the `portfolio.html` Page shows an ad account count, THE `portfolio.html` Page SHALL show one ad account count that equals the sum of the ad accounts in all Portfolio_Entries, Anonymized_Entries and Portfolio_Entries with a Permission_Record alike.
10. THE `portfolio.html` Page SHALL omit a table or `details` control for a Portfolio_Entry that has no rows to show.
11. THE `portfolio.html` Page SHALL state the order of the Portfolio_Entry list.
12. THE Content_Guide SHALL document the steps to add a Portfolio_Entry, including the Permission_Record check.
13. THE repository SHALL keep the previous `portfolio.html` in git history, and SHALL NOT keep its third-party data in the new Build output.

### Requirement 11: Verification pages stay sourced, English and machine-readable

**User Story:** As a crawler or an app reviewer, I want the business facts to be accurate and readable by machine, so that I can confirm KDH is a real registered business.

#### Acceptance Criteria

1. THE Verification_Pages SHALL remain in English with `lang="en"`.
2. THE Verification_Pages SHALL state these facts exactly: SSM certificate 202403000557 (JM0997416-U), SSM renewal receipt dated 25 September 2025, domain registered 16 March 2025, WordPress installed 5 August 2026, static build 16 September 2026.
3. THE Verification_Pages SHALL NOT receive a date, number or credential that is absent from a source document or public record.
4. THE `changelog.html` Page SHALL list dated entries newest first, and SHALL add a factual entry for the rebuild dated on its production release date.
5. THE `changelog.html` Page SHALL NOT repeat a Result_Figure that fails Requirement 10.
6. THE `about.html` Page SHALL state who runs KDH, that KDH is a solo operation, what KDH does and does not claim, and the contact route through the Business_Email.
7. THE `facts.html` Page SHALL present the facts in a table with a caption and header cells that carry `scope`.
8. WHEN the Verification_Pages are rebuilt, THE Verification_Pages SHALL use the shared Header, Footer and Visual_Identity, and SHALL keep the same URLs.

### Requirement 12: Privacy page and Meta app review continuity

**User Story:** As the Owner, I want Meta app review to keep passing, so that the Meta_Apps keep working.

#### Acceptance Criteria

1. THE Site SHALL serve the privacy policy at `https://kuisytihar.com/privacy.html`, with no change to that URL, no redirect and no login.
2. THE `privacy.html` Page SHALL describe what data the Meta_Apps collect, why they collect it, with whom it is shared, how long it is kept, how a person requests deletion and how to contact KDH.
3. THE `privacy.html` Page SHALL contain no less information about the Meta_Apps' data handling than the version on `main` at the start of this feature, and the Owner SHALL review any removal of a statement before release.
4. THE `privacy.html` Page SHALL remain in English and SHALL use the shared Header, Footer and Visual_Identity.
5. THE Build SHALL emit `dist/privacy.html`, and the file SHALL return HTTP status 200 when requested from the deployed Site.
6. IF the Owner removes or renames a Meta_Apps-related Page, THEN THE Owner SHALL record the Meta dashboard update in the Acceptance_Checklist before release.
7. IF the Owner removes or renames a Meta_Apps-related Page and the Acceptance_Checklist has no entry recording the Meta dashboard update, THEN THE Owner SHALL keep the whole Rebuild_Branch unreleased until that entry is recorded.

### Requirement 13: Utility pages, short link and platform behaviour

**User Story:** As the Owner, I want the booking short link, the Threads token flow and the platform setup to keep working, so that the rebuild breaks nothing operational.

#### Acceptance Criteria

1. THE Site SHALL keep `book/index.html` redirecting to the Booking_URL through `<meta http-equiv="refresh">` and `location.replace`, with a visible fallback link, a `noindex` tag and the `Disallow: /book/` line in `public/robots.txt`.
2. THE Site SHALL keep `oauth-callback.html` at its current URL and SHALL keep its behaviour unchanged, WHERE the Owner confirms it is still in use.
3. THE Site SHALL keep `start-here.html` at its current URL and SHALL keep its content unchanged, unless the Owner decides in the open decisions to retire it.
4. THE Build SHALL emit one `dist/*.html` file for each Page listed in `rollupOptions.input` of `vite.config.js`, and SHALL list every Core_Page and Utility_Page there.
5. THE Site SHALL keep `base: './'` in `vite.config.js` and SHALL keep `public/CNAME` unchanged.
6. THE repository SHALL keep `.github/workflows/deploy-pages.yml` publishing `dist/` to GitHub Pages on push to `main`, and SHALL NOT change the Cloudflare DNS records.
7. THE `404.html` Page SHALL be emitted at `dist/404.html` and SHALL load correctly when GitHub Pages serves it for a missing path at any depth.
8. THE Site SHALL keep the Booking_URL and the Business_Email identical on every Page where they appear.
9. IF the Owner changes the Booking_URL, THEN THE Owner SHALL update the Booking_URL on every Page that references the Booking_URL and in each JSON-LD `potentialAction` together in a single release, so that every release of the Site carries one Booking_URL value across all Pages and JSON-LD.

### Requirement 14: Functionality and acceptance checklist

**User Story:** As the Owner, I want proof that the new Site works, so that I can release it with confidence.

#### Acceptance Criteria

1. THE Build SHALL complete with exit code 0 and with zero warnings about missing assets.
2. THE Site SHALL contain zero dead links, zero dead controls and zero console errors on each Core_Page at 390 and 1280 CSS pixel widths.
3. THE Acceptance_Checklist SHALL record, for each Core_Page, a screenshot at 390, 768 and 1280 CSS pixel widths.
4. THE Acceptance_Checklist SHALL record, for each Core_Page, the measured horizontal overflow at 360, 390, 768, 1024 and 1280 CSS pixel widths, each equal to zero.
5. THE Acceptance_Checklist SHALL record a click-through of every Navigation link, the Mobile_Menu toggle, the Escape key and each CTA, with the destination reached.
6. THE Acceptance_Checklist SHALL record a keyboard-only pass through the home page, `consulting.html` and `portfolio.html`, showing focus order and focus visibility.
7. THE Acceptance_Checklist SHALL record the Lighthouse_Run scores for Performance, Accessibility, Best Practices and SEO of each Core_Page, with Best Practices at or above 95.
8. THE Acceptance_Checklist SHALL record a claim audit that compares each Claim on the Core_Pages with the claim register.
9. THE Acceptance_Checklist SHALL record the copy audit as three counts of em dashes, banned words and placeholder text, each equal to zero, with the three counts as the only evidence the copy audit requires.
10. THE Acceptance_Checklist SHALL record a slop audit that checks each AI_Slop_Pattern.
11. THE Acceptance_Checklist SHALL record the Open Graph preview of the home page.
12. THE Project_Guide SHALL list the Acceptance_Checklist and the commands that produce its evidence.
13. WHEN any check fails, THE Owner SHALL fix the cause and rerun the full Acceptance_Checklist before release.

### Requirement 15: Safe rebuild process and asset handling

**User Story:** As the Owner, I want the live site to stay up and my files to stay safe while the rebuild happens, so that nothing is lost or broken.

#### Acceptance Criteria

1. THE rebuild SHALL proceed on the Rebuild_Branch, and no commit from the rebuild SHALL reach `main` until the Acceptance_Checklist passes and the Owner approves.
2. WHILE the Rebuild_Branch is unreleased, THE live Site SHALL continue to serve the pages built from `main`.
3. THE rebuild SHALL NOT delete any file from disk without the Owner's explicit approval of that file or directory, and SHALL retire old pages by removing them from `rollupOptions.input` and relying on git history.
4. THE rebuild SHALL treat the modified `public/hero-lead-path-poster.jpg` and `public/hero-lead-path.mp4`, the untracked `public/og-image.png` and the `variants/` directory as inputs, and SHALL record for each one a decision of keep, replace or archive that the Owner approves.
5. THE rebuild SHALL NOT commit `dist/`, `node_modules/` or `.backups/`.
6. THE rebuild SHALL NOT include any unrelated uncommitted change in its commits unless the Owner names it as part of this feature.
7. WHERE a preview of the Rebuild_Branch is needed, THE Owner SHALL view it through `npm run preview` or a locally served `dist/`, and SHALL NOT change DNS or `public/CNAME` for the preview.
8. WHEN the Owner approves release, THE Owner SHALL merge the Rebuild_Branch into `main`, and THE deploy workflow SHALL publish the Site.
9. WHEN the deploy workflow run that publishes the release has finished with success, THE Owner SHALL request each Core_Page, including `privacy.html`, from the live production URL `https://kuisytihar.com` rather than from a preview or staging environment.
10. THE Owner SHALL record in the Acceptance_Checklist the HTTP status of each request made under Requirement 15.9, each equal to 200.
11. THE rebuild SHALL replace `DESIGN.md`, `CONTENT-GUIDE.md`, `CLAUDE.md` and `README.md` with versions that describe the new Site, and SHALL keep the previous versions in git history.
12. THE new `README.md` SHALL list every Page in the Build with its language and purpose, including the Utility_Pages.
13. THE rebuild SHALL keep `RESEARCH.md` in the repository until the Owner approves its removal, and SHALL mark it as superseded if the Design_Brief replaces its conclusions.

### Requirement 16: Technology approach

**User Story:** As the Owner, I want a build setup that is easy to maintain by one person, so that I can update the Site without breaking it.

#### Acceptance Criteria

1. THE Site SHALL remain a static build deployed to GitHub Pages with no server-side runtime.
2. WHERE the Owner keeps hand-written HTML on Vite, THE repository SHALL provide a shared Header and Footer through one source that all Pages reuse, so that a Navigation change is made in one place.
3. WHERE the Owner chooses a lightweight framework such as Astro, THE Build SHALL output static HTML to `dist/`, SHALL preserve every URL in Requirement 12, 13 and 11, and SHALL keep the GitHub Actions workflow publishing `dist/`.
4. THE repository SHALL pin its dependencies in `package-lock.json` and SHALL build with `npm ci` and Node 22.
5. THE Site SHALL ship no client-side JavaScript on a Page beyond what the Mobile_Menu, an optional video and anchor behaviour need.
6. THE repository SHALL keep the existing relative-base build so that `npm run preview` works at a root path.

## Open Decisions for the Owner

Each requirement above assumes the conservative default shown in bold.

1. **Language per page.** Default: **BM for `index.html`, `portfolio.html` and `consulting.html`; English for `about.html`, `facts.html`, `changelog.html` and `privacy.html`; `404.html` in BM.** Alternative: English-first home page, or a language switch.
2. **Visual direction and references.** Default: **none chosen yet.** Requirement 1.2 needs at least three references. Name sites, posters, print work or brands whose look you like and dislike, plus any palette or font preference.
3. **Hero video.** Default: **keep the existing hero video only if it explains the lead path with real KDH material, loads after first paint and falls back to a poster.** Alternative: drop video for a static authored image to meet the performance targets.
4. **Named brands in the portfolio.** Default: **no named brands, no ad account IDs, no personal names and no Result_Figures; Anonymized_Entry only.** Alternative: name specific brands once the Permission_Record for each exists.
5. **Framework.** Default: **stay on hand-written HTML on Vite with a shared partial for Header and Footer.** Alternative: Astro, for components and layouts, at the cost of a migration and a new dependency.
6. **Utility pages.** Default: **keep `start-here.html` and `oauth-callback.html` unchanged and out of Navigation and the sitemap.** Confirm whether each is still in use.
7. **Disposition of existing assets.** Default: **keep `public/hero-lead-path-poster.jpg`, `public/hero-lead-path.mp4` and `public/og-image.png` until the new Visual_Identity decides their fate; archive `variants/` and `.backups/` unchanged on disk and out of commits.**
8. **Analytics.** Default: **no analytics or tracker.** Alternative: a privacy-friendly counter, which needs your approval and an update to the Project_Guide.
9. **Branch name and preview.** Default: **a branch named `site-revamp`, previewed locally with `npm run preview`.** Alternative: a separate GitHub Pages preview, which needs a second repository or workflow.
