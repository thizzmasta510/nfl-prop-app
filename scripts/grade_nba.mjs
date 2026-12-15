// Grades every NBA candidate from the saved Kalshi snapshots against final box scores,
// then refreshes a calibration table. Reads: src/*, nba-trend-logs.json (main branch) and the
// snapshots branch. Writes only prices, model estimates and outcomes (no account or sportsbook data).
// Usage: node scripts/grade_nba.mjs --snap _snap/snapshots --out _snap/results
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const APP = path.resolve(arg("app", "."));
const SNAP = path.resolve(arg("snap", "_snap/snapshots"));
const OUT = path.resolve(arg("out", "_snap/results"));
const imp = (f) => import(pathToFileURL(path.join(APP, "src", f)).href);
const { buildNbaBoard, parseKalshiMarket, KALSHI_NBA_SERIES } = await imp("nba_board.js");
const { teamContext } = await imp("nba_model.js");
const full = JSON.parse(fs.readFileSync(path.join(APP, "nba-trend-logs.json"), "utf8"));
const season = Number(full.season);
const latest = String(full.latestGameDate || "");
fs.mkdirSync(path.join(OUT, "nba"), { recursive: true });

const etFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
const etDate = (ms) => etFmt.format(new Date(ms));          // handles daylight saving
const todayET = etDate(Date.now());                          // never grade a day that is not over
const outcome = new Map();
for (const p of full.players) if (!p.seasonType || p.seasonType === "Regular Season") outcome.set(p.norm + "|" + p.date, p);
const cache = {};
function docFor(d) {
  if (cache[d]) return cache[d];
  const dow = new Date(d + "T12:00:00Z").getUTCDay();
  const tip = dow === 0 || dow === 6 ? `${d}T17:00:00Z` : `${d}T23:00:00Z`;
  const up = full.teamGames.filter((g) => g.d === d && g.home).map((g) => ({ g: g.g, tip, date: d, home: g.t, away: g.o }));
  // Only games before day d, so the estimate matches what the model could know then.
  // Whitelist: copy only the fields the model reads, each cut to games before day d.
  const doc = { sport: full.sport, season: full.season, gamesPerPlayer: full.gamesPerPlayer, players: full.players.filter((p) => String(p.date) < d), teamGames: full.teamGames.filter((g) => String(g.d) < d), upcoming: up, history: {}, efficiency: {}, latestGameDate: null };
  doc.latestGameDate = doc.players.reduce((m, p) => (p.date > m ? p.date : m), "");
  return (cache[d] = { doc, ctx: teamContext(doc, d) });
}

const snaps = [];
for (const day of fs.readdirSync(SNAP).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x))) for (const t of fs.readdirSync(path.join(SNAP, day)).filter((x) => /^\d{4}Z$/.test(x))) snaps.push(path.join(SNAP, day, t));
const takenOf = (dir) => { try { return Date.parse(JSON.parse(fs.readFileSync(dir + "/manifest.json", "utf8")).takenAt); } catch { return 0; } };
snaps.sort((a, b) => takenOf(a) - takenOf(b));              // oldest first, so the latest snapshot wins
let skips = 0, marketFiles = 0;
const best = new Map();
for (const dir of snaps) {
  let man; try { man = JSON.parse(fs.readFileSync(dir + "/manifest.json", "utf8")); } catch { skips++; continue; }
  const nowMs = Date.parse(man.takenAt), e0 = etDate(nowMs);
  const byStat = {}, dates = new Set();
  for (const [stat, ser] of Object.entries(KALSHI_NBA_SERIES)) {
    let raw; marketFiles++; try { raw = JSON.parse(fs.readFileSync(`${dir}/kalshi_${ser}.json`, "utf8")).markets; } catch { skips++; continue; }
    byStat[stat] = [];
    for (const m of raw) { const pm = parseKalshiMarket(m, stat); if (pm) { byStat[stat].push(pm); dates.add(pm.date); } }
  }
  for (const d of [...dates].filter((x) => x >= e0 && x <= latest && x < todayET).sort().slice(0, 2)) {
    if (fs.existsSync(path.join(OUT, "nba", d + ".json"))) continue;      // already graded
    if (!full.teamGames.some((g) => g.d === d)) continue;                 // that day's results are not in yet
    const { doc, ctx } = docFor(d);
    for (const stat of Object.keys(byStat)) {
      const mk = byStat[stat].filter((m) => m.date === d); if (!mk.length) continue;
      let b; try { b = buildNbaBoard({ markets: mk, doc, ctx, season, band: [0.05, 0.95], limit: 5000, injuries: null, nowMs, dnpRule: "no", rankBy: "hit", onePerPlayer: true, sortBy: "market" }); } catch (e) { skips++; console.error("skip", dir, d, stat, e.message); continue; }
      for (const r of b.rows || b.picks || []) {
        best.set([d, r.norm, stat, r.line, r.side].join("|"), { date: d, takenAt: man.takenAt, player: r.player, norm: r.norm, team: r.team, opp: r.game && r.game.opp, strike: mk.find((m) => m.norm === r.norm && m.ticker === r.ticker)?.strike ?? null, stat, side: r.side, line: r.line, buy: r.buy, est: r.model, share: r.hit && r.hit.share, games: r.hit && r.hit.games });
      }
    }
  }
}
const byDate = {}; let voids = 0;
for (const r of best.values()) {
  const o = outcome.get(r.norm + "|" + r.date);
  const v = o && o.stats ? o.stats[r.stat] : undefined;
  if (v === undefined || v === null || !Number.isFinite(Number(v))) { r.value = null; r.hit = null; voids++; }   // did not play or stat missing: void, never a miss
  else {
    if (!Number.isInteger(r.line * 2) || r.line === Math.floor(r.line)) throw new Error("expected a half-point line, got " + r.line);
    const strike = r.strike ?? r.line + 0.5;                              // the model's own rule: Over hits at value >= strike
    r.value = Number(v); r.hit = r.side === "Over" ? +(r.value >= strike) : +(r.value < strike);
  }
  (byDate[r.date] ||= []).push(r);
}
for (const [d, rows] of Object.entries(byDate)) fs.writeFileSync(path.join(OUT, "nba", d + ".json"), JSON.stringify(rows));
const totalRows = Object.values(byDate).reduce((a, x) => a + x.length, 0);
console.log(`new rows ${totalRows}, voids ${voids} (${totalRows ? (100 * voids / totalRows).toFixed(1) : 0}%), skipped files/boards ${skips} of ${marketFiles}`);
if (marketFiles && skips / marketFiles > 0.05) { console.error("Too many skipped files; failing so nothing is committed."); process.exit(1); }
if (totalRows && voids / totalRows > 0.15) { console.error("More than 15% voids; check name matching. Failing."); process.exit(1); }
console.log("graded dates:", Object.keys(byDate).sort().join(", ") || "none new");

// Rebuild the summary from every graded day.
const all = [];
for (const f of fs.readdirSync(path.join(OUT, "nba")).sort()) all.push(...JSON.parse(fs.readFileSync(path.join(OUT, "nba", f), "utf8")));
const G = all.filter((r) => r.hit !== null && r.est != null && r.buy != null && r.games >= 6);
const ev = (r) => (r.est - r.buy - 0.07 * r.buy * (1 - r.buy)) / r.buy;
const fee = (r) => 0.07 * r.buy * (1 - r.buy);                 // Kalshi taker fee, charged on every contract bought
const roi = (r) => (r.hit - r.buy - fee(r)) / r.buy;           // same basis as ev: win pays 1, cost is price + fee
const line = (name, s) => { const n = s.length; if (!n) return `| ${name} | 0 | | | | |`; const h = s.reduce((a, r) => a + r.hit, 0), pb = s.reduce((a, r) => a + r.buy, 0) / n, me = s.reduce((a, r) => a + r.est, 0) / n; return `| ${name} | ${n} | ${(me * 100).toFixed(1)}% | ${(pb * 100).toFixed(1)}% | ${(h / n * 100).toFixed(1)}% | ${((s.reduce((a, r) => a + roi(r), 0) / n) * 100).toFixed(1)}% |`; };
const edges = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 1.01];
const md = [];
md.push(`# NBA calibration (auto-graded)`, ``, `Every candidate on each day's board, graded against final box scores. ${G.length} graded picks over ${new Set(G.map((r) => r.date)).size} days (${G.map((r) => r.date).sort()[0]} to ${G.map((r) => r.date).sort().at(-1)}). Voids (did not play) are left out. Updated ${new Date().toISOString()}.`, ``, `Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.`, ``);
md.push(`## By model estimate`, ``, `| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |`, `|---|---|---|---|---|---|`);
for (let i = 0; i < edges.length - 1; i++) md.push(line(`${(edges[i] * 100).toFixed(0)}-${Math.min(edges[i + 1] * 100, 100).toFixed(0)}%`, G.filter((r) => r.est >= edges[i] && r.est < edges[i + 1])));
const br = (f) => (G.reduce((a, r) => a + (f(r) - r.hit) ** 2, 0) / (G.length || 1)).toFixed(4);
md.push(``, `Brier score (lower is better): model ${br((r) => r.est)}, market price ${br((r) => r.buy)}, blend 25% model ${br((r) => 0.25 * r.est + 0.75 * r.buy)}.`, ``);
const band = G.filter((r) => r.buy >= 0.30 && r.buy <= 0.65);
const flag = (r) => r.est - r.buy >= 0.25 || (r.side === "Over" && r.buy < 0.45);
md.push(`## Lists`, ``, `| Group | Picks | Model avg | Price avg | Actual hit | ROI |`, `|---|---|---|---|---|---|`);
md.push(line("Probable (buy 66-75%)", G.filter((r) => r.buy >= 0.66 && r.buy <= 0.75)));
const E = band.filter((r) => ev(r) >= 0.03 && r.est - r.buy < 0.25);
md.push(line("+EV (30-65c, EV 3%+)", E), line("  +EV flagged by the filter", E.filter(flag)), line("  +EV kept by the filter", E.filter((r) => !flag(r))));
for (const [a, b] of [[0, 0.03], [0.03, 0.08], [0.08, 0.15], [0.15, 9]]) md.push(line(`  30-65c, EV ${a * 100}-${b >= 9 ? "up" : b * 100 + "%"}`, band.filter((r) => ev(r) >= a && ev(r) < b)));
md.push(``, `## By stat and side`, ``, `| Group | Picks | Model avg | Price avg | Actual hit | ROI |`, `|---|---|---|---|---|---|`);
for (const st of ["points", "rebounds", "assists", "threes"]) for (const sd of ["Over", "Under"]) md.push(line(`${st} ${sd}`, G.filter((r) => r.stat === st && r.side === sd)));
md.push(``, `Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.`);
fs.writeFileSync(path.join(OUT, "NBA_CALIBRATION.md"), md.join("\n") + "\n");
console.log(md.slice(0, 22).join("\n"));

// ---- Pre-registered holdout (written down before any holdout day was graded) ----
// Hypothesis: NBA picks in the 30-65c band with EV 15%+ (model at least 15% above the price after the fee, not
// flagged as a likely error: gap < 0.25, last-10 hit share 55%+, model 55%+) beat the Kalshi price.
// Holdout = game days from HOLDOUT_START on. Settled when 150+ such picks are graded. Success = the 95% interval
// (clustered by game) for hit rate minus price is above zero. Nothing is changed to the rule while it runs.
const HOLDOUT_START = process.env.HOLDOUT_START || "2026-12-15";
const H = G.filter((r) => r.date >= HOLDOUT_START && r.buy >= 0.30 && r.buy <= 0.65 && r.est - r.buy < 0.25 && (r.share || 0) >= 0.55 && r.est >= 0.55);
const hstat = (rows) => {
  const n = rows.length; if (!n) return null;
  const m = rows.reduce((a, r) => a + r.hit - r.buy, 0) / n, cl = {};
  for (const r of rows) { const k = r.date + "|" + [r.team, r.opp].sort().join("-"); cl[k] = (cl[k] || 0) + r.hit - r.buy - m; }
  const se = Math.sqrt(Object.values(cl).reduce((a, v) => a + v * v, 0)) / n;
  return { n, hit: rows.reduce((a, r) => a + r.hit, 0) / n, price: rows.reduce((a, r) => a + r.buy, 0) / n, edge: m, lo: m - 1.96 * se, hi: m + 1.96 * se, roi: rows.reduce((a, r) => a + roi(r), 0) / n };
};
const pct = (x) => (x * 100).toFixed(1);
const row = (name, rows) => { const t = hstat(rows); return t ? `| ${name} | ${t.n} | ${pct(t.hit)}% | ${pct(t.price)}% | ${t.edge >= 0 ? "+" : ""}${pct(t.edge)} pts | ${pct(t.lo)} to ${pct(t.hi)} | ${pct(t.roi)}% |` : `| ${name} | 0 | | | | | |`; };
const high = H.filter((r) => ev(r) >= 0.15), mid = H.filter((r) => ev(r) >= 0.03 && ev(r) < 0.15);
const hs = hstat(high);
const verdict = !hs || hs.n < 150 ? `Not settled yet (${hs ? hs.n : 0} of 150 picks).` : hs.lo > 0 ? "SETTLED: edge confirmed (interval above zero)." : hs.hi < 0 ? "SETTLED: model picks do worse than the price." : "SETTLED: no detectable edge (interval includes zero).";
const hm = [`## Holdout: EV 15%+ group (pre-registered)`, ``, `Holdout days: ${HOLDOUT_START} onward. Screens: price 30-65c, model gap under 25 pts, last-10 hit share 55%+, model 55%+. Edge = hit rate minus buy price, interval clustered by game.`, ``, `| Group | Picks | Hit | Price | Edge | 95% interval (pts) | ROI |`, `|---|---|---|---|---|---|---|`, row("EV 15%+", high), row("EV 3-15% (comparison)", mid), ``, `**${verdict}**`, ``,
  `Before the holdout (training days, for reference): EV 15%+ edge was about +9 pts on roughly 70 picks (interval about +/-10), same sign in both halves.`, ``];
fs.writeFileSync(path.join(OUT, "NBA_HOLDOUT.md"), hm.join("\n") + "\n");
console.log(hm.slice(0, 9).join("\n"));
