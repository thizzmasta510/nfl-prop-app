"""MLB live data -> the same game records core.py uses. One small request per game, for personal, non-commercial use; nothing raw is published.
  python3 mlb/live.py validate --retro DIR --dates 2026-08-06,2026-09-01     compare converted games with Retrosheet"""
import argparse, collections, concurrent.futures as cf, csv, io, json, sys, time, urllib.request
import core
API = "https://statsapi.mlb.com/api"; REG = "https://raw.githubusercontent.com/chadwickbureau/register/master/data/people-%s.csv"
TEAM = {108: "ANA", 109: "ARI", 110: "BAL", 111: "BOS", 112: "CHN", 113: "CIN", 114: "CLE", 115: "COL", 116: "DET", 117: "HOU", 118: "KCA", 119: "LAN", 120: "WAS", 121: "NYN", 133: "ATH", 134: "PIT", 135: "SDN", 136: "SEA",
        137: "SFN", 138: "SLN", 139: "TBA", 140: "TEX", 141: "TOR", 142: "MIN", 143: "PHI", 144: "ATL", 145: "CHA", 146: "MIA", 147: "NYA", 158: "MIL"}
BASES = {"single": 1, "double": 2, "triple": 3, "home_run": 4}
NOT_PA = ("stolen_base", "caught_stealing", "pickoff", "wild_pitch", "passed_ball", "balk", "other_out", "other_advance", "defensive_indiff", "runner_", "game_advisory", "ejection", "error_no", "no_play", "batter_timeout", "mound_visit", "pitching_sub", "offensive_sub", "defensive_s", "runner", "cs_", "os_")
def get(u, raw=False):
    for k in range(6):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "prop-research (personal)"}), timeout=60).read(); return r.decode() if raw else json.loads(r)
        except Exception:
            if k == 5: raise
            time.sleep(2 ** k)
def ids():
    m = {}
    for x in "0123456789abcdef":
        for r in csv.DictReader(io.StringIO(get(REG % x, True))):
            if r["key_mlbam"] and r["key_retro"]: m[int(r["key_mlbam"])] = r["key_retro"]
    return m
def schedule(a, b):
    j = get(f"{API}/v1/schedule?sportId=1&startDate={a}&endDate={b}&gameType=R,F,D,L,W&hydrate=probablePitcher,lineups")
    return [g for d in j.get("dates", []) for g in d["games"] if g["teams"]["away"]["team"]["id"] in TEAM and g["teams"]["home"]["team"]["id"] in TEAM]
def sites(G):
    """Home park per team: the most common one in its latest season."""
    y = max(g["y"] for g in G); c = collections.defaultdict(collections.Counter)
    for g in G:
        if g["y"] == y: c[g["home"]][g["site"]] += 1
    return {t: x.most_common(1)[0][0] for t, x in c.items()}
def base(g, M, site):
    h = TEAM[g["teams"]["home"]["team"]["id"]]; d = g["officialDate"]
    return dict(id=f"{h}{d.replace('-', '')}{g.get('gameNumber', 1) if g.get('doubleHeader', 'N') != 'N' else 0}", y=int(d[:4]), date=d, type="regular" if g["gameType"] == "R" else "post", vis=TEAM[g["teams"]["away"]["team"]["id"]], home=h, site=site.get(h, h), ump=None, sp={}, lu={"0": [], "1": []}, pa=[], hand={}, name={}, pk=g["gamePk"], start=g["gameDate"])
def finished(g, M, site):
    f = "gameData,players,id,fullName,batSide,pitchHand,code,liveData,plays,allPlays,result,type,eventType,about,halfInning,isComplete,matchup,batter,pitcher,boxscore,teams,away,home,pitchers,battingOrder,person,officials,official,officialType"
    j = get(f"{API}/v1.1/game/{g['gamePk']}/feed/live?fields={f}"); o = base(g, M, site); k = lambda i: M.get(i, f"m{i}"); box = j["liveData"]["boxscore"]
    for p in j["gameData"]["players"].values(): i = k(p["id"]); o["name"][i] = p["fullName"]; o["hand"][i] = [{"S": "B"}.get(p.get("batSide", {}).get("code"), p.get("batSide", {}).get("code", "R")), p.get("pitchHand", {}).get("code", "R")]
    for t, s in (("0", "away"), ("1", "home")):
        T = box["teams"][s]; o["sp"][t] = k(T["pitchers"][0]) if T["pitchers"] else None
        o["lu"][t] = [k(p["person"]["id"]) for p in sorted((p for p in T["players"].values() if str(p.get("battingOrder", "1")).endswith("00")), key=lambda p: int(p["battingOrder"]))]
    o["ump"] = next((str(x["official"]["id"]) for x in box.get("officials", []) if x["officialType"] == "Home Plate"), None)
    for p in j["liveData"]["plays"]["allPlays"]:
        e = (p.get("result") or {}).get("eventType")
        if not e or not p["about"].get("isComplete") or e.startswith(NOT_PA): continue
        o["pa"].append([int(p["about"]["halfInning"] == "bottom"), k(p["matchup"]["batter"]["id"]), k(p["matchup"]["pitcher"]["id"]), int(e.startswith("strikeout") or e.startswith("strike_out")), BASES.get(e, 0)])
    return o
def upcoming(g, M, site, known):
    """A game not started: probable pitchers and, when posted, lineups. `known` gives batting/throwing hands from earlier games."""
    o = base(g, M, site); L = g.get("lineups") or {}; k = lambda i: M.get(i, f"m{i}")
    for t, s in (("0", "away"), ("1", "home")):
        p = g["teams"][s].get("probablePitcher")
        if p: o["sp"][t] = k(p["id"]); o["name"][k(p["id"])] = p["fullName"]
        for p in L.get(s + "Players") or []: o["lu"][t].append(k(p["id"])); o["name"][k(p["id"])] = p["fullName"]
        if len(o["lu"][t]) != 9: o["lu"][t] = []
    o["hand"] = {i: known[i] for i in o["name"] if i in known}; return o
def done(g): return g["status"]["abstractGameState"] == "Final" and g["status"]["detailedState"] in ("Final", "Game Over", "Completed Early")
def validate(a):
    G = {g["id"]: g for g in core.retrosheet(a.retro, [2026])}; site = sites(list(G.values())); M = ids(); C = collections.Counter()
    for d in a.dates.split(","):
        for g in schedule(d, d):
            if not done(g): C["not final"] += 1; continue
            x = finished(g, M, site); r = G.get(x["id"]); C["games"] += 1
            if not r: C["no Retrosheet game"] += 1; print("missing", x["id"]); continue
            for w in ("vis", "home", "sp", "lu"): C[w + (" same" if x[w] == r[w] else " DIFFERENT")] += 1
            s = lambda z, i: collections.Counter((p[i], v) for p in z["pa"] for v in [("PA", 1)]) ; C["plate appearances"] += len(r["pa"])
            A, B = (collections.Counter((p[0], p[1], p[3], p[4]) for p in z["pa"]) for z in (x, r)); diff = sum(((A - B) + (B - A)).values()); C["batter results different"] += diff
            A, B = (collections.Counter((p[2], p[3]) for p in z["pa"]) for z in (x, r)); C["pitcher results different"] += sum(((A - B) + (B - A)).values())
            if diff: print(x["id"], "differs", diff)
            C["hands DIFFERENT"] += sum(x["hand"][i] != h for i, h in r["hand"].items() if i in x["hand"]); C["players"] += len(r["hand"])
    print(json.dumps(C, indent=1))
if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("mode", choices=["validate"]); p.add_argument("--retro"); p.add_argument("--dates"); validate(p.parse_args())
