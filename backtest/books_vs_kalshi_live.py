"""Sportsbooks vs Kalshi, on prices saved at the same time. Runs inside GitHub (books-test.yml) because the sportsbook files are encrypted.
Prints totals only: never a player, a line or a sportsbook price, because this repo and its logs are public.
  python3 books_vs_kalshi_live.py shape|run --books DIR --snaps SNAPSHOT_WORKTREE --results results.json
  python3 books_vs_kalshi_live.py results --out results.json        (player results from every committed version of the trend logs)
RULES, written before the first run (2027-01-02):
 - Books: real sportsbooks only. Kalshi, other prediction markets, exchanges and fixed-payout pick'em apps are left out.
 - A book counts when it has both sides at exactly the Kalshi line. Its margin is removed (power method). Fair = median of 3+ books.
 - Each line is used once, at the last sportsbook snapshot before the game starts. Kalshi ask 5-95c.
 - Paper bet: buy the side whose Kalshi ask is 3+ points below fair. No fee (the fee version is shown next to it).
 - PASS = on the later half of days, both sports together, at least 100 bets and the 95% interval (by game) for hit - price is above 0.
 - Everything else printed is extra detail and cannot turn a fail into a pass.
"""
import argparse, collections, datetime as dt, glob, io, json, math, os, random, re, statistics as st, subprocess, sys, unicodedata, zipfile
SER = {"KXNBAPTS": ("NBA", "points", "points"), "KXNBAREB": ("NBA", "rebounds", "rebounds"), "KXNBAAST": ("NBA", "assists", "assists"), "KXNBA3PT": ("NBA", "threePointersMade", "threes"),
       "KXNFLPASSYDS": ("NFL", "passing_yards", "passing_yards"), "KXNFLRSHYDS": ("NFL", "rushing_yards", "rushing_yards"), "KXNFLRECYDS": ("NFL", "receiving_yards", "receiving_yards"),
       "KXNFLREC": ("NFL", "receiving_receptions", "receptions"), "KXNFLRSHATT": ("NFL", "rushing_attempts", "carries")}
NOT_BOOKS = re.compile(r"kalshi|polymarket|prizepicks|underdog|sleeper|betr|parlayplay|dabble|novig|prophet|sporttrade|matchbook|smarkets|betfairexchange|exchange|unknown|pick6|chalkboard|boom|vivid|hotstreak|onyx|rebet|fliff", re.I)
MARGIN, MINBOOKS, MINBETS, REPS = 0.03, 3, 100, 4000
UTC = dt.timezone.utc

def norm(s):
    s = "".join(c for c in unicodedata.normalize("NFD", str(s or "").lower()) if not unicodedata.combining(c))
    s = re.sub(r"[.'’`,\-_]", " ", s); s = re.sub(r"\b(jr|sr|ii|iii|iv|v)\b", " ", s)
    return " ".join(s.split())
def when(s): return dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
def num(x):
    try: return float(x)
    except (TypeError, ValueError): return None
def implied(o):
    o = num(o)
    if o is None or abs(o) < 100: return None
    return 100 / (o + 100) if o > 0 else -o / (-o + 100)
def devig(a, b, power=True):
    """Chance of side a with the margin removed. None if the pair is not a normal two-sided price."""
    if a is None or b is None or not 0.98 <= a + b <= 1.25: return None
    if not power: return a / (a + b)
    lo, hi = 0.2, 5.0
    for _ in range(60):
        k = (lo + hi) / 2
        if a ** k + b ** k > 1: lo = k
        else: hi = k
    return a ** k
def et_date(t): return (t - dt.timedelta(hours=5)).date().isoformat()     # Nov-Jan is all standard time
def ticker_date(t):
    m = re.search(r"-(\d\d)([A-Z]{3})(\d\d)([A-Z]+)", t); mon = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split().index(m[2]) + 1
    return f"20{m[1]}-{mon:02d}-{m[3]}", m[4]
def nfl_week(d): return (dt.date.fromisoformat(d) - dt.date(2026, 9, 8)).days // 7 + 1

def book_files(d, takens):
    """(snapshot time, league, data). Old files lost their folder, so they are placed by upload time: the newest snapshot up to 30 minutes earlier."""
    idx = {}; bad = 0
    for p in glob.glob(d + "/**/index.json", recursive=True): idx.update(json.load(open(p)))
    for p in sorted(glob.glob(d + "/**/*.zip", recursive=True)):
        c = when(idx[os.path.basename(p)[:-4]]["created"]); t = [x for x in takens if dt.timedelta(0) <= c - x <= dt.timedelta(minutes=30)]
        if not t: bad += 1; continue
        z = zipfile.ZipFile(io.BytesIO(open(p, "rb").read()))
        for n in z.namelist():
            m = re.search(r"sgo_([A-Z]+)\.json$", n)
            if m: yield max(t), m[1], json.loads(z.read(n))
    for p in sorted(glob.glob(d + "/**/sgo_*.json", recursive=True)):
        m = re.search(r"(\d{4}-\d\d-\d\d)/(\d{4})Z/sgo_([A-Z]+)\.json$", p)
        t = [x for x in takens if m and x.strftime("%Y-%m-%d%H%M") == m[1] + m[2]]
        if t: yield t[0], m[3], json.load(open(p))
        else: bad += 1
    if bad: print("sportsbook files without a matching Kalshi snapshot:", bad)

def quotes(ev):
    """{(player, stat, line): {book: {over: odds, under: odds}}} for one game, main and alternate lines."""
    out = collections.defaultdict(lambda: collections.defaultdict(dict))
    for o in ev["props"]:
        if o.get("betTypeID") != "ou" or o.get("periodID") != "game" or o.get("sideID") not in ("over", "under"): continue
        nm = norm((ev["players"].get(o["playerID"]) or {}).get("name") or re.sub(r"_\d+_[A-Z]+$", "", o["playerID"]))
        for bk, q in (o.get("byBookmaker") or {}).items():
            for x in [q] + list(q.get("altLines") or []):
                l, p = num(x.get("overUnder")), implied(x.get("odds"))
                if l is None or p is None or x.get("available") is False: continue
                out[(nm, o["statID"], l)][bk].setdefault(o["sideID"], p)
    return out

def kalshi(snaps, t):
    """{(league, date, player, stat, line): market} at one snapshot."""
    out = {}; d = f"{snaps}/snapshots/{t:%Y-%m-%d}/{t:%H%M}Z"
    for s, (lg, sg, tr) in SER.items():
        p = f"{d}/kalshi_{s}.json"
        if not os.path.exists(p): continue
        for m in json.load(open(p))["markets"]:
            if m.get("floor_strike") is None or ":" not in (m.get("yes_sub_title") or ""): continue
            day, teams = ticker_date(m["event_ticker"]); ya, na, yb = num(m.get("yes_ask_dollars")), num(m.get("no_ask_dollars")), num(m.get("yes_bid_dollars"))
            if ya is None or na is None or yb is None: continue
            out[(lg, day, norm(m["yes_sub_title"].rsplit(":", 1)[0]), sg, float(m["floor_strike"]))] = dict(over=ya, under=na, bid=yb, ev=m["event_ticker"].split("-", 1)[1], teams=teams.replace("JAC", "JAX"), tr=tr, vol=num(m.get("volume_fp")) or 0)
    return out

def build(a):
    takens = sorted(when(json.load(open(p))["takenAt"]) for p in glob.glob(a.snaps + "/snapshots/*/*/manifest.json"))
    R = json.load(open(a.results)); K = {}; lines = {}; C = collections.Counter(); books = collections.Counter()
    for t, lg, data in book_files(a.books, takens):
        C["sportsbook files"] += 1
        if t not in K: K[t] = kalshi(a.snaps, t)
        for ev in data["events"]:
            if not ev.get("startsAt") or when(ev["startsAt"]) <= t: C["games already started"] += 1; continue
            s = when(ev["startsAt"])
            for (nm, stat, l), bq in quotes(ev).items():
                m = K[t].get((lg, et_date(s), nm, stat, l))
                if not m: continue
                C["same line on Kalshi and a book"] += 1
                fair, mult = {}, {}
                for bk, q in bq.items():
                    if NOT_BOOKS.search(bk): continue
                    p = devig(q.get("over"), q.get("under"))
                    if p is not None: fair[bk] = p; mult[bk] = devig(q["over"], q["under"], False)
                if len(fair) < MINBOOKS: C["fewer than 3 books"] += 1; continue
                books.update(fair.keys())
                k = (lg, et_date(s), nm, stat, l)
                if k not in lines or lines[k]["t"] < t:
                    lines[k] = dict(t=t, start=s, lg=lg, day=k[1], game=lg + m["ev"], line=l, fair=st.median(fair.values()), mult=st.median(mult.values()), n=len(fair), k=k, **{x: m[x] for x in ("over", "under", "bid", "tr", "teams", "vol")})
    rows = []
    for k, x in lines.items():
        lg, day, nm, _, l = k; c = R.get(f"{lg}|{nm}|{day if lg == 'NBA' else nfl_week(day)}", [])
        c = [r for r in c if r["team"] in x["teams"] or len(c) == 1]
        if len(c) != 1 or c[0].get(x["tr"]) is None: C["no result (did not play, or not final)"] += 1; continue
        x["y"] = int(c[0][x["tr"]] > l); x["mid"] = (x["bid"] + x["over"]) / 2; rows.append(x)
    return rows, C, books, takens, K

def ci(rows, f, seed=7):
    """Mean of f and its 95% interval, resampling whole games."""
    g = collections.defaultdict(lambda: [0, 0.0])
    for r in rows: g[r["game"]][0] += 1; g[r["game"]][1] += f(r)
    c = list(g.values()); n = sum(x[0] for x in c); rnd = random.Random(seed); e = []
    if len(c) < 5: return (sum(x[1] for x in c) / n if n else 0), None, None
    for _ in range(REPS):
        s = rnd.choices(c, k=len(c)); e.append(sum(x[1] for x in s) / sum(x[0] for x in s))
    e.sort(); return sum(x[1] for x in c) / n, e[int(REPS * .025)], e[int(REPS * .975)]
def bets(rows, margin=MARGIN, key="fair"):
    out = []
    for r in rows:
        for side, f, y in (("over", r[key], r["y"]), ("under", 1 - r[key], 1 - r["y"])):
            if 0.05 <= r[side] <= 0.95 and f - r[side] >= margin - 1e-9: out.append(dict(r, side=side, ask=r[side], f=f, w=y))
    return out
def show(name, b):
    if not b: print(f"{name}: no bets"); return None
    m, lo, hi = ci(b, lambda r: r["w"] - r["ask"]); n = len(b); w = sum(r["w"] for r in b); ask = st.mean(r["ask"] for r in b)
    roi = sum((r["w"] - r["ask"]) / r["ask"] for r in b) / n; fee = st.mean(r["w"] - r["ask"] - .07 * r["ask"] * (1 - r["ask"]) for r in b)
    rng = "too few games for a range" if lo is None else f"[{lo*100:+.1f}, {hi*100:+.1f}]"
    print(f"{name}: {w}-{n-w}, hit {w/n:.1%} vs price {ask:.1%} (books said {st.mean(r['f'] for r in b):.1%}), edge {m*100:+.1f} {rng}, after fee {fee*100:+.1f}, return no fee {roi:+.1%}, games {len({r['game'] for r in b})}")
    return m, lo, hi, n
def L(p): p = min(max(p, .005), .995); return math.log(p / (1 - p))
def S(x): return 1 / (1 + math.exp(-x))
def ll(p, y): return -math.log(p if y else 1 - p)
def mix(r, w): return S(L(r["mid"]) + w * (L(r["fair"]) - L(r["mid"])))

def run(a):
    rows, C, books, takens, K = build(a); days = sorted({r["day"] for r in rows}); half = len(days) // 2; later = set(days[half:])
    for k, v in C.items(): print(f"{k}: {v}")
    print(f"lines tested {len(rows)} (NBA {sum(r['lg']=='NBA' for r in rows)}, NFL {sum(r['lg']=='NFL' for r in rows)}), days {len(days)}: {days[0]} to {days[-1]}, later half starts {days[half]}")
    print("typical books per line:", st.median(r["n"] for r in rows), "| books used:", ", ".join(f"{b} {n}" for b, n in books.most_common()))
    late, early = [r for r in rows if r["day"] in later], [r for r in rows if r["day"] not in later]
    print("\n== THE TEST =="); p = show("Later half, 3+ points under fair", bets(late))
    print("RESULT:", "TOO FEW BETS TO SAY" if not p or p[3] < MINBETS else "PASS" if p[1] is not None and p[1] > 0 else "FAIL")
    print("\n== detail, cannot change the result =="); show("Earlier half", bets(early)); show("All days", bets(rows))
    for lg in ("NBA", "NFL"): show(lg + " all days", bets([r for r in rows if r["lg"] == lg]))
    for s in ("over", "under"): show(s + "s, all days", [b for b in bets(rows) if b["side"] == s])
    for m in (.01, .02, .05): show(f"{m*100:.0f}+ points, all days", bets(rows, m))
    show("Other way to remove the margin, all days", bets(rows, key="mult")); show("Kalshi volume 30+, all days", [b for b in bets(rows) if b["vol"] >= 30])
    print("\n== which price is the better forecast (log loss per 1,000 lines; lower is better) ==")
    q = lambda z: [r for r in z if r["over"] - r["bid"] <= .10 and .05 <= r["mid"] <= .95]
    for nm, z in (("NBA", [r for r in rows if r["lg"] == "NBA"]), ("NFL", [r for r in rows if r["lg"] == "NFL"]), ("both", rows)):
        e, t = q([r for r in z if r["day"] not in later]), q([r for r in z if r["day"] in later])
        if len(e) < 50 or len(t) < 50: print(nm, "too few lines"); continue
        w = min((x / 20 for x in range(-10, 41)), key=lambda w: sum(ll(mix(r, w), r["y"]) for r in e))
        g, lo, hi = ci(t, lambda r: ll(mix(r, 0), r["y"]) - ll(mix(r, w), r["y"]))
        print(f"{nm}: later-half lines {len(t)}, Kalshi {st.mean(ll(mix(r,0),r['y']) for r in t)*1000:.1f}, books {st.mean(ll(mix(r,1),r['y']) for r in t)*1000:.1f}, best weight on books from earlier half {w:.2f}, gain from it {g*1000:+.2f} [{(lo or 0)*1000:+.2f}, {(hi or 0)*1000:+.2f}]")
    print("\n== did Kalshi later move toward the books? (bets above, last Kalshi snapshot before the game, 1+ hour later) =="); mv = []
    for b in bets(rows):
        t = [x for x in takens if b["t"] + dt.timedelta(hours=1) <= x < b["start"]]
        if not t: continue
        x = max(t)
        if x not in K: K[x] = kalshi(a.snaps, x)
        m = K[x].get(b["k"])
        if m: z = (m["bid"] + m["over"]) / 2; mv.append(dict(b, mv=(z - b["mid"]) * (1 if b["side"] == "over" else -1)))
    if mv: m, lo, hi = ci(mv, lambda r: r["mv"]); print(f"{len(mv)} bets, average move toward the books {m*100:+.2f} points" + (f" [{lo*100:+.2f}, {hi*100:+.2f}]" if lo is not None else ""))
    else: print("no later snapshots")

def shape(a):
    """Field names and counts only, to confirm the files are read correctly before any result is seen."""
    takens = sorted(when(json.load(open(p))["takenAt"]) for p in glob.glob(a.snaps + "/snapshots/*/*/manifest.json")); F = collections.Counter(); B = collections.Counter(); S_ = collections.Counter(); n = 0
    for t, lg, d in book_files(a.books, takens):
        n += 1
        for ev in d["events"]:
            for o in ev["props"]:
                S_[(lg, o.get("statID"), o.get("betTypeID"), o.get("periodID"), o.get("sideID"))] += 1
                for b, q in (o.get("byBookmaker") or {}).items():
                    B[b] += 1; F.update(f"{k}:{type(v).__name__}" for k, v in q.items())
                    for x in (q.get("altLines") or [])[:1]: F.update(f"alt.{k}:{type(v).__name__}" for k, v in x.items())
    print("files", n, "\nfields", dict(F), "\nbooks", dict(B)); w = {(v[0], v[1]) for v in SER.values()}
    print("stats used", {"/".join(map(str, k)): v for k, v in S_.items() if k[:2] in w}); print("left out as not a sportsbook:", sorted(b for b in B if NOT_BOOKS.search(b)))
    rows, C, books, _, _ = build(a); print(dict(C), "lines with a result", len(rows))

def results(a):
    R = {}
    for path, lg in (("nba-trend-logs.json", "NBA"), ("trend-logs.json", "NFL")):
        keep = {v[2] for v in SER.values() if v[0] == lg}; hs = subprocess.run(["git", "log", "--format=%H", "--", path], capture_output=True, text=True, check=True).stdout.split()
        for h in hs:                                          # newest first, so corrected stats win
            p = subprocess.run(["git", "show", f"{h}:{path}"], capture_output=True)
            if p.returncode: continue
            for r in json.loads(p.stdout)["players"]:
                if lg == "NBA" and r["date"] < "2026-11-01" or lg == "NFL" and r["season"] != 2026: continue
                k = f"{lg}|{norm(r['name'])}|{r['date'] if lg == 'NBA' else r['week']}"; z = R.setdefault(k, {})
                z.setdefault(r["team"], {"team": r["team"], **{s: r["stats"].get(s) for s in keep}})
    json.dump({k: list(v.values()) for k, v in R.items()}, open(a.out, "w")); print("player games", len(R))

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("mode", choices=["shape", "run", "results"])
    for x in ("books", "snaps", "results", "out"): ap.add_argument("--" + x)
    a = ap.parse_args(); {"shape": shape, "run": run, "results": results}[a.mode](a)
