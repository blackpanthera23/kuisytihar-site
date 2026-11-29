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
