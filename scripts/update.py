#!/usr/bin/env python3
"""Collect gold + FX prices and build the dashboard's data files (runs in GitHub Actions).

Every run (every 15 min):
  * live XAU/USD spot  : gold-api.com, fallback Coinbase
  * live FX            : Coinbase, fallback open.er-api.com
  -> appended to data/ticks.json (last 35 days) and today's row of data/daily.json

Backfill (only when a file is empty/short):
  * intraday : Yahoo Finance (with cookie+crumb) GC=F + FX
  * daily 5y : Yahoo Finance, fallback freegoldapi.com; FX from Frankfurter (ECB)

Outputs data/history.json (ranges 1D/1W/1M/1Y/5Y) and data/latest.json for the page.
Row format everywhere: [unix_ts, xau_usd_oz, eurusd(USD per EUR), usdinr, usdcny, gbpusd(USD per GBP)]
"""
import http.cookiejar, json, os, sys, time, urllib.error, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import commerzbank
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo

BERLIN = ZoneInfo("Europe/Berlin")
FIRST_LIVE_TS = 1797232318  # first gold-api snapshot (14 Dec 2026 07:11:58 UTC)

DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      "Accept": "application/json,text/plain,*/*", "Accept-Language": "en-US,en;q=0.9"}
NOW = int(time.time())
LOG = []


def log(msg):
    LOG.append(msg)
    print(msg, flush=True)


_cj = http.cookiejar.CookieJar()
_opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(_cj))


def get(url, timeout=20):
    req = urllib.request.Request(url, headers=UA)
    with _opener.open(req, timeout=timeout) as r:
        return r.read().decode("utf-8")


def get_raw(url, timeout=20):
    req = urllib.request.Request(url, headers=dict(UA, Accept="text/html,*/*"))
    with _opener.open(req, timeout=timeout) as r:
        data = r.read()
        cs = r.headers.get_content_charset()
    for enc in ([cs] if cs else []) + ["utf-8", "cp1252"]:
        try:
            return data.decode(enc)
        except Exception:
            pass
    return data.decode("latin-1")


def get_json(url, timeout=20):
    return json.loads(get(url, timeout))


def rd(name, default):
    try:
        with open(os.path.join(DATA, name)) as f:
            return json.load(f)
    except Exception:
        return default


def wr(name, obj):
    with open(os.path.join(DATA, name), "w") as f:
        json.dump(obj, f, separators=(",", ":"))


# ---------------------------------------------------------------- live
def live_spot():
    try:
        return float(get_json("https://api.gold-api.com/price/XAU")["price"]), "gold-api.com"
    except Exception as e:
        log(f"gold-api failed: {e}")
    try:
        return float(get_json("https://api.coinbase.com/v2/exchange-rates?currency=XAU")["data"]["rates"]["USD"]), "Coinbase"
    except Exception as e:
        log(f"coinbase XAU failed: {e}")
    return None, None


def live_fx():
    """returns eurusd, usdinr, usdcny, gbpusd"""
    try:
        r = get_json("https://api.coinbase.com/v2/exchange-rates?currency=USD")["data"]["rates"]
        return 1 / float(r["EUR"]), float(r["INR"]), float(r["CNY"]), 1 / float(r["GBP"]), "Coinbase"
    except Exception as e:
        log(f"coinbase FX failed: {e}")
    try:
        r = get_json("https://open.er-api.com/v6/latest/USD")["rates"]
        return 1 / r["EUR"], r["INR"], r["CNY"], 1 / r["GBP"], "open.er-api.com"
    except Exception as e:
        log(f"open.er-api failed: {e}")
    return None


# ---------------------------------------------------------------- backfill sources
_crumb = None


def yahoo(sym, rng, interval):
    global _crumb
    if _crumb is None:
        try:
            try:
                get("https://fc.yahoo.com")
            except urllib.error.HTTPError:
                pass  # 404 is normal, it still sets the cookie
            _crumb = get("https://query2.finance.yahoo.com/v1/test/getcrumb").strip()
        except Exception as e:
            log(f"yahoo crumb failed: {e}")
            _crumb = ""
    last = None
    for attempt, host in enumerate(("query2", "query1", "query2")):
        try:
            url = (f"https://{host}.finance.yahoo.com/v8/finance/chart/{urllib.request.quote(sym)}"
                   f"?range={rng}&interval={interval}" + (f"&crumb={urllib.request.quote(_crumb)}" if _crumb else ""))
            res = get_json(url)["chart"]["result"][0]
            pts = [(t, c) for t, c in zip(res.get("timestamp") or [], res["indicators"]["quote"][0].get("close") or []) if c]
            if pts:
                return pts
        except Exception as e:
            last = e
        time.sleep(4 * (attempt + 1))
    raise RuntimeError(f"yahoo {sym} {rng}: {last}")


def ffill(base_ts, pts):
    out, j = [], 0
    for t in base_ts:
        while j + 1 < len(pts) and pts[j + 1][0] <= t:
            j += 1
        out.append(pts[j][1])
    return out


def yahoo_rows(rng, interval):
    gold = yahoo("GC=F", rng, interval)
    ts = [p[0] for p in gold]
    cols = [ffill(ts, yahoo(s, rng, interval)) for s in ("EURUSD=X", "INR=X", "CNY=X", "GBPUSD=X")]
    return [[t, round(g, 2)] + [round(c[i], 5) for c in cols] for i, (t, g) in enumerate(gold)]


def frankfurter(start):
    end = datetime.now(timezone.utc).date().isoformat()
    for base in ("https://api.frankfurter.dev/v1", "https://api.frankfurter.app"):
        try:
            j = get_json(f"{base}/{start}..{end}?base=USD&symbols=EUR,INR,CNY,GBP", timeout=40)
            out = []
            for d, r in sorted(j["rates"].items()):
                t = int(datetime.fromisoformat(d).replace(tzinfo=timezone.utc).timestamp())
                out.append((t, (1 / r["EUR"], r["INR"], r["CNY"], 1 / r["GBP"])))
            if out:
                return out
        except Exception as e:
            log(f"frankfurter {base} failed: {e}")
    return []


def freegoldapi(start_ts):
    j = get_json("https://freegoldapi.com/data/latest.json", timeout=40)
    rows = j if isinstance(j, list) else j.get("data", [])
    pts = []
    for r in rows:
        try:
            t = int(datetime.fromisoformat(str(r["date"])[:10]).replace(tzinfo=timezone.utc).timestamp())
            if t >= start_ts:
                pts.append((t, float(r["price"])))
        except Exception:
            pass
    return sorted(pts)


def backfill_daily(years=10):
    try:
        rows = yahoo_rows(f"{years}y", "1d")
        log(f"daily backfill: yahoo {len(rows)} rows")
        return rows
    except Exception as e:
        log(f"daily yahoo failed: {e}")
    start = datetime.now(timezone.utc) - timedelta(days=years * 365 + 10)
    try:
        gold = freegoldapi(int(start.timestamp()))
        fx = frankfurter(start.date().isoformat())
        if gold and fx:
            ts = [p[0] for p in gold]
            fxs = ffill(ts, fx)
            rows = [[t, round(g, 2)] + [round(v, 5) for v in f] for (t, g), f in zip(gold, fxs)]
            log(f"daily backfill: freegoldapi+frankfurter {len(rows)} rows")
            return rows
    except Exception as e:
        log(f"daily freegoldapi failed: {e}")
    return []


def backfill_intraday():
    rows = {}
    for rng, iv in (("1mo", "60m"), ("5d", "30m"), ("1d", "5m")):
        try:
            for r in yahoo_rows(rng, iv):
                rows[r[0]] = r
        except Exception as e:
            log(f"intraday yahoo {rng} failed: {e}")
    log(f"intraday backfill: {len(rows)} rows")
    return [rows[k] for k in sorted(rows)]


# ---------------------------------------------------------------- build
def in_ccy(r):
    """per-ounce price of a row in each currency"""
    xau, eu, inr, cny, gbp = r[1:6]
    return {"USD": xau, "EUR": xau / eu, "INR": xau * inr, "GBP": xau / gbp, "CNY": xau * cny}


def day_stats(ticks):
    """Today's (Europe/Berlin calendar day) previous close, high and low per currency, from live spot rows only."""
    start = int(datetime.now(BERLIN).replace(hour=0, minute=0, second=0, microsecond=0).timestamp())
    spot = [r for r in ticks if r[6] == 1]
    fut = [r for r in ticks if r[6] == 0]
    today = [r for r in spot if r[0] >= start]
    before = [r for r in spot if r[0] < start]
    prev, basis = None, None
    if before:
        prev, basis = in_ccy(before[-1]), "spot"
    else:
        fb = [r for r in fut if r[0] < start]
        if fb:
            ratio = 1.0
            if today:  # convert the futures close to spot terms using the futures/spot gap at first overlap
                near = [r for r in fut if abs(r[0] - today[0][0]) <= 3600]
                if near:
                    n = min(near, key=lambda r: abs(r[0] - today[0][0]))
                    ratio = today[0][1] / n[1]
            prev, basis = {k: v * ratio for k, v in in_ccy(fb[-1]).items()}, "futures close, basis-adjusted"
    rows = [in_ccy(r) for r in today]
    hi = {k: max(x[k] for x in rows) for k in rows[0]} if rows else None
    lo = {k: min(x[k] for x in rows) for k in rows[0]} if rows else None
    rnd = lambda d: {k: round(v, 4) for k, v in d.items()} if d else None
    return {"start": start, "prevClose": rnd(prev), "hi": rnd(hi), "lo": rnd(lo), "basis": basis, "n": len(today)}


def check_alerts(ticks):
    """Background price alerts. GOLD_ALERTS (repo variable), e.g. "EUR<105, EUR>120, INR>13000"
    = price per gram of 24K spot. Sends a push to ntfy.sh/<NTFY_TOPIC> (repo secret) when a level is crossed
    between the previous and the latest live snapshot, so each crossing alerts once."""
    rules, topic = os.environ.get("GOLD_ALERTS", "").strip(), os.environ.get("NTFY_TOPIC", "").strip()
    live = [r for r in ticks if r[6] == 1]
    if not rules or not topic or len(live) < 2:
        return
    a, b = in_ccy(live[-2]), in_ccy(live[-1])
    for rule in rules.replace(";", ",").split(","):
        rule = rule.strip().upper().replace(" ", "")
        for op in ("<", ">"):
            if op in rule:
                ccy, lvl = rule.split(op, 1)
                try:
                    lvl = float(lvl.replace(",", "."))
                except ValueError:
                    continue
                if ccy not in a:
                    continue
                pa, pb = a[ccy] / 31.1034768, b[ccy] / 31.1034768
                crossed = (pa >= lvl > pb) if op == "<" else (pa <= lvl < pb)
                if crossed:
                    msg = f"Gold is now {pb:,.2f} {ccy}/g ({'below' if op == '<' else 'above'} your {lvl:,.2f} alert)"
                    try:
                        req = urllib.request.Request(f"https://ntfy.sh/{topic}", data=msg.encode(), method="POST",
                                                     headers={"Title": "Aurum gold alert", "Tags": "chart_with_downwards_trend" if op == "<" else "chart_with_upwards_trend",
                                                              "Click": "https://ngangom01.github.io/gold-dashboard/"})
                        urllib.request.urlopen(req, timeout=15).read()
                        log(f"alert sent: {ccy}{op}{lvl}")
                    except Exception as e:
                        log(f"alert push failed: {e}")


def thin(rows, step):
    """keep at most one row per `step` seconds (last one wins), always keep the final row"""
    out, bucket = [], None
    for r in rows:
        b = r[0] // step
        if out and b == bucket:
            out[-1] = r
        else:
            out.append(r)
            bucket = b
    return out


def block(rows):
    return {"t": [r[0] for r in rows], "xau": [r[1] for r in rows], "eurusd": [r[2] for r in rows],
            "usdinr": [r[3] for r in rows], "usdcny": [r[4] for r in rows], "gbpusd": [r[5] for r in rows]}


def main():
    os.makedirs(DATA, exist_ok=True)
    ticks = rd("ticks.json", [])
    daily = rd("daily.json", [])

    if len(ticks) < 3:
        seed = backfill_intraday()
        have = {r[0] for r in ticks}
        ticks = sorted(ticks + [r for r in seed if r[0] not in have])
    if len(daily) < 200 or daily[0][0] > NOW - int(9.8 * 365 * 86400):
        bf = backfill_daily()
        if bf:
            have = {r[0] // 86400 for r in daily}
            daily = sorted(daily + [r for r in bf if r[0] // 86400 not in have])

    # mark live spot rows (7th field = 1); older rows without the flag are futures backfill
    ticks = [r if len(r) > 6 else (r + [1] if (r[0] % 60 and r[0] >= FIRST_LIVE_TS) else r + [0]) for r in ticks]

    spot, spot_src = live_spot()
    fx = live_fx()
    latest = rd("latest.json", {})
    if spot and fx:
        row = [NOW, round(spot, 2)] + [round(v, 5) for v in fx[:4]] + [1]
        ticks.append(row)
        day = NOW // 86400 * 86400
        daily = [r for r in daily if r[0] // 86400 != NOW // 86400] + [[day] + row[1:6]]
        # previous close = last daily row before today
        prev = [r for r in daily if r[0] < day]
        latest = {"ts": NOW, "xau": row[1], "xauSource": spot_src, "eurusd": row[2], "usdinr": row[3],
                  "usdcny": row[4], "gbpusd": row[5], "fxSource": fx[4],
                  "xauPrevClose": prev[-1][1] if prev else None}
    else:
        log("live quote unavailable; keeping previous latest.json")
    latest["day"] = day_stats(ticks)
    check_alerts(ticks)

    ticks = [r for r in ticks if r[0] >= NOW - 35 * 86400]
    daily = sorted({r[0] // 86400: r for r in daily}.values(), key=lambda r: r[0])

    # 1D = last 24 h of ticks, but if markets are closed show the last 24 h that had data
    last_t = ticks[-1][0] if ticks else NOW
    day_rows = [r for r in ticks if r[0] >= last_t - 86400]
    if sum(r[6] for r in day_rows) >= 24:  # enough live spot snapshots: drop futures backfill
        day_rows = [r for r in day_rows if r[6] == 1]
    ranges = {
        "1D": block(day_rows),
        "1W": block(thin([r for r in ticks if r[0] >= last_t - 7 * 86400], 1800)),
        "1M": block(thin([r for r in ticks if r[0] >= last_t - 31 * 86400], 3600)),
        "1Y": block([r for r in daily if r[0] >= NOW - 366 * 86400]),
        "5Y": block(thin([r for r in daily if r[0] >= NOW - 5 * 366 * 86400], 7 * 86400)),
        "10Y": block(thin([r for r in daily if r[0] >= NOW - 10 * 366 * 86400], 7 * 86400)),
    }
    ranges = {k: v for k, v in ranges.items() if len(v["t"]) >= 2}
    history = {"generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
               "source": "Live spot snapshots every 15 min (gold-api.com) with Yahoo/freegoldapi backfill; FX Coinbase/ECB",
               "ranges": ranges, "log": LOG[-20:]}
    latest["log"] = LOG[-20:]

    commerzbank.update(lambda url, t: get_raw(url, t), rd, wr, ticks, log)
    wr("ticks.json", ticks)
    wr("daily.json", daily)
    wr("history.json", history)
    wr("latest.json", latest)
    print("ticks", len(ticks), "daily", len(daily), "ranges", {k: len(v["t"]) for k, v in ranges.items()})
    print("latest", {k: v for k, v in latest.items() if k != "log"})


if __name__ == "__main__":
    main()
