# Site web fonts (task 21.1)

Copied on 2026-11-30 from `styletiles/fonts/` (task 20.2), where the files were fetched with `npm pack` from Fontsource. The originals stay in `styletiles/fonts/`; the full provenance (tarball URL and tarball SHA-256) is in `styletiles/fonts/SOURCES.md`.

| File | Family and weight | Licence | Package | File SHA-256 | Bytes |
|---|---|---|---|---|---|
| `ibm-plex-sans-latin-400-normal.woff2` | IBM Plex Sans 400, Latin subset | SIL OFL 1.1 (`LICENSE-ibm-plex-sans.txt`) | `@fontsource/ibm-plex-sans@5.3.0` | `3b646991d30055a93a4ecc499713d4347953a74a947ecab435ab72070cbdab0e` | 22588 |
| `ibm-plex-sans-latin-700-normal.woff2` | IBM Plex Sans 700, Latin subset | SIL OFL 1.1 (`LICENSE-ibm-plex-sans.txt`) | same package | `42e7b0c143c19df9d99fd896e76b48f846edf0902d200bc29796b34d12c33aa7` | 22832 |

The licence file `LICENSE-ibm-plex-sans.txt` has SHA-256 `d0283623ef57e722fd0eb688a8041589670c608ab780cd3612d06ba6f153d3fd`, identical to the copy in `styletiles/fonts/`.

The `@font-face` rules are in `src/tokens.css`, each with `font-display: swap`. Two files is the site maximum (Requirement 1.11). Vite copies this folder to `dist/fonts/` unchanged.

## Brand 2.0 fonts, for /branding only (2026-12-31)

| File | Family and weight | Licence | Package | File SHA-256 | Bytes |
|---|---|---|---|---|---|
| `newsreader-latin-500-normal.woff2` | Newsreader 500, optical size 16, Latin subset | SIL OFL 1.1 (`LICENSE-newsreader.txt`) | `@fontsource-variable/newsreader@6.0.3`, the variable file fixed at weight 500 and optical size 16 with fontTools | `6c6b193a62e225a1c2915318a5f16634077ab1af9e0edd6018559facce779529` | 25044 |
| `hanken-grotesk-latin-wght-normal.woff2` | Hanken Grotesk, variable weight, Latin subset | SIL OFL 1.1 (`LICENSE-hanken-grotesk.txt`) | `@fontsource-variable/hanken-grotesk@6.0.2`, unchanged | `d13336905b9d4300fcc457ec86a8d1ae52b64ee16fa9e208c6e81e061af51c85` | 35724 |

The `@font-face` rules are in `branding/tokens.css`. No page loads these two together with the IBM Plex files, so every page stays at two font files or fewer.
