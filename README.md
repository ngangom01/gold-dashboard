# Aurum · Live 24K Gold Dashboard

Live 24-carat gold prices per gram, per San (2.915953 g) and per 10 g / 20 g bar, for Shanghai, Mumbai, Frankfurt, London and New York. Prices are shown in INR, EUR and USD, alongside each market's local currency. A private **My gold** page tracks your own bars, coins, jewellery and gold ETFs in India and Germany.

**Live site:** https://ngangom01.github.io/gold-dashboard/

Works on phone and desktop. On iPhone, use Share → *Add to Home Screen* to open it like an app.

---

## Pages

The bottom tab bar on a phone, or the tabs under the header on desktop, switches between five pages.

| Page | What it shows |
|---|---|
| **Live** | Spot price per gram (headline in the chosen currency, plus the other two), today's change and day high/low (spot-based, per currency), price per troy ounce and per 10 g, 1 San value with a converter (San, g, 10 g, troy oz, tola), live exchange rates, and a 24-hour trading-session timeline for all five markets |
| **Markets** | Buy and sell prices for 1 San, 10 g and 20 g bars in each market, with euro equivalents; open/closed status and countdown; where a 10 g bar costs least; how prices are calculated |
| **History** | Price chart for Day, Week, Month, Year, 5 years and 10 years, in USD, EUR or INR, per 1 g, San or 10 g, with last, change, high, low and range |
| **Bank** | Commerzbank's daily counter prices (Edelmetallkurse Schalter) against the dashboard's spot price at the same moment: premium and discount for every bar size, the day-by-day pattern, and a button to apply the averages to the Frankfurt settings |
| **My gold** | Your personal portfolio (see below) |

**Header controls**
- **Currency:** Local / ₹ INR / € EUR / $ USD. Sets the headline currency, bar prices, the "cheapest" ranking, the San converter, the chart and portfolio totals.
- **Theme:** ◆ Gold (classic dark and gold) or ◎ Jarvis (cyan HUD style). Jarvis adds an animated circular display of live price, today's change, the day's range and which markets are open. Green means up and red means down in both themes.
- **⚙ Pricing assumptions:** each market's local premium, import duty, VAT/GST, dealer premiums (San, 10 g, 20 g) and buy-back discount. Saved per device.

Number fields accept German and English formats, for example `2,5` or `2.5`, and `1.620,50` or `1,620.50`.

---

## My gold: portfolio tracker

- **Item types:** Bar, Coin, Jewellery, **ETF / gold fund**.
- **Fields:** description, where it's kept (India or Germany), weight in **grams or San**, pieces, carat (24K / 22K / 21K / 18K / 14K), purchase date, price paid in **INR or EUR**, and an optional note.
  - For ETFs, enter **units held** and **gold per unit**. Xetra-Gold, EUWAX Gold and Sovereign Gold Bonds hold 1 g per unit; for other funds, check the factsheet.
- **Valuation**
  - Only the fine gold content counts, so 22K = 91.67%.
  - **India:** the Mumbai price, including the import duty in force at each date: 15% since 13 May 2026, 6% from 24 Jul 2024, 15% from 1 Jul 2022, about 10.75% before that.
  - **Germany:** the Frankfurt price.
  - A **Market value / Buy-back value** switch subtracts dealer buy-back discounts. These are not applied to ETFs.
- **Performance:** today, week, month, year and all time, for the total (in the chosen currency) and per country (India in ₹, Germany in €). Also shown: value against amount invested over time, fine gold in grams and San, and gain or loss per piece in green or red.
- **Currency conversion:** INR ↔ EUR at today's live rate.
- **Storage and sync**
  - Holdings are saved in the browser of each device, never in this public repo.
  - **Sync** (button on the My gold page) keeps every device in step through a **private** repo, `ngangom01/gold-portfolio-data`, file `portfolio.json`. Each device needs a fine-grained GitHub token limited to that repo with *Contents: Read and write*. The token is stored only in that device's browser.
  - Changes merge across devices (newest edit wins, deletions carry over). Sync runs on every change, when the page opens, when the app comes back to the foreground, and every 2 minutes while My gold is open.
  - **Export / Import backup** saves or loads a JSON file. Import merges with what's already there.

---

## Where the data comes from

| Data | Source | Refresh |
|---|---|---|
| Live spot XAU/USD | gold-api.com → fallback Coinbase → fallback the site's own feed | every 30 s in the browser while a market is open (5 min otherwise) |
| Live FX (EUR, INR, CNY, GBP) | Coinbase → the site's feed → open.er-api.com | every 60 s |
| Intraday history | the dashboard's own spot snapshots every 15 min (first fill from Yahoo Finance) | 15 min |
| Daily history (10 years) | Yahoo Finance (COMEX GC=F + FX), fallback freegoldapi.com + Frankfurter (ECB) | daily row updated every 15 min |
| Commerzbank counter list | commerzbank.de (Edelmetallkurse Schalter) | checked every 15 min, saved when the date and time on the list change |

**Market prices are estimates.** Free live feeds for each exchange (SGE, MCX, LBMA, Xetra, COMEX) aren't available, so each market's reference price is:

    spot × FX × (1 + local premium) × (1 + import duty)
    buy  = reference × weight × (1 + dealer premium) × (1 + VAT/GST)
    sell = reference × weight × (1 − buy-back discount)

Mumbai includes 15% import duty (10% BCD + 5% AIDC) and 3% GST. Investment gold is VAT-free in Germany and the UK. All of these can be changed under ⚙.

---

## How it runs

```
index.html                 the whole app (HTML/CSS/JS, Chart.js from cdnjs)
icon.svg, favicon.svg       "Au" logo (vector)
icons/                     PNG app icons (iPhone home screen, Android, maskable, favicon)
manifest.webmanifest       app name, icons and colours for Add to Home Screen
scripts/update.py          collects prices, builds history, day stats, Commerzbank list
scripts/commerzbank.py     Commerzbank page parser
data/latest.json           latest spot, FX, previous close, day high/low per currency
data/history.json          chart ranges 1D, 1W, 1M, 1Y, 5Y, 10Y
data/ticks.json            15-min snapshots (last 35 days)
data/daily.json            daily closes (10 years)
data/commerzbank.json      every Commerzbank list collected, with spot at that time
.github/workflows/update.yml
```

The workflow **Update prices & deploy** runs `update.py`, commits `data/` and deploys the site to GitHub Pages. GitHub's own timer is unreliable on new repos, so each run starts the next one about 15 minutes later. A push to `main` also starts a run. Expect a `data: …` commit about every 15 minutes.

**One-time setup:** Settings → Pages → Source: **GitHub Actions**.

**To pause updates:** Actions → *Update prices & deploy* → ⋯ → Disable workflow. **To resume:** enable it again and click *Run workflow*.

---

*Reference estimates for personal use. These are not dealer quotes or financial advice.*
