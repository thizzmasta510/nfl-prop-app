"""MLB prop model: strikeouts, hits, total bases, home runs. One code path for testing on past seasons and for the daily run.
A game is a dict: id,date,y,type,vis,home,site,ump,sp{'0','1'},lu{'0','1'},pa[[half,batter,pitcher,strikeout,bases]],hand{id:[bats,throws]},name{id:name}.
'0' = visitors, '1' = home. A game not played yet has pa = []. Features only use games earlier in the list."""
import collections, csv, glob, json, re
import numpy as np, pandas as pd
from scipy.optimize import minimize
from scipy.stats import binom
NO = re.compile(r"^(NP|SB|CS|WP|PB|BK|DI|OA|PO|FLE)")
HIT = [re.compile(x) for x in (r"(S\d|S/|S\.|S$|S!|S\+)", r"(D\d|DGR|D/|D\.|D$)", r"(T\d|T/|T\.|T$)", r"(HR|H/|H\.|H$|H\d)")]
S = lambda x: 1 / (1 + np.exp(-x)); LK = lambda p: np.log(p / (1 - p)); clip = lambda p: np.clip(p, .002, .998)

def retrosheet(root, years):
    G = []
    for y in years:
        hand, name = {}, {}
        for f in glob.glob(f"{root}/seasons/{y}/*.ROS"):
            for r in csv.reader(open(f, encoding="latin1")): name[r[0]] = r[2] + " " + r[1]; hand[r[0]] = [r[3], r[4]]
        for f in sorted(glob.glob(f"{root}/seasons/{y}/*.EV?")):
            g = None
            for r in csv.reader(open(f, encoding="latin1")):
                if r[0] == "id": g = dict(id=r[1], y=y, info={}, sp={}, lu={"0": [], "1": []}, pa=[]); pit = {}; G.append((g, hand, name))
                elif r[0] == "info": g["info"][r[1]] = r[2]
                elif r[0] in ("start", "sub"):
                    if r[0] == "start" and int(r[4]) > 0: g["lu"][r[3]].append(r[1])
                    if r[5] == "1":
                        pit[r[3]] = r[1]
                        if r[0] == "start": g["sp"][r[3]] = r[1]
                elif r[0] == "play" and not NO.match(r[6]):
                    e = r[6]; b = next((i + 1 for i, h in enumerate(HIT) if h.match(e)), 0)
                    g["pa"].append([int(r[2]), r[3], pit[str(1 - int(r[2]))], int(e[0] == "K"), b])
    out = []
    for g, hand, name in G:
        i = g.pop("info")
        if i.get("gametype") == "allstar": continue
        ids = set(g["lu"]["0"] + g["lu"]["1"] + list(g["sp"].values()) + [x for p in g["pa"] for x in p[1:3]])
        out.append(dict(g, date=i["date"].replace("/", "-"), type=i.get("gametype", "regular"), vis=i["visteam"], home=i["hometeam"], site=i["site"], ump=i.get("umphome"),
                        hand={p: hand.get(p, ["R", "R"]) for p in ids}, name={p: name.get(p, p) for p in ids}))
    return sorted(out, key=lambda g: (g["date"], g["id"]))

class Form:
    """Running totals that fade with time: a game `half` days old counts half."""
    def __init__(s, half, n): s.h, s.n, s.v = half, n, {}
    def get(s, k, d):
        a = s.v.get(k); return np.zeros(s.n) if a is None else a[0] * .5 ** ((d - a[1]) / s.h)
    def add(s, k, d, x): s.v[k] = (s.get(k, d) + x, d)

def features(G):
    """(pitcher rows, batter rows)"""
    F = lambda h, n=5: Form(h, n)
    pk, pks, bk, bh, ub, kp, lg, bf, bfs = (F(h, 2) for h in (400, 60, 400, 500, 700, 900, 200, 200, 40))
    bat, batf, bs, pi, pp, bl, pam = F(450), F(45), F(500), F(450), F(900), F(200), F(60, 2); last, cnt, hands = {}, collections.Counter(), {}
    N, NP = np.array([250, 400, 600, 220.]), np.array([500, 700, 900, 400.]); K, B = [], []; sm = lambda x, p, n: (x[:4] + p * n) / (x[4] + n)
    rt = lambda x, p, n: (x[0] + p * n) / (x[1] + n)
    for g in G:
        d = pd.Timestamp(g["date"]).toordinal(); hands.update(g["hand"]); a = lg.get(0, d); L = a[0] / a[1] if a[1] else .225
        a = bl.get(0, d); L4 = a[:4] / a[4] if a[4] > 500 else np.array([.143, .044, .0035, .029]); by = collections.defaultdict(list); bb = collections.defaultdict(list)
        for p in g["pa"]: by[p[2]].append(p); bb[(p[0], p[1])].append(p[4])
        thr = lambda s: hands.get(s, ["R", "R"])[1]
        for t in ("0", "1"):
            sp, o = g["sp"].get(t), "1" if t == "0" else "0"
            if not sp: continue
            z = [p for p in by[sp] if p[0] == int(o)]; x = pk.get(sp, d); pr = rt(x, L, 90); prs = rt(pks.get(sp, d), pr, 60)
            q = [rt(bh.get((h, thr(sp)), d), rt(bk.get(h, d), L, 80), 120) for h in g["lu"][o][:9]]; q = np.mean(q) if q else L
            b1 = rt(bf.get(sp, d), 21.5, 3); b2 = rt(bfs.get(sp, d), b1, 2)
            K.append(dict(id=g["id"], date=g["date"], y=g["y"], p=sp, name=g["name"][sp], team=g["vis" if t == "0" else "home"], opp=g["home" if t == "0" else "vis"], home=int(t), K=sum(p[3] for p in z), BF=len(z), starts=cnt[sp],
                          lp=LK(pr) - LK(L), lps=LK(prs) - LK(pr), lb=LK(q) - LK(L), lu=LK(rt(ub.get(g["ump"], d), L, 600)) - LK(L), lpk=LK(rt(kp.get(g["site"], d), L, 1500)) - LK(L), b1=b1, b2=b2, rest=min(d - last.get(sp, d - 10), 15), lgk=LK(L)))
        pf = sm(pp.get(g["site"], d), L4, 2500)
        for t in ("0", "1"):
            sp = g["sp"].get("1" if t == "0" else "0"); ph = thr(sp); q = sm(pi.get(sp, d), L4, NP)
            for o, b in enumerate(g["lu"][t][:9]):
                m = bb.get((int(t), b), []); r = sm(bat.get(b, d), L4, N); f = sm(batf.get(b, d), r, np.full(4, 120.)); s = sm(bs.get((b, ph), d), r, np.full(4, 250.)); a = pam.get((t, o), d); hb = hands.get(b, ["R", "R"])[0]
                B.append((g["id"], g["date"], g["y"], b, g["name"].get(b, b), g["vis" if t == "0" else "home"], int(t), o + 1, len(m), *[m.count(i) for i in (1, 2, 3, 4)], a[0] / a[1] if a[1] > 5 else 4.5 - .11 * o, int(hb == "B" or hb != ph),
                          *np.log(r / L4), *np.log(f / r), *np.log(s / r), *np.log(q / L4), *np.log(pf / L4), *L4))
                if m: pam.add((t, o), d, np.array([len(m), 1.]))
        for s, z in by.items(): v = np.array([sum(p[3] for p in z), len(z)], float); pk.add(s, d, v); pks.add(s, d, v)
        if g["pa"]:
            for s in g["sp"].values(): v = np.array([len(by[s]), 1.]); bf.add(s, d, v); bfs.add(s, d, v); last[s] = d; cnt[s] += 1
            v = np.array([sum(p[3] for p in g["pa"]), len(g["pa"])], float); ub.add(g["ump"], d, v); kp.add(g["site"], d, v); lg.add(0, d, v)
        for h, b, p, k, x in g["pa"]:
            bk.add(b, d, np.array([k, 1.])); bh.add((b, thr(p)), d, np.array([k, 1.])); v = np.array([x == 1, x == 2, x == 3, x == 4, 1.], float)
            bat.add(b, d, v); batf.add(b, d, v); bs.add((b, thr(p)), d, v); pi.add(p, d, v); pp.add(g["site"], d, v); bl.add(0, d, v)
    c = "id date y b name team home slot PA n1 n2 n3 n4 ePA plat".split() + [a + str(i) for a in ("r", "f", "s", "q", "k", "L") for i in range(4)]
    B = pd.DataFrame(B, columns=c); B["H"] = B.n1 + B.n2 + B.n3 + B.n4; B["TB"] = B.n1 + 2 * B.n2 + 3 * B.n3 + 4 * B.n4; B["HR"] = B.n4
    return pd.DataFrame(K), B

# ---------- strikeouts ----------
FK = ["lp", "lps", "lb", "lu", "lpk", "home"]; OFF = np.arange(-30, 21); KS = range(2, 13)
kx = lambda d: np.c_[np.ones(len(d)), d[FK]]; bfx = lambda d: np.c_[np.ones(len(d)), d.b1, d.b2, d.home, d.rest <= 4, d.rest >= 10, d.starts < 5].astype(float)
def _kdist(m, d):
    p0 = d.lgk.values + kx(d) @ np.array(m["b"]); mm = bfx(d) @ np.array(m["c"]); bb = np.digitize(mm, m["qs"]); n = np.arange(1, 46); out = np.zeros((len(d), 21)); gh, gw = np.polynomial.hermite.hermgauss(9)
    for j in range(len(d)):
        w = np.zeros(45); np.add.at(w, np.clip(np.round(mm[j] + OFF).astype(int), 1, 45) - 1, m["hist"][bb[j]])
        for h, q in zip(gh, gw): out[j] += q / np.sqrt(np.pi) * (w @ binom.pmf(np.arange(21)[None, :], n[:, None], S(p0[j] + m["sd"] * np.sqrt(2) * h)))
    return out
def _platt(p, y):
    x = LK(clip(p)); f = lambda v: np.logaddexp(0, -(2 * y - 1) * (v[0] + v[1] * x)).mean(); return minimize(f, [0., 1.]).x.tolist()
def fit_k(K):
    tr = K[K.BF > 0]; f = lambda b: -(tr.K * np.log(S(tr.lgk.values + kx(tr) @ b)) + (tr.BF - tr.K) * np.log(1 - S(tr.lgk.values + kx(tr) @ b))).sum() / len(tr)
    b = minimize(f, np.zeros(len(FK) + 1)).x; c = np.linalg.lstsq(bfx(tr), tr.BF, rcond=None)[0]; mm = bfx(tr) @ c; res = (tr.BF - mm).values; qs = np.quantile(mm, [.15, .4, .7]); B = np.digitize(mm, qs)
    m = dict(b=b.tolist(), c=c.tolist(), qs=qs.tolist(), sd=.1, hist=[(np.histogram(res[B == i], bins=np.arange(-30.5, 21.5))[0] / (B == i).sum()).tolist() for i in range(4)]); P = _kdist(m, tr)
    m["cal"] = {str(n): _platt(P[:, n:].sum(1), (tr.K >= n).values.astype(float)) for n in KS}; return m
def predict_k(m, K):
    """{line n: chance of n or more strikeouts}"""
    P = _kdist(m, K); return pd.DataFrame({f"k{n}": S(m["cal"][str(n)][0] + m["cal"][str(n)][1] * LK(clip(P[:, n:].sum(1)))) for n in KS}, index=K.index)

# ---------- hits, total bases, home runs ----------
def bx(d, i): return np.c_[np.ones(len(d)), d[f"r{i}"], d[f"f{i}"], d[f"s{i}"], d[f"q{i}"], d[f"k{i}"], d.plat, d.home]
slot = lambda e: np.clip(np.round(e * 4) / 4, 3, 5)
def _bdist(m, d, M=40):
    p = np.c_[[np.exp(np.log(d[f"L{i}"].values) + bx(d, i) @ np.array(m["w"][i])) for i in range(4)]].T; q0 = 1 - p.sum(1); ks = np.array([float(k) for k in m["pa"]]); v = list(m["pa"].values()); w = np.array([v[abs(ks - x).argmin()] for x in slot(d.ePA.values)]).reshape(len(d), 10)
    tb = np.zeros((len(d), M)); tb[:, 0] = 1; h = np.zeros((len(d), 10)); h[:, 0] = 1; o = np.ones(len(d)); TB, HH, NO_HR = w[:, [0]] * tb, w[:, [0]] * h, w[:, 0] * 1.; ph = p.sum(1)[:, None]
    for n in range(1, 10):
        t = tb * q0[:, None]
        for i in range(4): t[:, i + 1:] += tb[:, :-(i + 1)] * p[:, [i]]
        tb = t; h2 = h * (1 - ph); h2[:, 1:] += h[:, :-1] * ph; h = h2; o = o * (1 - p[:, 3]); TB += w[:, [n]] * tb; HH += w[:, [n]] * h; NO_HR = NO_HR + w[:, n] * o
    return {**{f"h{n}": HH[:, n:].sum(1) for n in (1, 2, 3)}, **{f"tb{n}": TB[:, n:].sum(1) for n in range(1, 7)}, "hr1": 1 - NO_HR}
def fit_b(B):
    tr = B[B.PA > 0]; W = []
    for i in range(4):
        x, y, o = bx(tr, i).astype(float), tr[f"n{i+1}"].values.astype(float), np.log(tr[f"L{i}"].values) + np.log(tr.PA.values); pen = np.array([0] + [20] * 7)
        W.append(minimize(lambda b: np.exp(o + x @ b).sum() - (y * (x @ b)).sum() + (pen * b * b).sum() / 2, np.zeros(8), jac=lambda b: x.T @ (np.exp(o + x @ b) - y) + pen * b, method="BFGS").x.tolist())
    e = slot(tr.ePA.values); m = dict(w=W, pa={str(v): (np.bincount(np.minimum(tr.PA[e == v], 9), minlength=10) / (e == v).sum()).tolist() for v in np.unique(e)}); act = {"h": tr.H, "tb": tr.TB, "hr": tr.HR}
    m["cal"] = {c: _platt(p, (act[c[:-1]] >= int(c[-1])).values.astype(float)) for c, p in _bdist(m, tr).items()}; return m
def predict_b(m, B): return pd.DataFrame({c: S(m["cal"][c][0] + m["cal"][c][1] * LK(clip(p))) for c, p in _bdist(m, B).items()}, index=B.index)
