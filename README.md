# Aurum · Live 24K Gold Dashboard

Live 24-carat gold prices per gram, 1 San (2.99 g), and 10 g / 20 g bars. It covers Shanghai, Mumbai, Frankfurt, London and New York, with prices in local currency, INR, EUR and USD.

**Live site:** https://ngangom01.github.io/gold-dashboard/

## How it works
- **Live spot price (in the browser, every 30 s while a market is open):** gold-api.com first, then Coinbase XAU, then this site's own feed.
- **Live exchange rates (every 60 s):** Coinbase first, then this site's feed (Yahoo), then open.er-api.com.
- **History (Day / Week / Month / Year / 5Y):** `scripts/update.py` runs in GitHub Actions every 15 minutes. It pulls COMEX gold futures (GC=F) and FX history from Yahoo Finance, writes `data/history.json` and `data/latest.json`, and deploys to GitHub Pages.
- **Market prices** are estimates: spot × FX × (1 + local premium) × (1 + import duty). The buy price adds a dealer premium plus VAT or GST. The sell price subtracts a buy-back discount. You can edit every assumption under ⚙ in the app. It is saved per device.

## Setup (one time)
Settings → Pages → Build and deployment → Source: **GitHub Actions**. Then go to Actions → "Update prices & deploy" → Run workflow.

Note: GitHub pauses scheduled workflows after 60 days with no repo activity. If that happens, re-enable the workflow in the Actions tab.
