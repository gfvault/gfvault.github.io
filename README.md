# GF Vault website

Luxury Watch Company. Buy, Sell, Trade, Source. Tennessee based, worldwide shipping.
Contact: gfvaultco@gmail.com · (901) 550-5800 · Instagram @gfvault

## Hosting
- Live at https://gfvaultco.com (Cloudflare Pages project `gf-vault`). Every push to `main` of this repo redeploys automatically.
- Old addresses: gfvault.github.io still serves the same repo; griffinf25.github.io/GF-Vault-Website is gone (404).
- After any change to `style.css` or `app.js`, run `./build_version.sh` so the `?v=` cache stamps in `index.html` update.

## How inventory gets onto the site
1. The Google Sheet (Buy / Sell / Inventory tabs) is the only record. The founders page (`#founders`) writes to it.
2. The Apps Script web app (`gf-vault/scripts/dealer_portal.gs`) serves a public JSON feed at `?feed=1` (public fields only, never cost, serial, seller or notes).
3. `functions/feed.js` (Cloudflare Pages Function at `/feed`) caches that feed for 45s and keeps a last-good copy, so visitors still see inventory if Google is slow or down.
4. The browser tries `/feed`, then the Apps Script feed directly, then `data/inventory.json` (static backup, currently empty), and remembers the last good feed in localStorage.
Every In Stock watch shows; a watch with no Delivered date shows as Coming soon. Blank website price shows "Inquire".

## Founders portal
Hidden `#founders` view frames the Apps Script portal (email plus shared founder password): Dashboard, Inventory, Add watch, Sold, Books (expenses, owner draws, cash and debts). Portal code and deploy notes live in `gf-vault/scripts/dealer_portal.gs`; the repo copy has placeholder password values.

## Checks
`tests/feed.test.mjs` covers the feed function (ok, down with cache, junk with cache, down with no cache). `.github/workflows/check.yml` runs syntax checks, that test, and confirms the versioned files exist on every push.
