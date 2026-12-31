# Kuisytihar Content Guide (interim)

Status: interim guide for the `site-revamp` rebuild. Task 25.3 finalizes it. The source of truth is `.kiro/specs/site-revamp/`, mainly Requirements 2, 3 and 10. If this file and the spec disagree, the spec wins.

This guide covers the voice, the banned words, the claim process and how to add a Portfolio_Entry. Design rules are in `DESIGN.md`. Working rules are in `CLAUDE.md`.

## Languages

- BM: `index.html`, `portfolio.html`, `consulting.html` and `404.html`. English on these pages is limited to established marketing terms.
- BM in a more relaxed register: `blog/` and its articles, Manglish the way owners talk ("tak", "je", "kat", "nak"), as Akmal asked on 2026-12-24. Still "saya" and "anda", never "aku" or "kau".
- English: `about.html`, `facts.html`, `changelog.html` and `privacy.html`. They stay English on purpose. Do not translate them.
- A block in the other language that is longer than one sentence carries its own `lang` attribute.

## Voice

- First-person singular: "saya" for the operator, everywhere. Never "aku" or "kau", and never a mix of registers.
- Solo operation. Akmal runs KDH alone, and the copy says so. Do not imply a team: no "kami", "pasukan", "we" or "our team". The copy audit flags these for review.
- `privacy.html` keeps the first-person plural "we" of the Meta-reviewed policy, approved by Akmal at task 16.6; every other page uses "saya" / "I".
- Short, specific sentences. The average sentence on a BM page is 20 words or fewer. Body line length stays near 66 characters, set by `--measure` in `DESIGN.md`.
- Natural BM-English code-switching for familiar marketing terms, the way Malaysian SME owners talk. Do not force formal BM.
- Say what happens next at each decision point. Wherever the visitor can act (the Primary_CTA, the fit check, the booking page), one sentence tells them what happens after they act.
- Every service description states five things: who the service is for, what saya do, what the visitor provides, what the visitor receives, and what happens next. In the HTML these are the `data-part` values `for`, `do`, `provide`, `receive` and `next`.
- Spell out every abbreviation or internal shorthand at its first use on each page, or explain it in plain words. For example, write "Kuisytihar Digital Hub (KDH)" before using "KDH" alone.
- No Filler_Copy. Cut any sentence that can be removed without changing what the visitor learns, or that could be pasted onto another business's site unchanged. Each section heading states a specific point.
- No comparative or superlative statements about other operators. The copy audit flags "terbaik", "paling", "nombor satu", "best" and "#1" for review.
- One call to action: the Primary_CTA, labelled "Tempah sesi 30 minit" on every page. The only other contact link is the Business_Email, `akmal@kuisytihar.com`.
- Link names make sense out of context. "klik sini", "baca lagi", "click here" and "read more" are never a whole link name.

## Banned in visible copy

- The em dash (U+2014). Use a full stop, a comma or a colon instead.
- These words and phrases, in any letter case and next to any punctuation: seamless, cutting-edge, revolutionary, unlock, elevate, empower, game-changing, solusi, synergy, one-stop.
- Placeholder text: "lorem", "TODO", "coming soon", "xxx". Ship the real sentence or leave the element out.
- "aku" and "kau" on BM pages.

The copy audit (task 6.2) prints three counts: em dashes, banned words and placeholders. All three must be zero.

## Reused sentences

- No sentence from the old `index.html`, `portfolio.html` or `consulting.html` stays on the site unless Akmal approves that sentence in writing (Requirement 2.1). The approval goes in `acceptance/owner-decisions.md`, and the sentence is listed in `audits/config/approved-legacy-sentences.txt` (task 6.2).
- Open point, not decided: brand v1 in Akmal's knowledge base stays locked for Threads posts, video and the sentence bank until 2027-01-16 (task 2.1 decision). Whether the site may reuse sentence-bank lines such as "Diukur, bukan diagak." has not been decided. If a draft would use one, ask Akmal first and record his answer in `acceptance/owner-decisions.md`.

## What the site must not claim

- No invented testimonial, customer logo, client count, price, guarantee, availability count, certification, partner status, award or Result_Figure (Requirement 3.2).
- No Claim without a Source_Record. If a Claim has no Source_Record, leave it out.

## The claim process

A Claim is any statement of fact on a page about KDH, its services, its history, its clients or its results. Every Claim goes through these steps. Task 12.1 creates the files and the check named below.

1. Get the source. Akmal confirms the Claim and where it comes from.
2. Write a Source_Record under `claims/sources/`: the claim ids, the source document or system, the date, who confirmed it (Akmal), and a note. Source_Records live outside `dist/` and `public/`, and nothing from them reaches the build output.
3. Mark the Claim in the HTML with `data-claim="<id>"` on the element that carries it.
4. Add an entry to the register, `claims/registry.yaml`: the id, the page, a hash of the Claim's visible text, the Source_Record path, and the date Akmal confirmed it.
5. Commit the page change and the register change together. This is the same-commit rule: when a Claim is added to or changed on a page, the register is updated in the same commit. `npm run claims:check -- --range <base>..<head>` fails, naming the Claim, on any commit that changes a Claim's text or a page's set of claim ids without changing the register. Once the ruleset on `main` is enabled (task 28.2), that check blocks the merge.
6. Akmal confirms each Claim before release (task 17.3). Rejected or unconfirmed Claims come off the pages in the same commit that updates the register.

Also:

- The claim audit warns on digits, currency, percentages and dates outside a `data-claim` element, so a stray number gets reviewed.
- JSON-LD carries only facts that appear on the Verification_Pages or in a Source_Record.
- The Requirement 11.2 facts (the SSM and date facts listed in `CLAUDE.md`) live in `claims/facts.yaml` with their Source_Records. They are stated exactly, never rounded.

### The repository is public

The repository `blackpanthera23/kuisytihar-site` is public, so anything committed is published. A Source_Record names a private source by a neutral label, never by its real name, and never holds a Third_Party_Identifier, an account ID or a token. Keep the private evidence itself outside the repository.

A Third_Party_Identifier is a client or brand name, a Meta ad account ID, a campaign name containing a brand, or a personal name that is not Akmal.

Do not copy brand names, account IDs or personal names from the old `portfolio.html` into any new file, tests and config included. The audits that need those terms store only SHA-256 hashes (`audits/config/legacy-sentence-hashes.txt` in task 6.2 and `audits/config/third-party-denylist.sha256` in task 13.1).

Open point, not decided: a Permission_Record is a Source_Record in which a brand or account owner confirms that KDH may publish a named result or Third_Party_Identifier. How a Permission_Record identifies the brand it covers while following the public-repository rule is not settled. Ask Akmal before writing the first one.

## Adding a blog article

An article is one Markdown file in `content/blog/`. The page, the index row, the sitemap line, `llms.txt`, the metadata and the JSON-LD are built from it.

1. Copy `content/blog/_template.md` to `content/blog/<slug>.md`. The file name becomes the address: `kos-lead.md` is served at `/blog/kos-lead/`. Do not rename it after publishing.
2. Fill the fields between the two `---` lines, then write the text. The template shows every block the page can draw: steps, note, table, sample message, worked sum. Raw HTML is refused.
3. Answer the question in the title inside `lead`, so a reader gets the answer before scrolling.
4. Write no result, client or statement about KDH that is not already registered. Label made-up numbers as an example ("Contoh"). List every outside fact under `sources`, opened and read on the `checked` date, and put it in your own words.
5. Optional: a small line drawing for the index at `content/blog/img/<slug>.svg` (`currentColor`, or class `aksen` for the brick accent).
6. Remove `draft: true`, run `npm run generate` and commit the page files it writes together with the article.
7. Run `npm test`, `npm run build` and `npm run audit`. Akmal reads the wording in the pull request before it is merged. Merging publishes it.

To change an article later, edit the text and set `updated`.

## How to add a poster or a video

`/poster` and `/video` are built from `content/poster.yaml` and `content/video.yaml`. Each page exists only while its list holds at least one record. With an empty list there is no page, no footer link and no sitemap line, so nothing is ever published empty.

Akmal says which posters and videos go in. On 2026-12-25 he wanted new posters only, picked one by one. On 2026-12-31 he asked for all the posters made in his chats, repositories and local folders, so the older Kuisytihar posters are in as well. What was held back, and why, is in `acceptance/owner-decisions.md` under that date; do not add one of those without his word on it.

`/poster` shows one series at a time. The headings are the `series` list at the top of `content/poster.yaml`, in page order, and each record names its series. A record without one is shown first, under "Terbaru". A series that no poster names fails the build.

1. On the Mac, run the helper from the repository. It needs `cwebp` (`brew install webp`).
   - Poster: `npm run galeri:add -- poster /path/to/poster.png --title "Tajuk pendek" --alt "Apa yang kelihatan pada poster" --date 2026-12-25 --series lime`. The date is the day the poster was made. Leave out `--series` to show it first.
   - Video: `npm run galeri:add -- video /path/to/thumbnail.png --youtube <id> --title "Tajuk pendek" --alt "Apa yang kelihatan pada gambar" --date 2026-12-25`. The id is the 11 characters after `v=` in the YouTube address. The video must already be public on YouTube.
2. The helper converts the picture to WebP (posters at 720 and 1440 px wide, thumbnails at 480 and 960, never wider than the source), writes the files to `public/img/poster/` or `public/img/video/`, reads their real pixel size and adds one record to the end of the YAML file. It commits nothing. It refuses a source that is not a PNG, JPEG or WebP file, an id already in the list, a date after today in Malaysia, and a title or alt text that is empty, too long, or holds an em dash, "aku", "kau", "kami" or "pasukan". It also refuses a title or alt text with a currency amount ("RM" followed by digits) or a percentage, because a result figure needs a Source_Record and Akmal's confirmation. It refuses a JPEG whose EXIF Orientation tag is not 1 (a phone photo stored turned), because the converted file would be published sideways: rotate or re-export the picture so it is upright, then run the helper again. It never writes over a file that is already there, and it stops if the YAML file changed while it ran.
3. The alt text and the title are visible copy, so the voice rules above apply. Describe what the picture shows; do not copy the poster's own words into the alt text. The repository is public: no client name and no result figure in a title, an alt text or a file name.
4. Look at the picture itself before it is published. The same ban covers what is visible in the picture: no client name, brand or logo (a Third_Party_Identifier) and no Result_Figure in the artwork, unless a Permission_Record exists for it, and for a figure a Source_Record as well. No audit reads pixels, so this check is done by eye, on the poster or thumbnail that will be published.
5. A sentence about KDH on a poster is still a Claim, and the claim process above applies to it. A poster that carries an unregistered Claim is not published. No audit can read a picture, so a statement inside the artwork is listed by hand in the note of `claims/sources/poster-gallery.yaml`: the statement, the poster's id, and the Source_Record that already covers it. A statement no Source_Record covers keeps the poster out.
6. Run `npm run generate` and commit what it changes (`public/sitemap.xml`, `public/llms.txt`, `public/404.html`) together with the YAML file and the new WebP files, each by its path.
7. Run `npm run build`, `npm run generate -- --check`, `npm test` and `npm run audit`. The build fails on a record dated more than one day ahead (it runs in UTC in CI, where Malaysia can be a day ahead) and on a WebP file whose size does not match its own header, which is how a file cut short shows. Merging publishes it, and that is Akmal's step.

To take one down, remove its record and its WebP files (Akmal approves each deleted path), then run `npm run generate` again. When the last record goes, the page goes with it.

The page's date in the sitemap follows the newest item's `date`. It is not the day the page last changed: adding an item with an older date does not move it, and removing the newest item moves it back.

On the page each item's element id is `poster-<id>` or `video-<id>`, so a link to one item is `poster.html#poster-<id>`.

Not decided yet (see `acceptance/owner-decisions.md`, 2026-12-25): whether a poster with generated imagery gets an exception to the image rule in `DESIGN.md`. Every poster on the page today is drawn by code or is a 3D render of our own.

Decided on the same day: neither page gets its own header link. Both are reached through the "Lagi" block below, and the header nav is full, so do not set `inHeaderNav: true` on them.

## How to add a site to the "Lagi" block

The header link "Lagi" jumps to a block in the footer of every page. Poster and Video appear there by themselves while their pages exist. The other sites are the list `OUTSIDE_SITES` in `site.manifest.js`: a label, an https address and one short note that is shown in brackets, for example "Studio (untuk kegunaan saya sahaja)".

1. Add a site only when Akmal asks for it and its address answers. The game, Klinik Kampung, was added on 2026-12-25 once `game.kuisytihar.com` answered.
2. If a visitor cannot get in, or needs a login, the note says so. Only Akmal can log in to Studio, so its note says it is for his own use, not just that a login is needed.
3. Run `npm run generate` and commit `public/404.html` with the change.

## Adding a Portfolio_Entry

Entries live in `content/portfolio.yaml` and render on `portfolio.html` (task 13.1). By default every entry is an Anonymized_Entry: a business category and the work performed, with no Third_Party_Identifier and no Result_Figure (Open Decision 4).

1. Check that it is real. The entry describes a real internal KDH system or real work KDH performed. Nothing invented, and no outcome implied.
2. Fill the fields: `order`; `category` (a business category, no brand name); `context` (the problem or context); `work` (the work performed); `decision_logic` (the decision logic applied); `artifact` (a diagram of the real system, or a screenshot Akmal has redacted); `adAccountCount`.
3. Run the Permission_Record check. Is there a Permission_Record for this entry?
   - No: set `hasPermissionRecord: false` and `resultFigures: []`. The entry renders as an Anonymized_Entry, with no Third_Party_Identifier and no Result_Figure.
   - Yes: set `hasPermissionRecord: true`. The entry may publish only what the Permission_Record covers.
4. Add a Result_Figure only when both a Permission_Record and a Source_Record exist for it. Show its source system, extraction date and time window next to it (`source_system`, `extracted`, `window`). Show losses with the same prominence as gains (`direction`).
5. Never publish a Meta ad account ID, a token, an API response body or the name of internal tooling, with or without a Permission_Record.
6. Never publish a headline total that blends Result_Figures from entries without a Permission_Record.
7. If the page shows an ad account count, it shows one count, equal to the sum of `adAccountCount` across all entries, anonymized or not. Show it only when Akmal confirms a sourced total.
8. If the entry has no rows to show, it gets no table and no `details` control.
9. The page states the order of the list.
10. Register every Claim in the entry through the claim process above, in the same commit.
11. Before committing, run `npm run build` and the portfolio audit (`npm run audit -- portfolio`, once tasks 6.1 and 13.1 exist).

The old `portfolio.html` and its third-party data stay in git history only, never in the new build output (Requirement 10.13).
