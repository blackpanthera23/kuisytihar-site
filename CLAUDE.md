# Project guide for kuisytihar.com (interim)

Status: interim guide for the `site-revamp` rebuild. Task 25.1 of the spec finalizes this file as the Project_Guide, with the Acceptance_Checklist commands and the ruleset steps.

## Source of truth

The spec in `.kiro/specs/site-revamp/` is the source of truth for this rebuild:

- `requirements.md`: what the rebuilt site must do, and the open decisions for Akmal.
- `design.md`: how it is built (build tool, page manifest, partials, audits, design tokens, data models).
- `tasks.md`: the order of work and the conventions every task follows.

If this file, `DESIGN.md`, `CONTENT-GUIDE.md`, `README.md` or `RESEARCH.md` disagrees with the spec, the spec wins. Akmal's decisions are recorded in `acceptance/owner-decisions.md`. Read it before acting on anything marked [OWNER].

Before starting a task, read the Overview conventions at the top of `tasks.md`, the requirements the task cites, and the design sections it touches. Follow `CONTENT-GUIDE.md` for copy, claims and portfolio entries. Follow `DESIGN.md` for tokens, layout, components, motion and accessibility.

`README.md` still describes the old site and documents six of the ten build entries. Task 25.2 rewrites it.

## The Declaration Sheet is retired

The Declaration Sheet visual identity is retired on kuisytihar.com. Do not restore it, and do not follow older notes or commits that say to preserve it.

- Decision: task 2.1, recorded in `acceptance/owner-decisions.md` on 2026-11-29.
- Akmal's answer, verbatim: "Website only [Append a dated note to kdh-brand-v1.md, I'll update the brand file myself]".
- Scope: the rebuild supersedes the Declaration Sheet visual identity on kuisytihar.com only. Brand v1 in Akmal's knowledge base stays locked for Threads posts, video and the sentence bank until 2027-01-16. Do not apply site-revamp decisions to those.
- The new look is chosen at the Direction-Selection Checkpoint (task 20). Until then, `DESIGN.md` holds only the rules that do not depend on taste.

## The business

Kuisytihar Digital Hub (KDH) is a Malaysian solo digital marketing operator. Akmal runs it alone and is the only person who approves published claims, visuals and deployments. KDH offers five services: Paid Lead Generation (Meta and Google), TikTok Ads, Shopee Ads, Threads Account Management, and Growth Audit & Consultation. The site's single job is to turn a visitor into a booked 30 minute review call.

Pages in the build:

- BM: `index.html` (home), `portfolio.html` (work), `consulting.html` (booking, served at `/consulting`), `404.html` (from `public/404.html`).
- BM blog: `blog/index.html` and one page per article, built from the Markdown files in `content/blog/`. `CONTENT-GUIDE.md` says how to add one. Never edit `blog/<slug>/index.html` by hand; `npm run generate` writes it.
- BM tool: `semak.html` (served at `/semak`), a website check. Its answers come from the Cloudflare Worker in `workers/semak/`, at `semak.kuisytihar.com`. Merging a pull request does not deploy the Worker; `workers/semak/README.md` says how.
- BM gallery: `poster.html` (served at `/poster`), the posters in `content/poster.yaml`, by series. `CONTENT-GUIDE.md` says how to add one.
- English brand guideline: `branding.html` (served at `/branding`), brand 2.0. It wears its own look, from `branding/`, and does not use `src/`. Do not carry its look to another page, or the other way round, before Akmal says so.
- English, on purpose: `about.html`, `facts.html` and `changelog.html` (the Verification_Pages), and `privacy.html`. Do not translate them.
- Utility pages, kept working and out of the navigation and the sitemap: `book/index.html` (the `/book/` short link), `start-here.html` and `oauth-callback.html`. Task 10.1 asks Akmal whether each stays.

## Business constraints that survive the rebuild

- Booking_URL: `https://calendar.app.google/xdUFWLS56EgWv47c6`. One value on every page and in every JSON-LD `potentialAction`. From task 5.1 it lives in `site.manifest.js` as `BOOKING_URL`. Change it only there, in a single release.
- Business_Email: `akmal@kuisytihar.com`, identical wherever it appears. It is the only contact link besides the Primary_CTA.
- Primary_CTA label: "Tempah sesi 30 minit", identical on every page.
- `privacy.html` stays at `https://kuisytihar.com/privacy.html`. It is the Privacy Policy URL for Meta app review, and reviewers must fetch it without a login. No rename, no move, no redirect, no login. The build must emit `dist/privacy.html`. No statement is removed from it without Akmal's review (task 16.6).
- The Verification_Pages keep their URLs and their sourced facts. Current sources: SSM certificate 202403000557 (JM0997416-U), SSM renewal receipt dated 25 September 2025, domain registered 16 March 2025, WordPress installed 5 August 2026, static build 16 September 2026. State them exactly. Never add a date, number or credential that is not in a source document or public record. Never invent or round a date to look older.
- `/book/` keeps redirecting to the Booking_URL through `<meta http-equiv="refresh">` and `location.replace`, with a visible fallback link, `noindex`, and `Disallow: /book/` in `public/robots.txt`.
- All internal links are relative (`about.html`, `index.html#kerja`) so the build works at a domain root and at a subpath. Never introduce a root-absolute `/path` in an `href`, `src` or `srcset`, and never a `localhost` URL. The one exception is `public/404.html`: its internal links use absolute `https://kuisytihar.com/` URLs because GitHub Pages serves it at any depth.
- Keep `base: './'` in `vite.config.js`.
- Never change the Cloudflare DNS records or `public/CNAME`, including for a preview. Preview with `npm run preview` or a locally served `dist/`.
- `.github/workflows/deploy-pages.yml` keeps publishing `dist/` to GitHub Pages on push to `main`.
- No em dash (U+2014) in visible copy. Keep the guide files free of it too.
- No third-party script, tracker, tag manager or remote font on the Core_Pages unless Akmal approves it and the approval is recorded in this file. Approved origins so far: none. Analytics: none.

## Conventions for every task

From the Overview of `tasks.md`:

- [OWNER] marks an action only Akmal can take. Prepare what the action needs, record the decision in `acceptance/owner-decisions.md` with the date and Akmal's words, then stop and wait.
- No file is deleted without Akmal's explicit approval of that path. Prefer archiving: copy to `.backups/site-revamp-archive/` and verify the checksum, or move with `git mv`. "ok" or silence is not approval of a deletion.
- Never run `git reset`, `git checkout -- <file>`, `git restore` on uncommitted work, `git clean`, `git stash drop`, a force push, or a rebase of a pushed branch.
- Stage files by path, never `git add -A`. Never commit `dist/`, `node_modules/`, `.backups/`, `variants/`, other `.kiro/` content, or the uncommitted hero files and `public/og-image.png` before Akmal decides on them.
- Tracked files may be rewritten in place because git keeps the previous version. Untracked or uncommitted files are never overwritten without Akmal's approval of that file.
- Never change DNS or `public/CNAME`. Never run `deploy-pages.yml` by `workflow_dispatch` from `site-revamp`. Never weaken an audit to make CI pass.

The rebuild happens on the `site-revamp` branch. No commit from it reaches `main` until the Acceptance_Checklist passes and Akmal approves. The live site keeps serving `main` until then.

## Owner-only actions

Only Akmal can do these. The agent prepares, asks, records and waits.

- 2.1: confirm the brand-lock supersede. Done on 2026-11-29.
- 3.2: decide keep, replace or archive for each asset (the hero video and poster, `public/og-image.png`, `public/og-image.jpg`, `img/plate-*.webp`, `variants/`, `.backups/`).
- 10.1: say whether `oauth-callback.html` is still in use, and whether `start-here.html` stays frozen or is retired.
- 16.6: review every privacy statement that is removed or changed.
- 17.3: confirm or reject each claim, and approve in writing any reused sentence from the old pages.
- 20.1 and 20.3: supply at least three visual references, then pick one style tile.
- 24.1: decide whether to merge `feature/youtube-hype-bm` into `main`.
- 26.2: run the slop audit.
- 26.3: record the Meta dashboard update, only if a Meta_Apps page was removed or renamed.
- 28.2: enable branch protection or a ruleset on `main`.
- 28.4 and 29.2: merge the pull requests.
- Approve any file deletion, at any point.
- Give the go-ahead before any push of `site-revamp` (tasks 14.1 and 28.3).

## Open points to raise, not settle

- Property 8 says the Primary_CTA appears exactly once per page. If a page design needs it in more than one place, ask Akmal (task 8.4).
- `404.html` must carry `noindex`, so its Lighthouse SEO score cannot reach 95. Record it with that reason for Akmal (task 18.2).
- `start-here.html` keeps em dashes because Requirement 13.3 freezes its content (task 10.1).
- Whether the site may reuse brand v1 sentence-bank lines such as "Diukur, bukan diagak." is not decided. See `CONTENT-GUIDE.md`.

## Checks before reporting a task done

- `npm run build` exits 0.
- Run every check the task names. The test, generate, audit, claim and evidence commands arrive with tasks 4 to 18; use each one once it exists.
- Report the evidence: the commands run, their output and the file paths changed.
- The full Acceptance_Checklist is Requirement 14 in `requirements.md`. Task 25.1 adds the exact command for each evidence item here.
