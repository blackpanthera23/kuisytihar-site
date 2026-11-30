# Font files for the style tiles (task 20.2)

Fetched on 2026-11-30 with `npm pack` into `/tmp/kdh-fonts`, unpacked, and copied here. Not installed as a dependency. Fontsource republishes the upstream files unchanged in subset form.

| File | Tile | Family and weight | Licence | Package | Tarball SHA-256 | File SHA-256 | Bytes |
|---|---|---|---|---|---|---|---|
| `ibm-plex-sans-latin-400-normal.woff2` | B | IBM Plex Sans 400, Latin subset | SIL OFL 1.1 (`LICENSE-ibm-plex-sans.txt`) | `@fontsource/ibm-plex-sans@5.3.0`, https://registry.npmjs.org/@fontsource/ibm-plex-sans/-/ibm-plex-sans-5.3.0.tgz | `232592af20ae413026cc705fc9c104135fb760432fd710f06a02c39e062d3213` | `3b646991d30055a93a4ecc499713d4347953a74a947ecab435ab72070cbdab0e` | 22588 |
| `ibm-plex-sans-latin-700-normal.woff2` | B | IBM Plex Sans 700, Latin subset | SIL OFL 1.1 (`LICENSE-ibm-plex-sans.txt`) | same package | same tarball | `42e7b0c143c19df9d99fd896e76b48f846edf0902d200bc29796b34d12c33aa7` | 22832 |
| `archivo-black-latin-400-normal.woff2` | C | Archivo Black 400 (a heavy display face), Latin subset | SIL OFL 1.1 (`LICENSE-archivo-black.txt`) | `@fontsource/archivo-black@5.3.0`, https://registry.npmjs.org/@fontsource/archivo-black/-/archivo-black-5.3.0.tgz | `f035e17cec2b7c7145faed8d002eb7800b8b5b407605a45ad56fe1ca09c25372` | `25f33e61cf995abd6be62931cf03bf427286259177b43618cc410ee0157cfd30` | 18604 |

Upstream projects: IBM Plex, https://github.com/IBM/plex. Archivo Black, https://github.com/Omnibus-Type/ArchivoBlack. Fontsource repository: https://github.com/fontsource/font-files.

The Latin subset covers Malay, which uses the basic Latin alphabet. Tile A loads no font file. Tile B loads two, tile C loads one. Each `@font-face` declares `font-display: swap`.
