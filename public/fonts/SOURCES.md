# Site web fonts (task 21.1)

Copied on 2026-11-30 from `styletiles/fonts/` (task 20.2), where the files were fetched with `npm pack` from Fontsource. The originals stay in `styletiles/fonts/`; the full provenance (tarball URL and tarball SHA-256) is in `styletiles/fonts/SOURCES.md`.

| File | Family and weight | Licence | Package | File SHA-256 | Bytes |
|---|---|---|---|---|---|
| `ibm-plex-sans-latin-400-normal.woff2` | IBM Plex Sans 400, Latin subset | SIL OFL 1.1 (`LICENSE-ibm-plex-sans.txt`) | `@fontsource/ibm-plex-sans@5.3.0` | `3b646991d30055a93a4ecc499713d4347953a74a947ecab435ab72070cbdab0e` | 22588 |
| `ibm-plex-sans-latin-700-normal.woff2` | IBM Plex Sans 700, Latin subset | SIL OFL 1.1 (`LICENSE-ibm-plex-sans.txt`) | same package | `42e7b0c143c19df9d99fd896e76b48f846edf0902d200bc29796b34d12c33aa7` | 22832 |

The licence file `LICENSE-ibm-plex-sans.txt` has SHA-256 `d0283623ef57e722fd0eb688a8041589670c608ab780cd3612d06ba6f153d3fd`, identical to the copy in `styletiles/fonts/`.

The `@font-face` rules are in `src/tokens.css`, each with `font-display: swap`. Two files is the site maximum (Requirement 1.11). Vite copies this folder to `dist/fonts/` unchanged.
