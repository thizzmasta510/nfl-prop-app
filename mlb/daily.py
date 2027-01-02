"""Daily MLB run. Reference lists only.
  train  --retro DIR                         fit on every season before the current one, write mlb/model.json
  board  --retro DIR --cache DIR --out DIR   today's board, lists and ledger rows (OUT = checkout of the snapshots branch)
  grade  --retro DIR --cache DIR --out DIR   grade past rows and write the report
  replay --retro DIR --prices DIR --date D --out DIR   rebuild a past day from saved prices, using only earlier games"""
import argparse, collections, csv, datetime as dt, json, os, random, re, sys
import numpy as np, pandas as pd
import core, live
import kalshi_history as kh
HERE = os.path.dirname(os.path.abspath(__file__)); CFG = json.load(open(f"{HERE}/../config/mlb.json")); UTC = dt.timezone.utc; ET = kh.ZoneInfo("America/New_York")
SER = {"KXMLBKS": "k", "KXMLBHIT": "h", "KXMLBTB": "tb", "KXMLBHR": "hr"}; WORD = {"k": "strikeouts", "h": "hits", "tb": "total bases", "hr": "home runs"}; ACT = {"h": "H", "tb": "TB", "hr": "HR"}
SHOW = {"ANA": "LAA", "CHA": "CWS", "CHN": "CHC", "KCA": "KC", "LAN": "LAD", "NYA": "NYY", "NYN": "NYM", "SDN": "SD", "SFN": "SF", "SLN": "STL", "TBA": "TB", "WAS": "WSH"}
def norm(s):
    import unicodedata
    s = "".join(c for c in unicodedata.normalize("NFD", str(s).lower()) if not unicodedata.combining(c)); return " ".join(re.sub(r"\b(jr|sr|ii|iii|iv)\b", " ", re.sub(r"[.'’,\-]", " ", s)).split())
odds = lambda p: f"-{round(100*p/(1-p))}" if p >= .5 else f"+{round(100*(1-p)/p)}"
def fair(model, mid, w): return float(core.S(core.LK(mid) + w * (core.LK(model) - core.LK(mid))))
def season(a, today):
    """Finished games of this season, kept in the job cache so each is requested once."""
    os.makedirs(a.cache, exist_ok=True); f = f"{a.cache}/games_{today.year}.json"; have = {g["pk"]: g for g in (json.load(open(f)) if os.path.exists(f) else [])}
    G = core.retrosheet(a.retro, range(2022, 2100)); G = [g for g in G if g["y"] < today.year or not have]; M, st = live.ids(), live.sites(G)
    S_ = live.schedule(min(f"{today.year}-03-01", today.isoformat()), (today + dt.timedelta(days=1)).isoformat()); new = [g for g in S_ if live.done(g) and g["gamePk"] not in have and g["officialDate"] <= today.isoformat()]
    G = [g for g in G if g["y"] < today.year]
    with live.cf.ThreadPoolExecutor(4) as ex:
        for g in ex.map(lambda g: live.finished(g, M, st), new): have[g["pk"]] = g
    json.dump(list(have.values()), open(f, "w")); print("season games", len(have), "new", len(new)); return sorted(G + list(have.values()), key=lambda g: (g["date"], g["id"])), S_, M, st
def markets():
    """Open Kalshi markets for the four props."""
    out = []
    for s, kind in SER.items():
        cur = ""
        while True:
            j = kh.get("/markets", series_ticker=s, status="open", limit=1000, **({"cursor": cur} if cur else {})) or {}
            for m in j.get("markets") or []:
                f = lambda k: float(m.get(k) or 0)
                if m.get("floor_strike") is None or ":" not in (m.get("yes_sub_title") or ""): continue
                out.append(dict(kind=kind, n=int(m["floor_strike"] + .5), player=m["yes_sub_title"].rsplit(":", 1)[0], ticker=m["ticker"], start=kh.start(m["event_ticker"]), bid=f("yes_bid_dollars"), ask=f("yes_ask_dollars"), vol=f("volume_fp")))
            cur = j.get("cursor") or ""
            if not cur: break
    return out
def score(G, games, mk, model, guessed, started=lambda g: False):
    """Join model chances for the given game ids to the markets."""
    K, B = core.features(G); K, B = K[K.id.isin(games)], B[B.id.isin(games)]; K = pd.concat([K, core.predict_k(model["k"], K)], axis=1) if len(K) else K; B = pd.concat([B, core.predict_b(model["b"], B)], axis=1) if len(B) else B
    ix = collections.defaultdict(list)
    for r in K.to_dict("records"): ix[("k", norm(r["name"]), r["date"])].append(r)
    for r in B.to_dict("records"):
        if (r["id"], str(r["home"])) not in guessed: ix[("b", norm(r["name"]), r["date"])].append(r)
    info = {g["id"]: g for g in G if g["id"] in games}; rows = []; C = collections.Counter()
    for m in mk:
        if not m["start"]: continue
        z = ix.get(("k" if m["kind"] == "k" else "b", norm(m["player"]), m["start"].date().isoformat()), []); z = [r for r in z if not info[r["id"]].get("start") or abs((live_time(info[r["id"]]["start"]) - m["start"]).total_seconds()) < 5400]
        if len(z) != 1: C["no lineup/starter match"] += 1; continue
        r = z[0]; c = f"{m['kind']}{m['n']}"; g = info[r["id"]]
        if c not in r or not (0 < m["bid"] < m["ask"] < 1) or m["ask"] - m["bid"] > CFG["maxSpread"] + 1e-9: C["no usable price"] += 1; continue
        if started(g): C["already started"] += 1; continue
        mid = (m["bid"] + m["ask"]) / 2; p = float(r[c]); f = fair(p, mid, CFG["weight"][m["kind"]]); opp = "0" if r["home"] else "1"
        rows.append(dict(player=r["name"], team=SHOW.get(r["team"], r["team"]), game=f"{SHOW.get(g['vis'], g['vis'])} @ {SHOW.get(g['home'], g['home'])}", gid=g["id"], start=m["start"].astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"), prop=m["kind"], line=m["n"] - .5, over=round(m["ask"], 4), under=round(1 - m["bid"], 4), mid=round(mid, 4), model=round(p, 4), fair=round(f, 4), vol=round(m["vol"]), ticker=m["ticker"],
                         note="opposing lineup not posted" if m["kind"] == "k" and (r["id"], opp) in guessed else ""))
    print("rows", len(rows), dict(C)); return rows
def live_time(s): return dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
def pick(rows, rule, sides, taken=()):
    """Best line per player inside the band, ranked by hit chance, with a cap per game."""
    o = []
    for r in rows:
        if r["prop"] not in rule["props"] or r["vol"] < CFG["minVolume"] or r["gid"] in taken: continue
        for s in sides:
            ask, f, m = (r["over"], r["fair"], r["model"]) if s == "Over" else (r["under"], 1 - r["fair"], 1 - r["model"])
            if rule["band"][0] - 1e-9 <= ask <= rule["band"][1] + 1e-9: o.append(dict(r, side=s, ask=ask, fair=round(f, 4), model=round(m, 4)))
    o.sort(key=lambda r: (-r["fair"], -r["model"])); seen, pg, out = set(), collections.Counter(), []
    for r in o:
        if r["player"] in seen or pg[r["gid"]] >= rule["perGame"] or len(out) >= rule["size"]: continue
        seen.add(r["player"]); pg[r["gid"]] += 1; out.append(r)
    return out
def write(a, rows, date, now, log=True):
    for d in ("lists", "ledger", "mlb"): os.makedirs(f"{a.out}/{d}", exist_ok=True)
    LF = f"{a.out}/ledger/mlb.jsonl"; L = [json.loads(x) for x in open(LF)] if os.path.exists(LF) else []; near = [r for r in rows if 0 < (live_time(r["start"]) - now).total_seconds() <= CFG["maxHoursToStart"] * 3600]; lists = {}
    for name, sides in (("priced", ("Over", "Under")), ("longshots", ("Over",))):
        mine = [r for r in L if r["date"] == date and r["list"] == name]; rule = dict(CFG[name]); rule["size"] -= len(mine); new = pick(near, rule, sides, {r["gid"] for r in L if r["date"] == date and r["list"] == name})
        for r in new: mine.append(dict(id=f"{date}|MLB|{name}|{r['ticker']}", date=date, sport="MLB", type="prop", list=name, **{k: r[k] for k in ("player", "team", "game", "gid", "prop", "side", "line", "ask", "model", "fair", "ticker", "note")}, start=r["start"], counted=False, result=None, value=None, pricedAt=now.strftime("%Y-%m-%dT%H:%M:%SZ"), rulesVersion=CFG["version"]))
        lists[name] = sorted(mine, key=lambda r: (-r["fair"], -r["model"])); ids = {r["id"] for r in L}; L += [r for r in mine if r["id"] not in ids]
    if log: open(LF, "w").write("".join(json.dumps(r) + "\n" for r in L))
    T = lambda s: live_time(s).astimezone(ET).strftime("%-I:%M %p"); M = [f"# MLB lists {date}", "", "Reference tables, not picks. Odds are American, fee ignored. Hit chance = the Kalshi midpoint, moved toward the model only as far as the price tests support (config/mlb.json). Raw model = the model alone. Batters appear once the lineup is posted. No list here has been shown to beat its price."]
    for name, t in (("priced", "Priced lines (reference, not picks)"), ("longshots", "Home run long shots (reference; most will lose)")):
        M += ["", f"## {t}: {len(lists[name])}", "", "| # | Pick | Team | Game | Start ET | Buy | Odds | Hit chance | Raw model | Note |", "|---|---|---|---|---|---|---|---|---|---|"]
        M += [f"| {i+1} | {r['player']} {r['side']} {r['line']} {WORD[r['prop']]} | {r['team']} | {r['game']} | {T(r['start'])} | {r['ask']*100:.0f}c | {odds(r['ask'])} | {r['fair']:.0%} | {r['model']:.0%} | {r['note']} |" for i, r in enumerate(lists[name])]
    if any(lists.values()): open(f"{a.out}/lists/MLB_{date}.md", "w").write("\n".join(M) + "\n"); json.dump(lists, open(f"{a.out}/lists/MLB_{date}.json", "w"), indent=1)
    json.dump(dict(date=date, generatedAt=now.strftime("%Y-%m-%dT%H:%M:%SZ"), weight=CFG["weight"], rows=rows), open(f"{a.out}/mlb/board.json", "w")); print("\n".join(M)); return lists
def board(a):
    now = dt.datetime.now(UTC); today = now.astimezone(ET).date(); G, S_, M, st = season(a, today); model = json.load(open(f"{HERE}/model.json")); hands, last = {}, {}
    for g in G:
        hands.update(g["hand"]); last.update({g["vis"]: g["lu"]["0"], g["home"]: g["lu"]["1"]})
    games, guessed = [], set()
    for s in S_:
        if s["officialDate"] != today.isoformat() or s["status"]["abstractGameState"] != "Preview" or live_time(s["gameDate"]) <= now: continue
        g = live.upcoming(s, M, st, hands)
        for t, tm in (("0", g["vis"]), ("1", g["home"])):
            if not g["lu"][t]:
                guessed.add((g["id"], t)); g["lu"][t] = list(last.get(tm, []))
                for i in g["lu"][t]: g["name"].setdefault(i, i); g["hand"].setdefault(i, hands.get(i, ["R", "R"]))
        games.append(g)
    print("games left today", len(games), "| lineups not posted", len(guessed))
    if not games: return
    mk = markets(); print("Kalshi markets", len(mk))
    if mk: write(a, score(G + games, {g["id"] for g in games}, mk, model, guessed), today.isoformat(), now)
def grade(a):
    LF = f"{a.out}/ledger/mlb.jsonl"
    if not os.path.exists(LF): print("no MLB rows yet"); return
    L = [json.loads(x) for x in open(LF)]; G = {g["id"]: g for g in season(a, dt.datetime.now(UTC).astimezone(ET).date())[0]}; gr(L, G)
    open(LF, "w").write("".join(json.dumps(r) + "\n" for r in L)); open(f"{a.out}/ledger/MLB_REPORT.md", "w").write(rep(L))
def gr(L, G):
    for r in L:
        g = G.get(r["gid"])
        if r["result"] or not g or not g["pa"]: continue
        n = norm(r["player"]); starters = [p for p in g["sp"].values()] if r["prop"] == "k" else g["lu"]["0"] + g["lu"]["1"]; i = [p for p in starters if norm(g["name"].get(p, "")) == n]
        z = [p for p in g["pa"] if i and p[2 if r["prop"] == "k" else 1] == i[0]]
        if not z: r["result"] = "void"; continue      # did not start, or started and never batted/faced anyone
        b = [p[4] for p in z]; v = {"k": sum(p[3] for p in z), "h": sum(x > 0 for x in b), "tb": sum(b), "hr": b.count(4)}[r["prop"]]; r["value"] = v; r["result"] = "W" if (v > r["line"]) == (r["side"] == "Over") else "L"
def rep(L):
    o = ["# MLB results (reference lists, not in the NFL/NBA record)", "", "Edge = hit rate minus average buy price, no fee. The interval resamples whole games.", "", "| List | W-L | Hit | Avg price | Edge (pts) | 95% interval | Return |", "|---|---|---|---|---|---|---|"]
    def line(t, z):
        z = [r for r in z if r["result"] in ("W", "L")]
        if not z: return
        by = collections.defaultdict(list); [by[r["gid"]].append((r["result"] == "W") - r["ask"]) for r in z]; c = list(by.values()); R = random.Random(7); e = sorted(sum(map(sum, s)) / sum(map(len, s)) for s in (R.choices(c, k=len(c)) for _ in range(2000))); w = sum(r["result"] == "W" for r in z); p = sum(r["ask"] for r in z) / len(z)
        o.append(f"| {t} | {w}-{len(z)-w} | {w/len(z):.1%} | {p:.1%} | {100*(w/len(z)-p):+.1f} | {f'{100*e[50]:+.1f} to {100*e[1949]:+.1f}' if len(c) > 4 else '-'} | {sum(((r['result']=='W')-r['ask'])/r['ask'] for r in z)/len(z):+.1%} |")
    line("Priced lines", [r for r in L if r["list"] == "priced"])
    for k in ("k", "h", "tb"): line(f"- {WORD[k]}", [r for r in L if r["list"] == "priced" and r["prop"] == k])
    line("Home run long shots", [r for r in L if r["list"] == "longshots"]); o += ["", f"Waiting for a result: {sum(not r['result'] for r in L)}. Void: {sum(r['result'] == 'void' for r in L)}."]; return "\n".join(o) + "\n"
def replay(a):
    G = [g for g in core.retrosheet(a.retro, range(2022, 2027)) if g["date"] <= a.date]; model = json.load(open(a.model or f"{HERE}/model.json")); today = {g["id"]: g for g in G if g["date"] == a.date}; mk = []
    for s, kind in SER.items():
        f = f"{a.prices}/{s}.csv"
        for r in csv.DictReader(open(f)) if os.path.exists(f) else []:
            if r["start"][:10] == a.date and r["bid1"] and r["ask1"]: mk.append(dict(kind=kind, n=int(float(r["line"]) + .5), player=r["player"], ticker=r["ticker"], start=dt.datetime.fromisoformat(r["start"]), bid=float(r["bid1"]), ask=float(r["ask1"]), vol=float(r["volume"] or 0)))
    blank = [dict(g, pa=[]) if g["id"] in today else g for g in G]; rows = score(blank, set(today), mk, model, set()); now = min(live_time(r["start"]) for r in rows) - dt.timedelta(hours=1) if rows else dt.datetime.now(UTC); CFG["maxHoursToStart"] = 24
    write(a, rows, a.date, now); LF = f"{a.out}/ledger/mlb.jsonl"; L = [json.loads(x) for x in open(LF)]; gr(L, today); open(LF, "w").write("".join(json.dumps(r) + "\n" for r in L)); print(rep(L))
def train(a):
    G = core.retrosheet(a.retro, range(2022, 2100)); K, B = core.features(G); y = K.y.max(); m = dict(trainedOn=f"2023-{y}", k=core.fit_k(K[K.y >= 2023]), b=core.fit_b(B[B.y >= 2023])); json.dump(m, open(f"{HERE}/model.json", "w")); print("trained", m["trainedOn"])
if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("mode", choices=["train", "board", "grade", "replay"]); [p.add_argument("--" + x) for x in ("retro", "cache", "out", "prices", "date", "model")]; a = p.parse_args(); globals()[a.mode](a)
