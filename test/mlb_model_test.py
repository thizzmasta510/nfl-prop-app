"""Checks for the MLB model and list code on small made-up games. Run: python3 test/mlb_model_test.py"""
import os, sys, datetime as dt
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "mlb"))
import core, daily, live
H = [x for x in core.HIT]; kind = lambda e: next((i + 1 for i, h in enumerate(H) if h.match(e)), 0)
assert [kind(e) for e in ("S7/L", "D8", "DGR/F", "T9", "HR/78", "H9/L9D", "SB2", "K", "HP", "W", "DI")] == [1, 2, 2, 3, 4, 4, 0, 0, 0, 0, 0]
def game(i, pa): return dict(id=f"G{i}", date=(dt.date(2026, 4, 1) + dt.timedelta(days=i)).isoformat(), y=2026, type="regular", vis="AAA", home="BBB", site="X", ump="u", sp={"0": "pv", "1": "ph"}, lu={"0": [f"v{j}" for j in range(9)], "1": [f"h{j}" for j in range(9)]}, pa=pa, hand={}, name={"pv": "Vic P", "ph": "Hal P", **{f"{t}{j}": f"{t.upper()} {j}" for t in "vh" for j in range(9)}})
pa = [[0, f"v{j%9}", "ph", int(j % 4 == 0), int(j % 5 == 1)] for j in range(24)] + [[1, f"h{j%9}", "pv", int(j % 3 == 0), 4 * int(j == 4)] for j in range(21)]
G = [game(i, pa) for i in range(6)]; K, B = core.features(G); K2, B2 = core.features(G[:5] + [game(5, [])])
drop = ["K", "BF"]; assert K.drop(columns=drop).tail(2).equals(K2.drop(columns=drop).tail(2)), "a game's own result must not reach its features"
c = [x for x in B.columns if x not in ("PA", "n1", "n2", "n3", "n4", "H", "TB", "HR")]; assert B[c].tail(18).equals(B2[c].tail(18))
import json; M = json.load(open(os.path.join(os.path.dirname(__file__), "..", "mlb", "model.json"))); k, b = core.predict_k(M["k"], K2.tail(2)), core.predict_b(M["b"], B2.tail(18))
assert ((k.values > 0) & (k.values < 1)).all() and (k.k4 > k.k6).all() and (b.h1 > b.h2).all() and (b.tb1 > b.tb2).all() and (b.hr1 <= b.tb4 + .01).all()
assert abs(daily.fair(.8, .6, 0) - .6) < 1e-9 and abs(daily.fair(.8, .6, 1) - .8) < 1e-9 and daily.odds(.75) == "-300" and daily.odds(.25) == "+300"
r = lambda p, o, f, **q: dict(dict(player=p, prop="k", over=o, under=1 - o + .02, fair=f, model=f, vol=100, gid="g"), **q); L = daily.pick([r("A", .62, .6), r("A", .7, .69), r("B", .66, .65), r("C", .61, .6), r("D", .74, .73), r("E", .74, .73, vol=3)], dict(band=[.6, .75], size=15, perGame=3, props=["k"]), ("Over",)); assert [x["player"] for x in L] == ["D", "A", "B"]
row = lambda **q: dict(dict(gid="G0", result=None, value=None, prop="k", side="Over", line=6.5, player="Vic P", ask=.5, list="priced"), **q); R = [row(), row(player="H 4", prop="hr", line=.5), row(player="Nobody", prop="h", line=.5), row(gid="zz")]; daily.gr(R, {"G0": G[0]}); assert [x["result"] for x in R] == ["W", "W", "void", None], R
for e in ("strikeout", "strikeout_double_play", "walk", "field_out", "catcher_interf", "grounded_into_double_play"): assert not e.startswith(live.NOT_PA), e
for e in ("caught_stealing_2b", "wild_pitch", "pickoff_1b", "stolen_base_2b"): assert e.startswith(live.NOT_PA), e
print("mlb model tests passed")
