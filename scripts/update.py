#!/usr/bin/env python3
"""Fetch gold + FX history and latest quotes, write data/history.json and data/latest.json.

Runs inside GitHub Actions (standard library only). Sources:
  * Yahoo Finance chart API  - COMEX gold futures (GC=F) and FX pairs, intraday + daily
  * gold-api.com             - live XAU/USD spot (used for latest.json)
  * stooq.com                - daily XAU/USD spot fallback for long ranges
If a source fails, the previous published file (PAGES_URL) is kept so the site never goes blank.
"""
import bisect, csv, io, json, os, sys, time, urllib.request
from datetime import datetime, timezone

OUT = os.path.join(os.path.dirname(__file__), "..", "data")
PAGES_URL = os.environ.get("PAGES_URL", "").rstrip("/")
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
      "Accept": "application/json,text/csv,*/*"}

RANGES = {  # key: (yahoo range, interval)
    "1D": ("1d", "5m"),
    "1W": ("5d", "30m"),
    "1M": ("1mo", "60m"),
    "1Y": ("1y", "1d"),
    "5Y": ("5y", "1wk"),
}
SYMS = {"xau": "GC=F", "eurusd": "EURUSD=X", "usdinr": "INR=X", "usdcny": "CNY=X", "gbpusd": "GBPUSD=X"}


def get(url, timeout=25):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8")


def yahoo(sym, rng, interval):
    last = None
    for host in ("query1", "query2"):
        try:
            url = f"https://{host}.finance.yahoo.com/v8/finance/chart/{urllib.request.quote(sym)}?range={rng}&interval={interval}&includePrePost=true"
            res = json.loads(get(url))["chart"]["result"][0]
            ts = res.get("timestamp") or []
            closes = res["indicators"]["quote"][0].get("close") or []
            pts = [(t, c) for t, c in zip(ts, closes) if c is not None]
            if pts:
                return pts, res.get("meta", {})
        except Exception as e:  # noqa
            last = e
        time.sleep(1)
    raise RuntimeError(f"yahoo {sym} {rng}: {last}")


def align(base_ts, pts):
    """Forward-fill series pts [(t,v)] onto base_ts."""
    ts = [p[0] for p in pts]
    out = []
    for t in base_ts:
        i = bisect.bisect_right(ts, t) - 1
        out.append(pts[max(i, 0)][1])
    return out


def previous(name):
    if not PAGES_URL:
        return None
    try:
        return json.loads(get(f"{PAGES_URL}/data/{name}?t={int(time.time())}"))
    except Exception:
        return None


def stooq_daily():
    txt = get("https://stooq.com/q/d/l/?s=xauusd&i=d")
    rows = list(csv.DictReader(io.StringIO(txt)))
    pts = []
    for r in rows:
        try:
            d = datetime.strptime(r["Date"], "%Y-%m-%d").replace(tzinfo=timezone.utc)
            pts.append((int(d.timestamp()), float(r["Close"])))
        except Exception:
            pass
    return pts


def main():
    os.makedirs(OUT, exist_ok=True)
    prev_hist = previous("history.json") or {}
    history = {"generated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
               "source": "Yahoo Finance: COMEX gold futures GC=F (USD/oz) and FX pairs",
               "ranges": {}}
    latest = {"ts": int(time.time())}
    errors = []

    for key, (rng, iv) in RANGES.items():
        try:
            gold, meta = yahoo(SYMS["xau"], rng, iv)
            base = [p[0] for p in gold]
            block = {"t": base, "xau": [round(p[1], 2) for p in gold]}
            for k, s in SYMS.items():
                if k == "xau":
                    continue
                fx, fmeta = yahoo(s, rng, iv)
                block[k] = [round(v, 5) for v in align(base, fx)]
                if key == "1D":
                    latest[k] = round(fmeta.get("regularMarketPrice") or fx[-1][1], 5)
            history["ranges"][key] = block
            if key == "1D":
                latest["xauFut"] = round(meta.get("regularMarketPrice") or gold[-1][1], 2)
                latest["xauPrevClose"] = meta.get("chartPreviousClose") or meta.get("previousClose")
        except Exception as e:
            errors.append(f"{key}: {e}")
            if key in ("1Y", "5Y"):
                try:  # spot fallback, FX from previous file if any
                    pts = stooq_daily()
                    days = 370 if key == "1Y" else 5 * 366
                    cut = time.time() - days * 86400
                    pts = [p for p in pts if p[0] >= cut]
                    if key == "5Y":
                        pts = pts[::5]
                    if pts:
                        pb = (prev_hist.get("ranges") or {}).get(key)
                        block = {"t": [p[0] for p in pts], "xau": [round(p[1], 2) for p in pts]}
                        for k in ("eurusd", "usdinr", "usdcny", "gbpusd"):
                            if pb and pb.get(k):
                                block[k] = align(block["t"], list(zip(pb["t"], pb[k])))
                        if all(k in block for k in ("eurusd", "usdinr", "usdcny", "gbpusd")):
                            history["ranges"][key] = block
                            continue
                except Exception as e2:
                    errors.append(f"{key} stooq: {e2}")
            pb = (prev_hist.get("ranges") or {}).get(key)
            if pb:
                history["ranges"][key] = pb

    try:  # live spot
        g = json.loads(get("https://api.gold-api.com/price/XAU"))
        latest["xau"] = round(float(g["price"]), 2)
        latest["xauSource"] = "gold-api.com spot"
    except Exception as e:
        errors.append(f"gold-api: {e}")
        if "xauFut" in latest:
            latest["xau"] = latest["xauFut"]
            latest["xauSource"] = "COMEX GC=F (futures)"

    if "xau" not in latest or "eurusd" not in latest:
        old = previous("latest.json")
        if old:
            for k, v in old.items():
                latest.setdefault(k, v)

    history["errors"] = errors
    latest["errors"] = errors
    with open(os.path.join(OUT, "history.json"), "w") as f:
        json.dump(history, f, separators=(",", ":"))
    with open(os.path.join(OUT, "latest.json"), "w") as f:
        json.dump(latest, f, separators=(",", ":"))
    print("ranges:", {k: len(v["t"]) for k, v in history["ranges"].items()})
    print("latest:", latest)
    if not history["ranges"]:
        print("No history could be built", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
