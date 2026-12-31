# semak-website

The Cloudflare Worker behind https://kuisytihar.com/semak. It opens one public
page, reads its code and answers with "Ada", "Baiki" or "Tak pasti" for eleven
things. It gives no score, because a number out of 100 would be made up.

| File | What it does |
|---|---|
| `src/index.js` | The door: only kuisytihar.com may ask, POST only, rate limits |
| `src/baca.js` | Opens the page (5 redirects, 12 seconds, 2 MB at most) and collects facts |
| `src/nilai.js` | Address rules and verdicts. Pure; `tests/semak.test.js` covers it |
| `wrangler.jsonc` | Address, limits, and logging switched off |

## Run it here

From this folder, then `npm run dev` in the repository root and open `/semak.html`:

    npx wrangler dev --local --ip 127.0.0.1 --port 8799 --var "ORIGIN:http://localhost:5173"

## Deploy

Akmal approves every deploy. The first one creates the DNS record for
`semak.kuisytihar.com`; it changes no record that exists.

1. `npx wrangler deploy --dry-run`
2. `npx wrangler deploy`
3. Check it: `curl -X POST -H "origin: https://kuisytihar.com" --data '{"alamat":"kuisytihar.com"}' https://semak.kuisytihar.com/`

Deploy the Worker before merging a change to the page that needs it.
To take it down, remove the page first, then run `npx wrangler delete` (Akmal's call).

## Rules

- Keep no address and no result. The page promises that, and the promise is a
  registered claim (`claims/sources/semak-data.yaml`). Do not add storage,
  logging or observability without changing that wording first.
- Say "Tak pasti" when the code cannot tell. A pixel inside Google Tag Manager
  and a page drawn by JavaScript are not visible from here.
