"""Commerzbank counter prices (Edelmetallkurse Schalter) -> data/commerzbank.json.

Called from update.py every run; only appends when Commerzbank publishes a new 'Stand'.
Each entry stores the bank's Ankauf (bank buys = your sell) / Verkauf (bank sells = your buy)
per bar, plus the dashboard's own spot (EUR/g) at the quote time, so premiums can be compared.
"""
import html, re
from datetime import datetime
from zoneinfo import ZoneInfo

URL = "https://www.commerzbank.de/rex/de/kurse/kursinfo/Edelmetallkurse_Schalter_HTML_de.html"
OZ = 31.1034768
MONTHS = {m: i + 1 for i, m in enumerate(["januar", "februar", "märz", "april", "mai", "juni", "juli",
                                          "august", "september", "oktober", "november", "dezember"])}
MONTHS["maerz"] = 3
NUM = r"\d{1,3}(?:\.\d{3})*,\d{2}"
BARS = {"1.000 g": 1000, "1000 g": 1000, "500 g": 500, "250 g": 250, "100 g": 100, "50 g": 50,
        "1/1 Unze": OZ, "20 g": 20, "10 g": 10, "5 g": 5, "1 g": 1}


def de_num(s):
    return float(s.replace(".", "").replace(",", "."))


def to_text(raw):
    t = re.sub(r"(?is)<(script|style).*?</\1>", " ", raw)
    t = re.sub(r"(?i)</t[dh]>", " | ", t)
    t = re.sub(r"(?i)</tr>|<br\s*/?>|</p>|</div>", "\n", t)
    t = html.unescape(re.sub(r"<[^>]+>", " ", t)).replace("\xa0", " ")
    return "\n".join(re.sub(r"[ \t]+", " ", l).strip() for l in t.splitlines() if l.strip())


def parse(raw):
    text = to_text(raw)
    stand = None
    m = re.search(r"Stand[^0-9]{0,20}(\d{1,2})\.\s*([A-Za-zäÄ]+)\s+(\d{4})[^0-9]{0,20}(\d{1,2})[:.](\d{2})", text)
    if m and m.group(2).lower() in MONTHS:
        stand = datetime(int(m.group(3)), MONTHS[m.group(2).lower()], int(m.group(1)), int(m.group(4)), int(m.group(5)))
    else:
        m = re.search(r"(\d{1,2})\.(\d{1,2})\.(\d{4})[^0-9]{0,20}(\d{1,2})[:.](\d{2})", text)
        if m:
            stand = datetime(int(m.group(3)), int(m.group(2)), int(m.group(1)), int(m.group(4)), int(m.group(5)))
    bars = {}
    for line in text.splitlines():
        if "Goldbarren" not in line or "Combi" in line:
            continue
        name = line.split("Goldbarren", 1)[1]
        nums = re.findall(NUM, name)
        if len(nums) < 2:
            continue
        label = name.split(nums[0])[0].replace("|", "").strip()
        key = next((k for k in BARS if label == k or label.startswith(k + " ") or label.replace(" ", "") == k.replace(" ", "")), None)
        if not key:
            continue
        a, v = de_num(nums[0]), de_num(nums[1])
        if a > v:
            a, v = v, a
        k = "1 oz" if key == "1/1 Unze" else ("1000 g" if key.startswith("1") and BARS[key] == 1000 else key)
        bars[k] = [a, v]
    if stand:
        stand = stand.replace(tzinfo=ZoneInfo("Europe/Berlin"))
    return stand, bars, text


def update(get, rd, wr, ticks, log):
    """get: url->str, rd/wr: json helpers, ticks: [[ts,xau,eurusd,...]]"""
    try:
        raw = get(URL, 30)
    except Exception as e:
        log(f"commerzbank fetch failed: {e}")
        return
    stand, bars, text = parse(raw)
    if not stand or len(bars) < 3:
        log(f"commerzbank parse failed (stand={stand}, bars={len(bars)}): {text[:400]!r}")
        return
    hist = rd("commerzbank.json", [])
    st = int(stand.timestamp())
    if hist and hist[-1]["standTs"] == st:
        return
    spot = None
    if ticks:
        near = min(ticks, key=lambda r: abs(r[0] - st))
        if abs(near[0] - st) <= 3 * 3600:
            spot = round(near[1] / near[2] / OZ, 3)
    hist.append({"stand": stand.isoformat(), "standTs": st, "spotEurG": spot, "bars": bars})
    wr("commerzbank.json", hist[-400:])
    log(f"commerzbank: new list {stand.isoformat()} with {len(bars)} bars, spot {spot} EUR/g")
