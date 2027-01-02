"""Past Kalshi MLB prop markets with the price before first pitch. Public data, no key. Used by mlb-history.yml.
  python3 mlb/kalshi_history.py --series KXMLBKS --out mlb_KXMLBKS.csv [--max 200]
One row per market: result, volume, and bid/ask at the last hourly reading at or before first pitch, 1 hour and 3 hours earlier."""
import argparse, concurrent.futures as cf, csv, datetime as dt, json, re, sys, threading, time, urllib.error, urllib.parse, urllib.request
from zoneinfo import ZoneInfo
API = "https://api.elections.kalshi.com/trade-api/v2"; MON = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split()
lock = threading.Lock(); nxt = [0.0]; gap = [0.12]
def get(path, **q):
    for k in range(12):
        with lock: w = max(0, nxt[0] - time.time()); nxt[0] = max(nxt[0], time.time()) + gap[0]
        time.sleep(w)
        try:
            j = json.load(urllib.request.urlopen(urllib.request.Request(f"{API}{path}?{urllib.parse.urlencode(q)}", headers={"User-Agent": "prop-research"}), timeout=40))
            with lock: gap[0] = max(0.07, gap[0] * 0.999)      # speed back up while Kalshi is happy
            return j
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if e.code == 429:                      # slow everyone down, not just this request
                with lock: nxt[0] = max(nxt[0], time.time() + 5); gap[0] = min(gap[0] * 1.1, 0.5)
                continue
            if e.code not in (429, 500, 502, 503, 504): raise
        except (urllib.error.URLError, TimeoutError, ConnectionError): pass
        time.sleep(min(2 ** k, 60))
    raise RuntimeError("gave up on " + path)
def start(ev):
    m = re.search(r"-(\d\d)([A-Z]{3})(\d\d)(\d{4})?([A-Z]+\d?)$", ev)
    return dt.datetime(2000 + int(m[1]), MON.index(m[2]) + 1, int(m[3]), int(m[4][:2]), int(m[4][2:]), tzinfo=ZoneInfo("America/New_York")) if m and m[4] else None
def val(c, side):
    x = c.get(side) or {}; v = x.get("close_dollars", x.get("close"))
    return None if v is None else float(v)
def prices(m):
    try: return _prices(m)
    except RuntimeError as e: print(e, flush=True); return 0
def _prices(m):
    s = start(m["event_ticker"])
    if not s: return None
    t = int(s.timestamp()); q = dict(start_ts=t - 30 * 3600, end_ts=t, period_interval=60); tk = m["ticker"]
    j = get(f"/historical/markets/{tk}/candlesticks", **q) if m["_h"] else None
    if not j or not j.get("candlesticks"): j = get(f"/series/{m['_s']}/markets/{tk}/candlesticks", **q) or {}
    cs = sorted(j.get("candlesticks") or [], key=lambda c: c["end_period_ts"]); out = []
    for back in (0, 3600, 10800):
        c = [x for x in cs if x["end_period_ts"] <= t - back]; out += [val(c[-1], "yes_bid"), val(c[-1], "yes_ask")] if c else [None, None]
    return [s.isoformat()] + out
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--series", required=True); ap.add_argument("--out", required=True); ap.add_argument("--max", type=int, default=0); ap.add_argument("--lines", default=""); ap.add_argument("--every", type=int, default=1); a = ap.parse_args()
    M = {}
    for path, h, q in (("/historical/markets", True, {}), ("/markets", False, {"status": "settled"})):
        cur, n = "", 0
        while True:
            j = get(path, series_ticker=a.series, limit=1000, **q, **({"cursor": cur} if cur else {})) or {}
            for m in j.get("markets") or []: m["_h"], m["_s"] = h, a.series; M.setdefault(m["ticker"], m); n += 1
            cur = j.get("cursor") or ""
            if not cur or (a.max and n >= a.max): break
        print(path, n, flush=True)
    L = [m for m in M.values() if m.get("result") in ("yes", "no") and m.get("floor_strike") is not None]; keep = {float(x) for x in a.lines.split("/") if x}
    L = [m for m in L if (not keep or float(m["floor_strike"]) in keep) and (a.every == 1 or (start(m["event_ticker"]) and start(m["event_ticker"]).toordinal() % a.every == 0))]
    L = L[:a.max] if a.max else L
    print("settled markets", len(L), flush=True); miss = fail = 0
    with open(a.out, "w", newline="") as f, cf.ThreadPoolExecutor(10) as ex:
        w = csv.writer(f); w.writerow("ticker,player,line,result,volume,start,bid0,ask0,bid1,ask1,bid3,ask3".split(","))
        for i, (m, p) in enumerate(zip(L, ex.map(prices, L))):
            if p == 0: fail += 1; continue
            if not p: miss += 1; continue
            w.writerow([m["ticker"], (m.get("yes_sub_title") or "").rsplit(":", 1)[0], m["floor_strike"], m["result"], m.get("volume_fp"), *p])
            if i % 2000 == 0: f.flush(); print(time.strftime("%H:%M"), i, round(gap[0], 3), flush=True)
    print("no start time:", miss, "| could not load:", fail)
    if fail > 0.02 * len(L): sys.exit("too many markets failed to load")
