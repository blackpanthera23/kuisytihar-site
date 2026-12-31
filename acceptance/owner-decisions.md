# Owner decisions: site-revamp

Purpose: this file records every [OWNER] decision in `.kiro/specs/site-revamp/tasks.md`, with the date and Akmal's own words, so later tasks and sessions can check what was decided before they act. New entries are appended; existing entries are not rewritten.

## 2026-11-29: task 2.1, Declaration Sheet brand lock

- **Task:** 2.1 [OWNER] Confirm that this rebuild supersedes the Declaration Sheet brand lock (Requirements 1.1 and 15.11).
- **Evidence shown to Akmal:**
  - The knowledge-base file `~/brainaline/layer-1-context/strategy/kdh-brand-v1.md` says brand v1 is locked until 16 Jan 2027 (line 3) and sets `locked_until: 2027-01-16` (line 12). Line 20 says the visual identity came from the Declaration Sheet in `DESIGN.md` and the tagline "Diukur, bukan diagak." came from brand v1.0. The file covers the visual identity, colours, fonts, voice, the sentence bank, and the post and video formats.
  - `CLAUDE.md` line 24 and `CONTENT-GUIDE.md` line 42 say "Preserve the Declaration Sheet identity". `DESIGN.md` line 11 names the Declaration Sheet concept.
- **Question asked:** "How far does the override reach?"
- **Akmal's answer, verbatim:** "Website only [Append a dated note to kdh-brand-v1.md, I'll update the brand file myself]"
- **Text of the "Website only" option:** "The rebuild overrides the visual identity on kuisytihar.com. Brand v1 stays locked for Threads posts, video and the sentence bank." Akmal ticked both sub-options, "Append a dated note to kdh-brand-v1.md" and "I'll update the brand file myself".
- **Interpretation (the agent's reading, not Akmal's words):** the agent appends one short dated note to the brand file now. Akmal makes any fuller update to the brand file himself later.
- **Scope:** the rebuild supersedes the visual identity (the Declaration Sheet) on kuisytihar.com only. Brand v1 stays locked for Threads posts, video and the sentence bank until 2027-01-16.
- **Action taken:** on 2026-11-29 the agent appended a dated note (section 17) to the end of `kdh-brand-v1.md`. No existing line changed, including the front matter and `locked_until`. The file was backed up first to `.backups/brand-v1-backup-20261129_091710/kdh-brand-v1.md` (git-ignored), SHA-256 `c3a08ac8bed4b8485d91652f7adbd6d5ea3688031cca6913186e9711ad817e1c`. The change in `~/brainaline` is not committed; Akmal commits it.
- **Open point:** this answer covers the visual identity. It does not say whether the new site copy may reuse sentence-bank lines such as the tagline. The copy tasks follow Requirement 2 and ask Akmal if that comes up.
- **Unblocks:** task 2.2 (rewrite `CLAUDE.md`, `DESIGN.md` and `CONTENT-GUIDE.md` as interim guides and mark `RESEARCH.md` superseded).

## 2026-11-29: task 3.1, asset decision table

- **Task:** 3.1 Write the asset decision table (Requirement 15.4). Akmal fills in the decision column at task 3.2 [OWNER].
- **How it was measured:** on 2026-11-29, branch `site-revamp` at `bfa46f8`, with `git status --porcelain --ignored`, `stat -f %z`, `du -sh`, `sips` for images, `ffprobe` for the video and `shasum -a 256`. KB means 1,024 bytes. "Task 1 record" means `.backups/site-revamp-preflight-20261129_090127/checksums-before.txt`. "Where it is used" comes from `grep -n` of each file name across the tracked `*.html` files, `src/`, `public/` and `vite.config.js`. Design defaults come from `design.md` line 508 (Open Decision 7 in the design).

| Path | Git status | Size | SHA-256 | Where it is used | Design default | Owner decision |
|---|---|---|---|---|---|---|
| `public/hero-lead-path-poster.jpg` | `M`, modified, uncommitted | 99,331 bytes (97 KB), 1920x1080. On `main`: 103,703 bytes (101 KB), 1920x1080 | Working copy: `52f7a4b98b7b316f3fb4a64c581281e5dd539b6c9df7bf63495998e3fccff4c7` (task 1 record, unchanged today)<br>`main`: `77c90517a3dc455b73bbe399fac7f4d4a9a5e21b4ee5125eb6c1b3c7e97aade7` (computed 2026-11-29) | `index.html:128`, `poster` of the hero `<video>` | Archive the current Declaration Sheet footage, use a static authored hero to meet the performance budget, revisit video after the direction is chosen | Archive (task 3.2, 2026-11-29). The new home page starts with a static hero; video is revisited after the look is chosen. Move out of `public/` to `.backups/site-revamp-archive/` approved |
| `public/hero-lead-path.mp4` | `M`, modified, uncommitted | 95,504 bytes (93 KB), 1920x1080, 10 s. On `main`: 534,746 bytes (522 KB), 1920x1080, 10 s | Working copy: `c042079e40312a20e830f4c7db2e7c4b9890f85585a6797e19adf009468ce253` (task 1 record, unchanged today)<br>`main`: `406401b5031ba9ee4d8939ebcaec22be5b3e554f20b923c6ef3f186bcacc1f35` (computed 2026-11-29) | `index.html:128`, `src` of the hero `<video>` | Same as the poster: archive, static hero, revisit video later | Archive (task 3.2, 2026-11-29), as for the poster. Move out of `public/` to `.backups/site-revamp-archive/` approved |
| `public/og-image.png` | `??`, untracked | 112,397 bytes (110 KB), 1200x628 | `4622c1ba991b176251735ad1d67dada3e144e7a1bf635d222146fc09dbad46ce` (task 1 record, unchanged today). The record shows the same hash for a Declaration Sheet image inside `variants/` | No reference | Archive: it is 1200x628 and a Declaration Sheet artifact | Archive (task 3.2, 2026-11-29). Move out of `public/` to `.backups/site-revamp-archive/` approved |
| `public/og-image.jpg` | Tracked, unchanged | 73,776 bytes (72 KB), 1200x630 | `56c2942e8124ea51efe2d9ff794644a51bda01b59ba9069d4ffc2f2728d69ee3` (computed 2026-11-29) | `og:image` and `twitter:image` at lines 15 and 20 of `about.html`, `changelog.html`, `consulting.html`, `facts.html`, `index.html` and `privacy.html` | Keep as the interim image (correct at 1200x630 and 72 KB), plan an on-identity replacement | Keep for now, replace once the look is chosen (task 3.2, 2026-11-29) |
| `img/plate-*.webp` (4 files) | Tracked, unchanged | `plate-meja-1200.webp`: 38,000 bytes (37 KB), 1200x675<br>`plate-meja-2400.webp`: 92,130 bytes (90 KB), 2400x1350<br>`plate-sampul-1200.webp`: 40,030 bytes (39 KB), 1200x675<br>`plate-sampul-2400.webp`: 133,474 bytes (130 KB), 2400x1350 | `plate-meja-1200.webp`: `6ca581ebfde98b06f5c98cb2b691a1bc6a02b47704e95a32a8c2fb00def391a6`<br>`plate-meja-2400.webp`: `6b43b69c7f24c708b6b9aaf06a9fff7e2bd5d71c8018dbaccd689042d28de1b5`<br>`plate-sampul-1200.webp`: `f98c8ee2091a14db58aa8e9495038e499b2af254335f74d44c1451a71231ee9c`<br>`plate-sampul-2400.webp`: `094c8e09ba2bcd37b2f46529945cb963f1b7055fe1d1887d8d10851c52838e61`<br>(all computed 2026-11-29) | `index.html:122`, `src` and `srcset` of the meja pair<br>`index.html:406`, `src` and `srcset` of the sampul pair | Decide at the Direction-Selection Checkpoint (task 20) | Decide at task 20 (task 3.2, 2026-11-29) |
| `variants/` | `??`, untracked | 39 files, 42,433,497 bytes (`du -sh`: 41M) | Per-file values are in the task 1 record. All 39 files match it today and no file was added | No reference | Archive on disk, out of commits | Archive (task 3.2, 2026-11-29): leave on disk and add `variants/` to `.gitignore` |
| `.backups/` | `!!`, ignored (`.gitignore` line 2) | 20 files, 401,426 bytes (`du -sh`: 448K) | Not in the task 1 record, not hashed | No reference. It holds the task 1 preflight record, the task 2.1 brand-file backup and older backups dated 2026-10-08 | Archive on disk, out of commits | Leave as is (task 3.2, 2026-11-29) |

Differences between these measurements and the text of task 3.1:

- `img/plate-*.webp`: the task text says the old home and portfolio pages use these files. Only `index.html` references them (lines 122 and 406). `portfolio.html` has no reference.
- `.backups/`: besides the task 1 preflight record and the task 2.1 brand-file backup, it holds older backups dated 2026-10-08.
- `public/og-image.jpg`: 73,776 bytes is 72 KB, as the task text says. `du -sh` shows 76K because it counts disk blocks.
- `requirements.md` Open Decision 7 gives a different default for three rows: keep the hero video, the poster and `public/og-image.png` until the new visual identity decides their fate. The table follows `design.md`, which says archive. Task 3.2 settles it.

What each decision would mean (from task 3.3):

- `public/hero-lead-path-poster.jpg`: keep commits the modified poster on its own, and the `main` version stays in git history. Replace leaves it untouched until task 23.5. Archive copies it to `.backups/site-revamp-archive/`, checks the hash, then moves it out of `public/` with `git mv` once Akmal approves the path.
- `public/hero-lead-path.mp4`: keep commits the 95,504-byte modified video over the 534,746-byte `main` version on this branch. Replace leaves it untouched until task 23.5. Archive works as for the poster.
- `public/og-image.png`: keep commits it, although at 1200x628 it fails Requirement 9.4 (1200x630). Replace leaves it untouched until task 23.5. Archive copies it to `.backups/site-revamp-archive/`, checks the hash, then moves it out of `public/` with `mv` (it is untracked) once Akmal approves the path.
- `public/og-image.jpg`: keep changes nothing, and it stays the Open Graph image of six pages. Replace puts a new 1200x630 image of 300 KB or less at the same path at task 23.5, so the meta tags need no edit. Archive moves it out of `public/` with `git mv` after the archive copy, which leaves six pages pointing at a missing image until a replacement exists.
- `img/plate-*.webp`: keep leaves the four files tracked in `img/` for reuse. Replace, or decide at task 20, leaves them untouched until task 23.5. Archive copies them to `.backups/site-revamp-archive/`, checks the hashes, then moves them out of `img/` with `git mv` once Akmal approves the paths.
- `variants/`: keep would commit 41 MB of design experiments to the public repo, and `CLAUDE.md` line 60 lists `variants/` among the paths not to commit. Archive leaves it on disk and adds `variants/` to `.gitignore`. Replace does not apply to a folder of experiments.
- `.backups/`: it is already on disk and git-ignored, and it is where task 3.3 puts archive copies. Keep and archive both mean leaving it as it is, because Requirement 15.5 forbids committing it. Replace does not apply.

Removing any file from `public/` or from the project tree needs Akmal's explicit approval of that path (Requirement 15.3), whatever decision is recorded above. Task 3.1 moved, copied and deleted no asset.

## 2026-11-29: task 3.2, asset decisions

- **Task:** 3.2 [OWNER] Decide keep, replace or archive for each asset (Requirements 15.3 and 15.4).
- **What Akmal was shown:** the design defaults from the asset decision table committed at `e83fb8b`, and this meaning of "archive": a copy goes to `.backups/site-revamp-archive/` with a checksum check, then the file moves out of `public/` so it stops shipping. Nothing is deleted.
- **Akmal's answer, verbatim:** "Use the design defaults [Approve moving archived files out of public/]"
- **Text of the option he chose:** "Kiro applies the table above as written"
- **Text of the sub-option he ticked:** "Approve moving archived files out of public/: The hero video, its poster and og-image.png move to .backups/site-revamp-archive/. Without this, they are copied but stay in public/ until you approve."
- **Decisions:**
  - `public/hero-lead-path.mp4` and `public/hero-lead-path-poster.jpg`: archive. The new home page starts with a static hero; video is revisited after the look is chosen.
  - `public/og-image.png`: archive.
  - `public/og-image.jpg`: keep for now, replace once the look is chosen.
  - `img/plate-*.webp` (4 files): decide at task 20.
  - `variants/`: leave on disk and add `variants/` to `.gitignore`.
  - `.backups/`: leave as is.
- **Path approvals (Requirement 15.3):** Akmal approved moving exactly these three paths out of `public/` to `.backups/site-revamp-archive/`:
  - `public/hero-lead-path.mp4`
  - `public/hero-lead-path-poster.jpg`
  - `public/og-image.png`

  The approval covers no other path. It does not authorise deleting any file. Each move happens only after the archive copy passes its checksum check.
- **Conflict from task 3.1, settled:** `requirements.md` Open Decision 7 said to keep the hero video, its poster and `public/og-image.png` until the new visual identity decides their fate. `design.md` (line 508, Open Decision 7 in the design) said to archive them. Akmal chose the design defaults, so archive applies to all three.
- **For task 3.3 to handle:**
  - `public/hero-lead-path.mp4` and `public/hero-lead-path-poster.jpg` are tracked on `main` and have uncommitted working-tree edits. The archive copy must preserve the working-tree versions, which match the task 1 record: poster SHA-256 `52f7a4b98b7b316f3fb4a64c581281e5dd539b6c9df7bf63495998e3fccff4c7`, video SHA-256 `c042079e40312a20e830f4c7db2e7c4b9890f85585a6797e19adf009468ce253`. The committed `main` versions stay in git history.
  - `index.html:128` references both hero files (`src` and `poster` of the hero `<video>`). Moving them breaks the old home page's video until the new home page replaces it at task 15.1. Task 3.3 reports this and does not edit `index.html`.
- **Action taken:** the decision column of the asset decision table above was filled in. No asset was moved, copied, archived or deleted, and `.gitignore` was not edited.
- **Unblocks:** task 3.3 (carry out the decisions that do not wait for the visual direction).
- **Action taken, task 3.3 (2026-11-29):** the three approved files were moved with `mv -n` to `.backups/site-revamp-archive/public/` (git-ignored), keeping the working-tree versions. SHA-256 of each archived file was checked before and after the move against the task 1 record and matched: poster `52f7a4b9...ff4c7`, video `c042079e...ce253`, `og-image.png` `4622c1ba...46ce`. The list is in `.backups/site-revamp-archive/MANIFEST.txt`. Commit `24b25dc` records the removal of the two tracked hero files from `public/` and adds `variants/` to `.gitignore`. `public/og-image.jpg`, `img/plate-*.webp` and `.backups/` were left untouched. `index.html:128` still references both hero files, so the old home page video 404s on this branch until task 15.1 replaces the home page.

## 2026-11-30: task 10.1, utility pages

- **Task:** 10.1 [OWNER] Confirm the utility pages (Requirements 13.2 and 13.3).
- **What Akmal was shown:**
  - `oauth-callback.html`: 104 lines, added 2026-10-13 in commit `578db68`, title "Threads authorization callback", `noindex`. It is the page Meta redirects to after he approves the Threads app. If the Threads app's redirect URI in the Meta dashboard points at it, removing it breaks token refresh.
  - `start-here.html`: 813 lines, last changed 2026-10-27, brainaline operating notes, `noindex`. It depends on the old site stylesheet, so keeping it means freezing a self-contained copy of those styles.
- **Question asked:** "What should happen to each?"
- **Akmal's answer, verbatim:** "Keep both"
- **Text of the option he chose:** "Both pages stay at the same URLs, unchanged and hidden. start-here.html gets a frozen copy of the old styles so the rebuild can't break it."
- **Decisions:**
  - `start-here.html`: keep at its current URL with its content unchanged (Requirement 13.3). It is not retired.
  - `oauth-callback.html`: keep at its current URL with its behaviour unchanged (Requirement 13.2).
  - Both stay `noindex`, out of Navigation and out of `public/sitemap.xml`.
- **Not checked:** whether the Threads app's redirect URI in the Meta dashboard points at `oauth-callback.html`. Keeping the page unchanged makes that question moot for now. It matters again only if the page moves or is retired (see task 26.3).
- **Exemptions:** because Requirement 13.3 freezes its content, `start-here.html` is exempt from the copy audit and the nav audit. Measured on 2026-11-30 at `459318f`: the page has 29 em dashes, and its `<header>` holds the wordmark link plus ten legacy links (nine nav links and the `consulting.html` button). Its styles are already exempt from the style audit (`FROZEN_STYLE_FILES` in `audits/styles.js`). The material shown to Akmal did not mention the em dashes or the header; these exemptions follow from his decision to keep the page unchanged.
- **Consequence for task 10.2:** take the Keep branch. Make `start-here.html` self-contained by snapshotting what it uses from the legacy `src/style.css` and `src/main.js` into `src/legacy/`; its `<body>` stays byte-identical to `main`. Do not retire it or take it out of the build.
- **Consequence for task 10.4:** keep `oauth-callback.html` unchanged. Task 10.4 allows changing `href="/privacy.html"` (line 45) to `href="privacy.html"` only if Akmal confirmed the page is in use. He chose "unchanged" and did not confirm use, so the agent's reading is that the file stays byte-identical, line 45 included. It stays outside the partials.
- **Action taken:** this entry only. No page, the manifest or the build was edited.
## 2026-11-30: task 14.1, first push of `site-revamp`
- **Task:** 14.1 Add the audits to the deploy workflow and add a pull-request workflow (Requirements 3.6, 5.8, 13.6, 14.1, 15.2, 16.4). The task says to ask the owner before the first `git push -u origin site-revamp`.
- **What was asked:** approval for the first push of the `site-revamp` branch to `origin` (`blackpanthera23/kuisytihar-site`).
- **Akmal's answer, verbatim:** "Push now"
- **Text of the option he chose:** "Kiro runs git push -u origin site-revamp after committing the workflows, and CI starts running on the branch."
- **Decision:** push `site-revamp` with upstream tracking after the commit that adds `.github/workflows/checks.yml` and the audit steps in `.github/workflows/deploy-pages.yml`. No force push.
- **Why the push does not publish:** `deploy-pages.yml` runs only on a push to `main` and on `workflow_dispatch`, and task 14.1 leaves that trigger unchanged. A push to `site-revamp` runs `checks.yml` only, which has `contents: read` and no deploy step.
- **Expected CI result:** `build-and-audit` fails until the rebuilt pages replace the old ones, because the old pages violate the audits. No audit is weakened to make it pass.
- **Still open (design.md, Open Decision 3):** blocking a commit from reaching `main` needs a branch protection rule or ruleset on `main` that requires a pull request and the `claim-register-check` status check. This push does not change any GitHub setting.
## 2026-11-30: task 20.1, visual references
- **Task:** 20.1 [OWNER] Supply at least three visual references (Requirement 1.2).
- **Deviation:** no Phase 0 screenshots were sent. Akmal's hard rule `stack/no-new-browser-hardrule-20261030.md` (in `/Users/akmal/.hermes/references/`) forbids launching a browser on his Mac. Akmal directed that the directions be based on his reference library instead.
- **How the options were made:** the orchestrator read the site-revamp handoff note, ran `reflib query --json` with `--tag web-design`, `--tag landing-page` and `--tag design`, read `kdh/vibe-coded-tells.md` and the top results, and proposed three directions, each based on named references.
- **Question asked:** which directions to build as style tiles, with the statement that picking also accepts the named references as the "three or more references".
- **Akmal's answer, verbatim:** "All three: A, B and C"
- **References accepted (library paths relative to `/Users/akmal/.hermes/references/`, templates relative to the skills folder):**
  - A. "Sistem yang nampak": `popular-web-designs/templates/cal.md`; `design/karpathy-ai-the-united-states-as-a-strategy-game-map.md` (summary only).
  - B. "Majalah kerja": `popular-web-designs/templates/posthog.md`; `design/03-logo-identity.md`. `popular-web-designs/templates/claude.md` was rejected as too close to the retired Declaration Sheet.
  - C. "Papan tanda": `popular-web-designs/templates/wise.md`; `popular-web-designs/templates/cal.md`.
  - Checklist for every tile: `kdh/vibe-coded-tells.md` and the AI_Slop_Pattern table in `DESIGN.md`.
- **Decision:** task 20.2 builds three style tiles, one per direction. The take, avoid and risk notes for each are in `DESIGN.md` under "Direction-Selection Checkpoint: references for task 20.2".
- **Action taken:** this entry and the `DESIGN.md` section only. No tile, CSS or page was edited, and no browser was opened.
## 2026-11-30: task 20.3, style tile pick
- **Task:** 20.3 [OWNER] Pick one style tile (Requirements 1.1, 1.2).
- **What was asked:** Akmal viewed the three tiles (`styletiles/tile-a.html`, `styletiles/tile-b.html`, `styletiles/tile-c.html`) in his own browser and was asked to pick one, or reject all with notes. No browser was opened by the agent.
- **Akmal's answer, verbatim:** "B: Majalah kerja"
- **Text of the option he chose:** "Sage background, IBM Plex Sans, brick accent, a single readable column"
- **Decision:** direction B is the visual identity: `styletiles/tile-b.html` with `styletiles/tokens-b.css` and `styletiles/motif-b.css`. He asked for no changes. The palette, fonts and motif are recorded in `DESIGN.md` under "Chosen identity".
- **Asset decisions now due (not decided here):**
  - `img/plate-meja-1200.webp`, `img/plate-meja-2400.webp`, `img/plate-sampul-1200.webp`, `img/plate-sampul-2400.webp`: marked "Decide at task 20" at task 3.2. Still pending; Akmal will be asked at task 23.5 whether to keep, replace or archive them.
  - `public/og-image.jpg`: marked "Keep for now, replace once the look is chosen" at task 3.2. The look is now chosen, so task 23.2 applies.
- **Action taken:** this entry and the `DESIGN.md` note only. No CSS, token file or page was edited. Tasks from 21 onward may start once 20.3 is checked.
## 2026-11-30: task 16.6, privacy statement review
- **Task:** 16.6 [OWNER] Review every privacy statement the diff reports as removed or changed (Requirement 12.3).
- **What was shown:** the `npm run privacy:diff` result against `acceptance/privacy-baseline.md`: 68 baseline statements, 56 unchanged, 12 changed in punctuation only, 0 changed in wording, 0 missing. The 12 punctuation changes replace the em dash after a bold list label with a colon. The orchestrator also raised that `privacy.html` uses "we" about 23 times while `CONTENT-GUIDE.md` asks for "saya", and that switching would reword about 30 statements on the Meta-reviewed page.
- **Akmal's answer, verbatim:** "Approve, keep \"we\""
- **Text of the option he chose:** "Accept the 12 punctuation changes and leave the Meta-reviewed wording alone"
- **Approved statement ids (punctuation only):** P06, P08, P10, P12, P13, P14, P27, P28, P29, P32, P33, P34. No statement needs restoring.
- **Consequence:** `privacy.html` keeps "we". The copy audit's 23 "we" review warnings on that page are accepted by the owner. They are warnings, not failures, and the audit is not changed. `CONTENT-GUIDE.md` records the exception under "Voice".
- **Action taken:** this entry and one line in `CONTENT-GUIDE.md` only. `privacy.html` and other pages were not edited, and no browser was opened.
## 2026-11-30: Magnific illustrations (DESIGN.md "Images" exception)
- **Question asked:** may four generated illustrations be used under an exception to the "no stock or fabricated imagery" rule, and is the Magnific credit balance enough to make them.
- **Akmal's answers, verbatim:** "ok do both" (the exception in `DESIGN.md` "Images" and the credit check), "Generate all four", "Use all four".
- **Plan and credits:** Magnific Plus. Credits before generation: 43,762. Estimated cost 135 per image, 540 for four. No further generation after these four.
- **Creation ids and prompts** (the id is the suffix of the original file name; originals are git-ignored under `/Users/akmal/kuisytihar/.backups/magnific-20261130/`):
  - `bxeFPgB5Y2`, `hero-path-bxeFPgB5Y2.png` (2688x1520): "Flat risograph-style illustration of folded paper shapes forming a winding path that narrows from many small scraps into one clear channel, on a soft sage background #eeefe9, shapes in near-black #1e1f23 and one brick-red #a3401a strip marking the main route, visible print grain, generous empty space on the left, top-down view, no people, no text, no numbers, no screens, no logos."
  - `SyfsziuUb8`, `leadgen-envelope-SyfsziuUb8.png` (2048x1536): "Flat risograph illustration of several thin paper strips converging into a single folded envelope, sage background #eeefe9, near-black #1e1f23 strips, one brick-red #a3401a strip, print grain, centred composition, no people, no text, no numbers, no screens, no logos."
  - `xSIk34bjfW`, `threads-spool-xSIk34bjfW.png` (2048x1536): "Flat risograph illustration of one continuous thread looping into a neat woven knot on a wooden spool, sage background #eeefe9, near-black #1e1f23 thread with a brick-red #a3401a section, print grain, centred, no people, no text, no numbers, no screens, no logos."
  - `VXycuaPMMU`, `audit-map-VXycuaPMMU.png` (2048x1536): "Flat risograph illustration of a folded paper map with a simple magnifying glass resting on one fold, a brick-red #a3401a mark under the lens, sage background #eeefe9, near-black #1e1f23 lines, print grain, no people, no text, no numbers, no screens, no logos."
- **Files and placement** (WebP in `public/img/`, quality 78, metadata stripped, no PNG in `public/`):
  - `hero-path-800.webp`, `hero-path-1280.webp`, `hero-path-1920.webp`: home hero (`index.html`, `section.hero`).
  - `service-leadgen-480.webp`, `service-leadgen-800.webp`: paid lead generation block in `#servis`.
  - `service-threads-480.webp`, `service-threads-800.webp`: Threads account management block in `#servis`.
  - `service-audit-480.webp`, `service-audit-800.webp`: growth audit block in `#servis`.
- **Rules kept:** all four are decorative (`alt=""`), sit outside every `data-claim` element, and show no people, text, numbers, screens or logos. No claim text changed and no claim added.
- **Action taken:** images converted, placed and styled (`src/components.css`). No browser was opened and no Magnific tool was called in this step.

## 2026-11-30, style tile D from DECO CODE principles
- **Reference:** Akmal picked DECO CODE (https://decocode.cz/, a one-person design and engineering studio) from https://www.awwwards.com/websites/portfolio/. Only its principles are used: alternating full-width ink and paper planes, one lime band used once, huge display headlines on short lines, monospace labels, square corners, hairline rules, no cards, no shadows, restrained motion. No markup, text, logo or exact layout is copied.
- **Question and answer:** Akmal answered "Build tile D [Allow inline "01 / ..." section labels, Allow a little motion (reduced-motion safe), Keep the brick accent instead of orange]".
- **Read as:** (1) build tile D in `styletiles/` only; (2) inline labels such as "01 / Servis" above headings are allowed, and they are not the retired margin section numbers in `DESIGN.md`; (3) a little motion is allowed, and it is off under `prefers-reduced-motion: reduce`; (4) the accent stays brick `#a3401a`, not DECO's orange.
- **Files:** `styletiles/tile-d.html`, `styletiles/tokens-d.css`, `styletiles/motif-d.css`, `styletiles/contrast-d.md`, and two font files listed in `styletiles/fonts/SOURCES.md`.
- **Not decided:** tile D is not the site identity. Tile B stays the identity until Akmal picks. If he picks D, adopting it on the real site needs a change to the style audit's motion rule (`audits/styles.js`) and to `DESIGN.md` (palette, fonts, motif, the retired list wording on section labels). That work waits for his pick.
## 2026-12-01: Poliklinik Walid as a named case study
- **Questions asked and Akmal's answers, verbatim:**
  - "Has Dr Walid or the clinic agreed to be named on kuisytihar.com?": "yes"
  - Screenshots of the prototype: "done"
  - Status label on the entry: "just do it" (read as: use "Prototaip, belum live")
  - Implementation plan: "ok"
- **Who agreed:** not stated. **Date of the agreement:** not stated. **Channel and evidence:** not stated.
- **Read as:** the clinic group may be named as "Poliklinik Walid" on `portfolio.html` (entry id `poliklinik-walid`) and on the home page, labelled "Prototaip, belum live". No reviews, ratings, branch count, medical claim, doctor credential, result or registration number is published.
- **Permission_Record:** `acceptance/permission-records/poliklinik-walid.yaml`, with `granted_by`, `granted_on`, `channel` and `evidence_file` open. The portfolio audit exempts the name only inside that entry.
- **Source_Record:** `claims/sources/poliklinik-walid-case.yaml`, `confirmed` empty.
- **Files:** `content/portfolio.yaml`, `public/img/portfolio/walid-home-*.webp` (crops of the top of two prototype renders), `index.html` (`#kerja`), `audits/portfolio.js` (header and exemption). No browser was opened and no Magnific tool was called.
- **Wording changes:** the portfolio intro, the order sentence and the page description were reworded so they no longer say that no client is named (rows flagged in `acceptance/claims-review.md`). The home `home-selected-work` text was not changed, so its "tanpa nama pelanggan" heading now sits under the named case and needs Akmal's decision.
- **Open:** who agreed, the date and the evidence.

## 2026-12-01: style D rolled out to the site

- **Akmal's words:** "ok use d", after viewing the local preview.
- **Decision:** tile D "Satah" replaces tile B on every templated page. Values copied from `styletiles/tokens-d.css` into `src/tokens.css`; planes, section labels, display headline and motion in the new `src/identity.css` (utilities layer).
- **Fonts:** IBM Plex Sans variable and IBM Plex Mono 400, copied to `public/fonts/` from `styletiles/fonts/` (OFL; sources in `styletiles/fonts/SOURCES.md`).
- **Audit change:** `audits/styles.js` now allows `@keyframes` and `animation` only inside `@media (prefers-reduced-motion: no-preference)`, per the approval "Allow a little motion (reduced-motion safe)".
- **Markup:** `data-label` (and one `data-plane="lime"` on the home process section) added to sections; no claim text changed. Privacy keeps no labels.

## 2026-12-01: task 17.3, claims confirmed and release approved

- **Akmal's words:** "push to kuisytihar.com", then "remove my full name eberything go".
- **Full name:** removed from `about.html` (about-owner now "My name is Akmal, and Kuisytihar Digital Hub (KDH) is my business.") and `facts.html` (facts-owner now "Akmal"); hashes updated. Also removed from `acceptance/claims-review.md`.
- **Every other claim:** confirmed as written on 2026-12-01 (100 entries in `claims/registry.yaml`; `confirmed_by` filled in every Source_Record). This includes the reused CTA label "Tempah sesi 30 minit", the Walid case and the draft portfolio entries.
- **YouTube Hype guide (task 24.1):** goes live with the release, in its current styling ("everything go").
- **Favicon and theme-color (task 23.1):** `public/favicon.svg` (ink square, paper K, brick bar) and `theme-color #0e1015` in `partials/head-meta.html`.

## 2026-12-01: /bnm job-application portfolio page

- **Akmal's words:** "okay just follow whats written and push to kuisytihar.com/bnm", for his brief "kuisytihar.com/bnm, Portfolio Content" (4 Dec 2026).
- **Exceptions taken from the brief:** the full name "Akmal Haziq Azhar" and the LinkedIn URL appear on /bnm only; /bnm shows combined, unnamed client figures with period and source; four course certificates are listed. `facts.html` and `about.html` were updated so they stay true.
- **Held back as the brief says:** HEBLUN totals; client names; result lines for case studies 1 and 3 (owner placeholders); the Download CV button and video samples (no current files supplied; the resume found on disk is dated Jul 2026).
- **Visibility:** noindex, not in nav, footer or sitemap.

## 2026-12-24: congkak board image on the home page (DESIGN.md "Images" exception)

- **Question asked:** "Setuju guna render 3D papan congkak ini sebagai imej kelima di halaman utama?" He was told first that the 2026-11-30 exception covers only four Magnific illustrations in one flat print style.
- **Akmal's words:** "Setuju, rekodkan".
- **Decision:** the congkak board in `partials/kira.html` is a fifth illustration on the home page, outside the 2026-11-30 exception in number, source and style.
- **Source:** a self-made 3D render, not Magnific and not stock, as stated in the patch note for `kira-lubang.patch`.
- **Files:** `public/img/kira-papan-800.webp`, `public/img/kira-papan-1280.webp`, `public/img/kira-papan-1920.webp` and the seed sprite `src/img/kira-biji.webp`.
- **Scope:** this board only. It does not raise the limit for other generated or 3D images.
- **Still open:** the second lime plane on the home page, and the made-up example numbers in `CONTOH` (`src/kira-core.js`).

## 2026-12-24: two lime planes on the home page

- **Question asked:** "Halaman utama kini ada dua blok lime. Nak buat apa dengan section Proses?", with the options "Buang lime Proses" (recommended) and "Kekal dua-dua".
- **Akmal's words:** "Kekal dua-dua".
- **Decision:** the "Kira lubang" block (`partials/kira.html`) and the process section (`index.html`, `#proses`) both keep `data-plane="lime"`. This is an exception to "one lime band used once" in the 2026-11-30 style tile D entry, and it closes the lime point left open in the entry above.
- **Scope:** these two planes on the home page only. No markup or style changed.

## 2026-12-24: example numbers in the "Kira lubang" block

- **Question asked:** "Okay guna nombor contoh 96, 51, 32, 12, 9 dan RM1,500 untuk butang 'Guna contoh'?" He was told that the numbers are made up.
- **Akmal's words:** "Nombor contoh okay".
- **Decision:** `CONTOH` in `src/kira-core.js` stays as written: 96 chats, 51 answered, 32 still replying, 12 booked, 9 came, RM1,500 ad spend. They fill the form only when a visitor presses "Guna contoh". They are not client results and must not be quoted as such.
- **Closes:** the last point left open in the congkak board entry above.

## 2026-12-24: blog section with marketing articles

- **Akmal's words:** "aku tgk ni https://claude-for.com/guides/claude-code-fast-mode, aku suka dia punya style, boleh tiru utk buat kuisytihar.com/blog or articles cms kan, try buat 2-3 article in manglish dalam tu pasal marketing utk seo".
- **Decision:** a blog at `/blog/`, linked in the header and the footer, with articles written in Manglish.
- **How it was read:** the arrangement of that page (breadcrumb, details bar, map of the steps, reading column with a rail) is followed in style D. Its code, text, colours and drawings are not copied. "CMS" is Markdown files in `content/blog/`, with no outside service or login.
- **Register:** relaxed Manglish on the blog only. "saya" and "anda" stay, as on the other BM pages.
- **Not decided yet:** the wording of the first three articles, which Akmal reads in the pull request; and whether `/blog/youtube-hype/` joins the index. It is left out because it still has its old markup.

## 2026-12-24: YouTube Hype guide moves into the blog

- **Akmal's words:** none typed for the move. He started the task card "Pindahkan panduan YouTube Hype ke blog baru" in the app, which offered to give the page the blog layout. On 2026-12-25 he answered "Ya, terbitkan" to publishing pull request 7 in one session, and "Ubah ayat dulu" to the same question in another, minutes apart. To the first Manglish version he answered "Ubah ayat lagi"; shown three samples of the same opening, he picked "Macam bercakap".
- **Decision:** `/blog/youtube-hype/` is no longer frozen. It is written from `content/blog/youtube-hype.md`, keeps its address and is listed on `/blog/`. This closes the index question left open in the blog entry above, and replaces "in its current styling" in the 2026-12-01 release entry.
- **Wording:** pull request 7 went live on 2026-12-25 in standard BM. The text is then rewritten in relaxed Manglish, the register he asked for on the blog on 2026-12-24. The version he picked reads like an owner talking, with fewer technical words. The facts, numbers and sources stay the same.
- **Facts changed since 29 November 2026 (sources read again on 24 December 2026):** Malaysia is now on YouTube's list of locations with Hype; YouTube's own pages disagree on whether creators living in Malaysia are eligible; Hype also works on a computer.
- **Files:** `content/blog/youtube-hype.md`, `content/blog/img/youtube-hype.svg`, `site.manifest.js`, `audits/__tests__/nav.test.js`, `README.md`.
- **Not decided yet:** the Manglish wording, which Akmal reads in its own pull request.

## 2026-12-25: style Satah Ukur on every page except the blog, and the booking flow

- **Akmal's words:** "bro rework all look and feel kat kuisytihar.com kecuali blog. tak lawala. tolong ejas, refer libraria utk website yg ok, sekarang refer utk overall gaya-satah-ukur.md ni", and, about the canvas page "Sistem: Ukur, Kira, Putus": "mungkin sesuai nak letak kat tempah sesi 30 minit dan dalam tu baru button ke google calendar".
- **Decision, style:** style Satah Ukur replaces style D on every templated page except the blog. The blog keeps `src/style.css`, `src/blog.css`, `partials/header.html` and `partials/footer.html`. The other pages use `src/ukur.css`, `partials/ukur-header.html` and `partials/ukur-footer.html`.
- **Decision, booking flow:** every "Tempah sesi 30 minit" leads to `/consulting`. The calculator "Kira lubang" moves there from the home page, and the one Google Calendar button sits after it. The blog's header button follows the same flow, and looks the same.
- **Audit change:** `audits/booking.js` now requires that flow: the Primary_CTA must lead to `consulting.html`, and `data-cta="booking"` (the calendar button) must appear once on that page and nowhere else. The plain calendar link in the footer and the `/book/` redirect stay.
- **Claims:** `home-first-step` and `consulting-first-step` said that the button opens the calendar straight away. They are no longer true, so both sentences and their register entries are gone. Every other claim keeps its text and its hash.
- **Images:** the tables, coins and switches are self-made 3D renders from Akmal's canvas "Poster kolaj editorial Kuisytihar", resized for the web in `public/img/ukur/`. No Magnific and no stock. The two lime coins measure the same in the file (264 by 251 px). The four Magnific illustrations of 2026-11-30 are no longer used on any page; their files are kept.
- **Lime planes:** the home page now has one (the session section), because the calculator's lime plane moved to `/consulting`.
- **Booking label:** the label "Tempah sesi 30 minit" was confirmed on 2026-12-01 (entry above). Its legacy hash is listed as approved because the new header shows it as a text block of its own: 153c89570651d5f5b5a20041d35c332aaa53c739a6ab8a47a3e45d2e55e7543f.
- **Not decided yet:** the new headings and captions, and the choice of picture for each service, which Akmal reads in the preview; and whether the privacy sentence "The booking buttons on this website open a Google Calendar appointment schedule" should mention the page in between.

## 2026-12-25: privacy statement about the booking buttons

- **Akmal's words:** "Ubah ayat", to whether to change the sentence about the booking buttons on the privacy page before merging pull request 9. Then "Sahkan ayat", after reading the exact old and new wording in the conversation.
- **Booking statement (P54):** "The booking buttons on this website open a Google Calendar appointment schedule operated by Kuisytihar Digital Hub." is now "The booking buttons on this website open our booking page first. A button on that page opens a Google Calendar appointment schedule operated by Kuisytihar Digital Hub." The rest of that section is unchanged.
- **Date (P03):** "last updated on" moves from 13 October 2026 to 25 December 2026, with a dated note under "Changes to this policy" and an entry in `changelog.html`, as the policy promises for every change. `dateModified` in `site.manifest.js` follows.
- **Records:** `claims/sources/privacy-update-2026-12-25.yaml`; four entries in `claims/registry.yaml` carry the confirmation date.
- **If the merge happens on another day:** the date changes to that day in all of these places.

## 2026-12-25: share image in style Satah Ukur

- **Akmal's words:** "Buat gambar", to whether to make a new share image in style Satah Ukur.
- **What changes:** `og:image` and `twitter:image` point to `public/og-ukur.jpg` (1200x630) on every page that has a share image, the blog included. It repeats the home page's headline, tables and question, with no new claim. This is the replacement that the task 3.2 entry set aside for `public/og-image.jpg` ("keep for now, replace once the look is chosen").
- **File kept:** `public/og-image.jpg` stays, because links already shared may still ask for it.
- **Not decided yet:** the image itself, which Akmal looks at before it goes live.

## 2026-12-25: landing page /klinik with its own form

- **Akmal's words:** "https://kuisytihar.com/klinik push live sekarang kat sini, or suruh claude". Before that, on the address: "kuisytihar.com/klinik"; on the notice: "ya, guna AI", "Sanggup buang dulu", "ok 12 bulan", and the phone number for the notice.
- **What it is:** a landing page for clinic and dental owners, offering a free written funnel review, and a privacy notice for its form in Malay and English at `/klinik/privasi/`. Style Satah Ukur, no new dependency, no tracker.
- **Form:** `src/klinik.js` sends one row to the form database, with the publishable key. That key can add a row and cannot read, change or delete one. Rows older than 12 months are deleted by a daily job in the database.
- **Not a Core_Page:** both pages are in the `content` group and in `NOINDEX_PAGES`, out of the nav, the footer and the sitemap, like `/bnm`. The page has its own header, because the shared Primary_CTA would compete with the form.
- **`privacy.html`:** unchanged. It covers the Meta apps; the form has its own notice.
- **Copy:** three sentences from the draft matched sentences of the old site, so they were rewritten instead of recorded as approved.
- **Not decided yet:** whether search engines may index the page, and how Akmal is told about a new form entry.

## 2026-12-25: more objects in the puzzle, the leaking pipe, two services, the live clinic website

- **Akmal's words:** "meja tu nice bro tapi macam lebar dia macam memang tak sama je hahaha. buatkan 3-4 benda lain, maksudnya lepas dah teka mana yg panjang tu tukar objek, cth kerusi pulak ke"; "ayat ni pelik la - Saya Akmal. Saya jalankan Kuisytihar Digital Hub (KDH) seorang diri. [...] tukar kasi lebih professional"; "no 1 tu kira kebocoran, bukan kira lubang anda, sounds weird"; "visual congkak tu macam tak kena dengan ayat dan tak tunjuk masalah"; "tambah servis aku tiktok ads sekali, shopee ads sekali"; "kat kes study walid tu tukar display ke website baru, buang tulisan prototype, belum live tu".
- **Decision, puzzle:** after the tables come chairs, bananas and kuih, one pair at a time, on a click. The answer for the tables now shows a tape for the width too. The two table tops are equal in the picture (long edges 872 and 875 px, area within 0.1%).
- **Decision, calculator:** it is called "Kira kebocoran" everywhere, and "lubang" is gone from the booking page's headline. A pipe that leaks replaces the congkak board, here and in the audit service on the home page. The blog's tool box and one article link use the new name; the look of the blog is unchanged.
- **Example numbers:** the pipe shows `CONTOH` (96, 51, 32, 12, 9) before the visitor types, with the note "Contoh sahaja, bukan data pelanggan." This changes the 2026-12-24 entry, which said that these numbers appear only after "Guna contoh". They are still made up and are not client results.
- **Decision, services:** five instead of three, in this order: Meta and Google ads, TikTok Ads, Shopee Ads, Threads, audit. `HOME_SERVICE_COUNT` in `audits/content.js` moves from 3 to 5 for this reason; every block still needs its five parts. The spec under `.kiro/` keeps its original wording ("the three services").
- **Decision, clinic case:** the entry says "Sudah live", describes the live website and shows new screenshots of it. The "Apa berlaku sebelum go-live" list is gone.
- **Files kept, no longer used:** `public/img/ukur/congkak-*.webp`, `public/img/ukur/papan-*.webp`, `src/img/kira-biji.webp`, `src/kira-slots.js`, `public/img/portfolio/walid-home-*.webp`.
- **Wording confirmed and release approved:** "Sahkan & terbit" on 2026-12-25, to the question whether to confirm this wording for publishing on kuisytihar.com. Before that he was shown, in the conversation, the hero lines and the clinic text word for word, pictures of the full TikTok Ads and Shopee Ads blocks, and a summary of the matching changes on the portfolio, about and facts pages. This covers nine claims: `home-positioning`, `home-solo-operator`, `home-service-tiktok-ads`, `home-service-shopee-ads`, `home-walid-case`, `portfolio-intro`, `portfolio-entry-1`, `about-services`, `facts-services`. It also covers push, pull request and merge.
- **Still open:** whether the clinic agrees to the doctor's photo and name in the screenshots. Akmal was told that the permission on record does not cover them and was advised to ask the clinic, and chose to publish.

## 2026-12-25: week 0 of the weekly improvement loop

- **Akmal's words:** "Setuju all", in reply to the offer "Bina minggu 0 (ukuran, ujian laju, audit artikel, dan skill loop dalam brainaline; semua lalu PR, kau yang merge)".
- **What was built here:** a byte budget audit (`audits/budget.js`, with the limits of Requirement 8.3 applied to every page); the meta and styles audits now cover the blog index and the articles; `npm run loop:snapshot` writes the weekly measurements as JSON. `README.md`, "Weekly improvement loop", says how the Monday loop uses them. The loop skill itself lives in another repository.
- **Exceptions recorded:** none. Every page is within both budgets, and every article passes the added rules without a change to its wording.
- **Known limit:** Google PageSpeed Insights refuses calls without a key (HTTP 429, daily quota 0), so the first snapshot has no Performance, LCP, CLS or TBT numbers.
- **No visible page changed:** no copy, claim, image, DNS or deploy step.
- **Not decided yet:** a Search Console property for measurement; a ruleset on `main` (task 28.2, which only Akmal can do); and which improvement goes first.

## 2026-12-25: public poster and video galleries, /poster and /video

- **Akmal's words, on posters being public:** "Poster tu ok je letak kat public, sebab ringan kan".
- **Akmal's words, typed, on old posters and on videos (one sentence, in full):** "Poster lama takyah, nak susun poster baru je, pastu mungkin yg video tu nanti boleh letak kat youtube kiranya kat kuisytihar.com tu ada thumbnail je jadi tak berat".
- **Only new posters are wanted.** "Poster lama takyah, nak susun poster baru je": the old posters do not go on the page. Do not offer or add them.
- **The YouTube route is his tentative direction, not a settled decision.** He wrote "mungkin" (maybe): the videos may go to YouTube later, with only a thumbnail on kuisytihar.com so the site stays light. The agent then asked "Video: kalau video nanti duduk kat YouTube, nak teruskan studio.kuisytihar.com (Studio penuh dari phone, berkunci) atau tak payah?" and he selected the option "Dua-dua (Recommended)". That is a selected option, not typed words.
- **Which posters go public: an option he selected, not words he typed.** The agent asked the multiple-choice question "Poster yang naik ke public: siapa tentukan mana yang keluar?" with the options "Aku pilih satu-satu (Recommended)" and "Semua terus keluar". He selected "Aku pilih satu-satu".
- **How new posters are made: also a selected option, not typed words.** To the agent's question "Poster baru: macam mana nak bagi ia masuk ke kuisytihar.com/poster sendiri?" he selected "Kekal buat dalam chat Claude".
- **What was built from that:** two gallery pages, `poster.html` at `/poster` and `video.html` at `/video`, fed by `content/poster.yaml` and `content/video.yaml`. Both lists are committed empty. A page is in `site.manifest.js` only while its list holds a record, so with empty lists the build output, the sitemap, `llms.txt` and `404.html` are what they were before. The video page follows his tentative YouTube direction: a video stays on YouTube, and the site holds a self-hosted WebP thumbnail per video that links out, with no embed and no request to another origin. `npm run galeri:add` adds one record at a time on Akmal's Mac.
- **Nothing is published by this entry.** No poster and no video is in the lists. Each one goes in only after Akmal picks it, and merging stays his step.
- **The agent's choices, not Akmal's words:** both pages are in the `content` group, in the footer and out of the header nav, as the smallest default until he decides. The wording on the pages and their titles and descriptions is a draft he has not read.
- **Not decided yet:**
  1. Whether a poster with generated imagery gets an exception to the image rule in `DESIGN.md` ("Images": only authored images of real KDH work, with the recorded exceptions).
  2. The wording on the two pages.
  3. Whether either page gets a header link. The header holds five links at most and has four.
  4. How a claim inside an image is registered. The claim process needs a Source_Record, a `data-claim` marker and a registry entry; a gallery record has no claim field and the pages carry no `data-claim`, so a statement about KDH that sits in a poster's artwork cannot be registered yet. Until he decides, a poster that carries an unregistered Claim is not published.
  5. Whether the videos do go to YouTube. His word was "mungkin".

## 2026-12-25: the "Lagi" menu link, and links to his other sites

- **Akmal's words, typed:** "Kat menu kuisytihar.com tu masukkan sekali button utk ke subdomain lain macam game, minal, studio dan ke poster dan video tu"
- **Layout: an option he selected, not words he typed.** The header holds five links at most and had four. To the question how to arrange the new ones he selected "Satu link 'Lagi' (Recommended)", described to him as one link in the top menu that jumps to the full list at the bottom of the page, with the five-link limit kept.
- **Studio and Minal shown to visitors: also a selected option, not typed words.** He was asked whether ordinary visitors should see both, with the note that Studio is locked to his own login and that Minal opens the page `/family`. He selected "Tunjuk dua-dua".
- **The game, typed:** "Check aku ada sembang dengan claude duet". No address for a game was found: `game.kuisytihar.com` has no DNS record and no deployed project was found. No game link was added.
- **What was built:** the header link "Lagi" on every page with the shared header, the blog, `404.html` and `/bnm` included. It jumps to the block `#kaki_lagi` in the shared footer: "Poster" and "Video", each only while its page exists, then "Minal (salasilah keluarga)" and "Studio (untuk kegunaan saya sahaja)". The sites are listed once, in `OUTSIDE_SITES` in `site.manifest.js`. Poster and Video also keep their links in the main footer list. This settles open point 3 of the gallery entry above: neither page gets its own header link. The header nav is now full.
- **The wording is a draft he has not read:** "Lagi", "Lagi dari Kuisytihar", "Minal (salasilah keluarga)", "Studio (untuk kegunaan saya sahaja)". It is in Malay on the English pages too.
- **What publishing it shows to visitors:**
  - The host name studio.kuisytihar.com becomes public on every page. The site behind it stays locked.
  - The Minal link sends visitors to a family tree that is open to anyone with the address, living relatives included. That project asks search engines not to list it, and a public link makes it easier to find.
- **Still open:**
  1. The address of the game. When it has one, add it to `OUTSIDE_SITES`.
  2. The wording above.

## 2026-12-25: the game link in the "Lagi" block

- **Asked, on a question card:** "Nak aku naikkan game kat game.kuisytihar.com/klinik dan tambah link dalam menu?"
- **Akmal's answer, typed:** "Naikkan game"
- **Done:** the game Klinik Kampung (private repo `blackpanthera23/klinik-kampung`, static files only) was deployed to Cloudflare at `https://game.kuisytihar.com/`, which sends visitors to `/klinik/`. One entry was added to `OUTSIDE_SITES`, first in the list; the link reads "Klinik Kampung (game)".
- **Draft, not read by Akmal:** the label "Klinik Kampung (game)".
- **For Akmal to know:** the game says on its start screen and result cards that its first aid is simplified and not reviewed by a doctor. Nobody has played it on a real phone or heard its sound yet.

## 2026-12-28: first picks from the weekly improvement loop

- **Offered:** three proposals, each with its reason: an article about auditing Meta ads, a small block on the home page that links to three articles, and a PageSpeed API key for the weekly snapshot (Akmal makes the key, the agent changes the script).
- **Akmal's words, typed:** "go all"
- **How it is built:** one pull request for each. Akmal reads and merges them; merging publishes.
- **Home page block:** it sits at the end of the "Kesesuaian" section, because the order of the home sections is fixed. The three articles are listed in `HOME_ARTICLES` in `build/partials.js`; titles and readers come from the articles themselves.
- **Draft, not read by Akmal:** the heading "Belum bersedia untuk menempah? Baca tiga artikel ini dahulu".

## 2026-12-31: the website check, /semak

- **Akmal's words, typed:** he sent a link to whowillfund.me and asked "can we like to this feature in my website". Offered a KDH version (type an address, see what a customer meets) or a plain link, he answered "Buat contoh". After a working local example and screenshots: "Sediakan untuk live".
- **What it is:** `semak.html` at `/semak` and a Cloudflare Worker in `workers/semak/`. No email is asked, no score is given, and the end of the result leads to "Kira kebocoran" and the session.
- **New address:** the Worker answers at `semak.kuisytihar.com`. Its first deploy creates that DNS record. Nothing is deployed by the pull request.
- **Not a third party:** the page asks Akmal's own Worker. No origin was added to `approved-origins.json`.
- **`privacy.html`:** unchanged, because it covers the Meta apps. The form has its own notice on the page, as `/klinik` does.
- **Reach:** in the footer and the sitemap; the header nav is full.
- **Wording confirmed, deploy and merge approved:** shown the full wording of the notice and the order of work, and asked "Sahkan ayat notis data, deploy server dan merge PR 19?", he answered "Kau buatkan" on 2026-12-31.

## 2026-12-31: the brand guideline at /branding, and the posters at /poster

- **Akmal's words, typed (one message, in full):** "bro masukkan ni kat kuisytihar.com/branding" and, on the next line, "pastu check poster2 yg generate dalam semua chat dalam claude sama ada code dan repo atau local dan claude masukkan kat kuisytihar.com/poster"
- **What "ni" is:** the design system "Kuisytihar", version 2.0, open beside the chat. He had picked its lime look earlier the same day: "betul bro lime tu lagi best la. ok kiranya macam mana nak expand konsep ni lock terus jadi brand guideline."
- **What this changes:** for Kuisytihar's own posters it replaces two answers of 2026-12-25, "Poster lama takyah, nak susun poster baru je" and the option "Aku pilih satu-satu". He now asked for all of them.
- **Where the agent looked:** his Claude chats and artifacts, the repositories `kuisytihar-site` and `kuisytihar-brand`, and four folders on his Mac that he opened read-only for this. His other repositories were not open to the session.
- **What went in:** 67 posters in seven series, listed in `content/poster.yaml`. Copies of the same picture were counted once. Statements about KDH inside the artwork are listed with their sources in `claims/sources/poster-gallery.yaml`.
- **Held back, each with its reason:**
  1. Posters made for clients: they show a client's name and medical advertising. The one client with a Permission_Record agreed to its name and its website, not to posters.
  2. The service sheet of 22 December 2026: it states a career total of ad spend and six services. The total is not a registered Claim, and the site sells five services.
  3. The two earliest posters and their English version: cut-out photographs of people from an unknown source, the retired logo, and "kami" in the text.
  4. A study poster for another product of his, and three internal posters (offers not yet for sale, a tool map, a list of gaps).
  5. Slides and posters for his personal Threads account. They are not Kuisytihar's.
  6. Blank templates, calendars, report pages and video frames, and versions he turned down (blue, green, and the earlier lime).
  7. A poster of progress from July to December 2026: it dates work for other parties.
- **Left out of the public guideline:** what owners may be thinking, who KDH does not suit, the WhatsApp replies, the client journey, and the proposal and invoice. They are working notes, not brand rules.
- **The agent's choices, not Akmal's words:** the guideline is in English with the samples in Malay, as his main documents are; it wears brand 2.0 while the other pages keep Satah Ukur; the poster wall is dark, with no frame and no caption, because he does not want to see boxes ("aku taknak nampak petak", 2026-12-31, about the carousel); both pages are in the footer and in the "Lagi" block, since the header is full.
- **Draft, not read by Akmal:** the wording of both pages, the names of the series, and the two share images.
- **For Akmal to know:** twelve of the posters are his calendar for January 2027. Once the page is live, visitors can see them before their posting days.
- **Merging:** on 2027-01-01 the agent asked "Nak aku merge PR 21 sekarang, supaya halaman branding dan halaman poster terus live di laman kau?", after sending phone previews of both pages and the list of what was held back. Akmal answered: "Ok go". The agent merges it on that word.
- **Still open:** whether the rest of the site moves to brand 2.0.
