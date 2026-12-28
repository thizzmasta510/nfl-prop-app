import assert from "node:assert/strict";
import fs from "node:fs";
import { selectLists as selectRaw, roleShifts, correctedChance, toLedgerRows, evAt, recoverEst, americanOdds } from "../scripts/build_lists.mjs";
import { gradeRows, summarize, normName, makeCloseFn } from "../scripts/ledger.mjs";
const rules = JSON.parse(fs.readFileSync(new URL("../config/rules.json", import.meta.url)));
rules.priced.band = [0.66, 0.75];   // fixed for the rule tests below, whatever the live band is
const base = { team: "AAA", norm: "p", player: "P", side: "Over", line: 9.5, buy: 0.70, model: 0.80, ev: 0.05, hit: { games: 20, share: 0.8 }, vol: 100, injury: null, teammatesOut: [], game: { opp: "BBB", home: true, tip: "2026-12-24T00:00:00Z" } };
const R = (o) => { const x = { ...base, ticker: "T" + Math.random(), ...o }; return "mid" in x ? x : { ...x, mid: x.buy - 0.005 }; };
// The selection rules are tested on the raw model (weight 1) unless a test names a weight.
const selectLists = (rows, ru, o) => selectRaw(rows, ru, { weight: 1, ...o });
const now = Date.parse("2026-12-23T20:00:00Z");

// odds
assert.equal(americanOdds(0.75), "-300"); assert.equal(americanOdds(0.40), "+150");
// EV recompute round trip
const est = recoverEst(0.50, 0.10); assert.ok(Math.abs(evAt(est, 0.50) - 0.10) < 1e-9);
assert.ok(evAt(est, 0.60) < 0.10);
// rules: model 10+ below price is dropped; model slightly below price is kept (one-sided rule)
let s = selectLists([R({ ticker: "a", norm: "a", buy: 0.72, model: 0.60 }), R({ ticker: "b", norm: "b", buy: 0.72, model: 0.65 })], rules, { nowMs: now });
assert.deepEqual(s.priced.map((r) => r.ticker).sort(), ["a", "b"]);   // the priced list ignores the raw model
// +EV: gap of 25+ is set aside
s = selectLists([R({ ticker: "c", norm: "c", buy: 0.40, model: 0.70, ev: 0.20 }), R({ ticker: "d", norm: "d", buy: 0.40, model: 0.60, ev: 0.20 })], rules, { nowMs: now });
assert.deepEqual(s.ev.map((r) => r.ticker), ["d"]);
// volume, started game, pending report, out
s = selectLists([R({ ticker: "v", norm: "v", vol: 10 }), R({ ticker: "g", norm: "g", game: { opp: "B", home: true, tip: "2026-12-23T19:00:00Z" } }), R({ ticker: "r", norm: "r", reportPending: true }), R({ ticker: "o", norm: "o", injury: { status: "Out" } })], rules, { nowMs: now });
assert.equal(s.priced.length, 0); assert.equal(s.dropped.length, 4);
// best rung per player, per-game cap of 3
const many = ["a", "b", "c", "d", "e"].map((n, i) => R({ ticker: n, norm: n, player: n, model: 0.9 - i * 0.01 }));
s = selectLists([...many, R({ ticker: "a2", norm: "a", model: 0.7 })], rules, { nowMs: now });
assert.deepEqual(s.priced.map((r) => r.ticker), ["a", "b", "c"]);
// flagged Unders (20+ min teammate out) go after clean ones in +EV, are labelled in the priced list
const fl = R({ ticker: "f", norm: "f", side: "Under", buy: 0.5, model: 0.6, ev: 0.30, teammatesOut: [{ name: "X", minutes: 30 }], game: { opp: "ZZ", home: true, tip: "2026-12-24T00:00:00Z" } });
const cl = R({ ticker: "k", norm: "k", buy: 0.5, model: 0.6, ev: 0.05, game: { opp: "ZZ", home: true, tip: "2026-12-24T00:00:00Z" } });
s = selectLists([fl, cl], rules, { nowMs: now }); assert.deepEqual(s.ev.map((r) => r.ticker), ["k", "f"]);
// verified price overrides snapshot price and EV falls
s = selectLists([R({ ticker: "x", norm: "x", buy: 0.50, model: 0.70, ev: 0.10 })], rules, { nowMs: now, verified: { x: 0.52 } });
assert.equal(s.ev[0].buy, 0.52); assert.ok(Math.abs(s.ev[0].ev - evAt(0.70, 0.52)) < 1e-9 && s.ev[0].verified);
// a price that moves EV under 3% drops the pick
s = selectLists([R({ ticker: "x", norm: "x", buy: 0.50, model: 0.62, ev: 0.10 })], rules, { nowMs: now, verified: { x: 0.60 } });
assert.equal(s.ev.length, 0);

// grading
assert.equal(normName("Jaren Jackson Jr."), normName("Jaren Jackson")); assert.equal(normName("Luka Dončić"), "luka doncic");
const rows = [
  { id: "1", type: "prop", sport: "NBA", date: "2026-12-23", player: "A B", team: "X", market: "points", side: "Over", line: 9.5, result: null },
  { id: "2", type: "prop", sport: "NBA", date: "2026-12-23", player: "C D", team: "X", market: "points", side: "Under", line: 9.5, result: null },
  { id: "3", type: "prop", sport: "NBA", date: "2026-12-23", player: "E F", team: "X", market: "points", side: "Over", line: 9.5, result: null },
  { id: "4", type: "spread", sport: "NFL", date: "2026-12-20", away: "JAC", home: "HOU", spreadTeam: "JAC", line: 10.5, result: null },
  { id: "5", type: "total", sport: "NFL", date: "2026-12-20", away: "JAC", home: "HOU", side: "Over", line: 40.5, result: null },
];
const nba = { latestGameDate: "2026-12-23", players: [
  { name: "A B", team: "X", date: "2026-12-23", stats: { points: 10 } }, { name: "C D", team: "X", date: "2026-12-23", stats: { points: 12 } }, { name: "G H", team: "X", date: "2026-12-23", stats: { points: 3 } }] };
const games = [{ away_team: "JAX", home_team: "HOU", gameday: "2026-12-20", away_score: "20", home_score: "27" }];
gradeRows(rows, { nba, games, nowMs: Date.parse("2026-12-25T00:00:00Z") });
assert.deepEqual(rows.slice(0, 3).map((r) => r.result), ["W", "L", "void"]);
assert.equal(rows[3].result, "W");   // JAC +10.5, lost by 7
assert.equal(rows[4].result, "W");   // total 47 over 40.5
// summary
const sm = summarize([{ result: "W", ask: 0.5, date: "d1", game: "g1" }, { result: "L", ask: 0.5, date: "d2", game: "g2" }]);
assert.equal(sm.n, 2); assert.equal(sm.edge, 0);

// receiving yards: no hit block, share comes from the log
const recv = { ticker: "rv", norm: "rv", line: 50.5, hit: null, log: [60, 70, 55, 80, 20, 90], buy: 0.70 };
assert.equal(selectLists([R(recv)], rules, { nowMs: now }).priced.length, 1);
assert.equal(selectLists([R({ ...recv, log: [10, 20, 55, 80, 20, 90, 1] })], rules, { nowMs: now }).priced.length, 0);
// each game is logged once, and a logged list uses up its slots
const logged = [{ list: "priced", game: "BBB @ AAA" }];
assert.equal(selectLists([R({ ticker: "z", norm: "z" })], rules, { nowMs: now, logged }).priced.length, 0);
const full = Array.from({ length: 15 }, () => ({ list: "priced", game: "CCC @ DDD" }));
assert.equal(selectLists([R({ ticker: "z", norm: "z" })], rules, { nowMs: now, logged: full }).priced.length, 0);
// window: a game 10h away waits for a later snapshot in automatic runs
assert.equal(selectLists([R({ ticker: "z", norm: "z" })], rules, { nowMs: Date.parse("2026-12-23T14:00:00Z"), maxHoursToTip: 9 }).priced.length, 0);
// NFL rows carry kickoff, not tip
assert.equal(selectLists([R({ ticker: "n", norm: "n", game: { opp: "B", home: true, kickoff: "2026-12-23T19:00:00Z" } })], rules, { nowMs: now }).priced.length, 0);
// closing price: never the list's own snapshot, never one after the start
const T = fs.mkdtempSync("/tmp/clv-");
for (const [d, t, a] of [["2026-12-23", "2057Z", "0.50"], ["2026-12-23", "2330Z", "0.55"], ["2026-12-24", "0100Z", "0.90"]]) {
  fs.mkdirSync(`${T}/${d}/${t}`, { recursive: true }); fs.writeFileSync(`${T}/${d}/${t}/kalshi_KX.json`, JSON.stringify({ markets: [{ ticker: "KX-1", yes_ask_dollars: a, no_ask_dollars: "0.4" }] }));
}
const cf = makeCloseFn(T), cr = { ticker: "KX-1", side: "Over", snapshotAt: "2026-12-23T20:57:56Z", tip: "2026-12-24T00:30:00Z" };
assert.equal(cf(cr), 0.55); assert.equal(cf({ ...cr, tip: "2026-12-23T23:00:00Z" }), null);
// role change: line far above recent output blocks Unders only; a backup QB who took over is caught from his last 2 games
const q = (norm, stat, strike, mid = 0.5) => ({ norm, stat, strike, mid, spread: 0.05 }), gm = (norm, stat, vs) => vs.map((v, i) => ({ norm, week: i + 1, stats: { [stat]: v } }));
const rs = roleShifts([q("lead", "rushing_yards", 60), q("lead", "rushing_yards", 100, 0.1), q("same", "rushing_yards", 60), q("qb", "passing_yards", 200), q("faded", "receptions", 2)],
  [...gm("lead", "rushing_yards", [55, 0, 5, 13]), ...gm("same", "rushing_yards", [50, 70, 60, 40]), ...gm("qb", "passing_yards", [211, 212, 47, 19]), ...gm("faded", "receptions", [6, 7, 5, 6])], rules.roleChange);
assert.deepEqual([...rs.keys()].sort(), ["faded", "lead", "qb"]); assert.ok(rs.get("lead").up && !rs.get("lead").down && rs.get("faded").down);
const rl = (side) => selectLists([R({ ticker: "rc", norm: "lead", side, roleShift: rs.get("lead") })], rules, { nowMs: now }).priced.length;
assert.equal(rl("Under"), 0); assert.equal(rl("Over"), 1);
// corrected hit chance: 0 = price, 1 = model, 0.14 = small nudge; EV and the priced order use it
assert.ok(Math.abs(correctedChance(0.84, 0.72, 0) - 0.72) < 1e-9); assert.equal(correctedChance(0.84, 0.72, 1), 0.84);
assert.ok(Math.abs(correctedChance(0.84, 0.72, 0.14) - 0.74) < 0.002);
const ew = (weight) => selectLists([R({ ticker: "w", norm: "w", buy: 0.40, mid: 0.395, model: 0.60 })], rules, { nowMs: now, weight }).ev.length;
assert.equal(ew(0), 0); assert.equal(ew(1), 1);
const po = selectLists([R({ ticker: "lo", norm: "lo", buy: 0.67, mid: 0.665, model: 0.86 }), R({ ticker: "hi", norm: "hi", buy: 0.75, mid: 0.745, model: 0.76 })], rules, { nowMs: now, weight: 0.14 });
assert.deepEqual(po.priced.map((r) => r.ticker), ["hi", "lo"]);
// an Under with a key teammate out stays on the priced list, labelled
const pf = selectLists([R({ ticker: "pf", norm: "pf", side: "Under", teammatesOut: [{ name: "X", minutes: 30 }] })], rules, { nowMs: now, weight: 0.14 }).priced;
assert.equal(pf.length, 1); assert.ok(pf[0].flag.includes("X"));
// weight is required; weight 0 is the midpoint exactly, even at the ends; a row without a midpoint is dropped, not guessed
assert.throws(() => selectRaw([], rules, { nowMs: now }), /weight/);
for (const m of [0.0005, 0.3, 0.9995]) assert.equal(correctedChance(0.8, m, 0), m);
assert.equal(correctedChance(0.8, null, 0.14), null); assert.equal(correctedChance(undefined, 0.5, 0.14), null);
const nm = selectLists([R({ ticker: "nm", norm: "nm", mid: null })], rules, { nowMs: now, weight: 0.14 });
assert.equal(nm.priced.length, 0); assert.equal(nm.dropped[0].reason, "no midpoint price or model value");
// no +EV list at weight 0, with no fee and no spread, even if the EV minimum were 0
const free = { ...rules, fee: 0, ev: { ...rules.ev, minEv: 0 } };
assert.equal(selectLists([R({ ticker: "z0", norm: "z0", buy: 0.5, mid: 0.5, model: 0.6 })], free, { nowMs: now, weight: 0 }).ev.length, 0);
// the app and the lists use the same fixed weights
const { PRICE_WEIGHT } = await import("../src/nba_board.js");
assert.deepEqual({ NBA: PRICE_WEIGHT.nba, NFL: PRICE_WEIGHT.nfl }, rules.modelWeight);
// reference rows are graded but never enter the running record; +EV rows do
const lr = toLedgerRows({ priced: [{ ...R({ ticker: "p1" }), fair: 0.7, evRaw: 0.1 }], ev: [{ ...R({ ticker: "e1" }), fair: 0.7, evRaw: 0.1 }] }, { sport: "NBA", date: "2026-12-27" });
assert.deepEqual(lr.map((r) => [r.list, r.counted]), [["priced", false], ["ev", true]]);
// the live priced band keeps prices at its edges and drops the cent outside them, whatever the band is
const live = JSON.parse(fs.readFileSync(new URL("../config/rules.json", import.meta.url))).priced.band, lo = Math.ceil(live[0] * 100 - 1e-6), hi = Math.floor(live[1] * 100 + 1e-6);
assert.ok(lo < hi && live[0] > 0 && live[1] < 1);
const inBand = [lo - 1, lo, hi, hi + 1].filter((c) => selectRaw([R({ ticker: "b" + c, norm: "b" + c, buy: c / 100 })], { ...rules, priced: { ...rules.priced, band: live } }, { nowMs: now, weight: 0 }).priced.length);
assert.deepEqual(inBand, [lo, hi]);
assert.deepEqual(live, [0.60, 0.75]);   // locked by the user on 2026-12-28: -300 to -150
console.log("build_lists + ledger tests passed");
