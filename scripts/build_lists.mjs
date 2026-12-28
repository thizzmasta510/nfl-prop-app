// Build the daily pick lists from a saved Kalshi snapshot using config/rules.json, and log them to the ledger.
//   node scripts/build_lists.mjs --sport NBA --date 2026-12-23 --snap <dir with manifest.json + kalshi_*.json> --out lists
//        [--ledger ledger/picks.jsonl]  append the picks. A game that already has a logged pick is never logged twice, and
//                                       the list size and per-game cap count what is already logged that day.
//        [--window]                     only games starting within maxHoursToTip (used by the automatic runs)
//        [--now ISO]                    pretend it is this time (replays only). Default: the real time, so started games are dropped.
//        [--verified verified.json]     live prices { "<ticker>": 0.57 }; EV is recomputed
// Every rung is read (onePerPlayer:false); the best rung per player per list is chosen here. The board's own onePerPlayer
// keeps only the highest-priced rung, which hides good rungs inside the band.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : d; };
const rulesPath = arg("rules", path.join(ROOT, "config/rules.json"));

export const americanOdds = (p) => (p >= 0.5 ? "-" + Math.round((p / (1 - p)) * 100) : "+" + Math.round(((1 - p) / p) * 100));
export const evAt = (est, price, fee = 0.07) => (est - price - fee * price * (1 - price)) / price;
// the app's blended estimate, recovered from its own EV so EV can be recomputed at a new price
export const recoverEst = (price, ev, fee = 0.07) => price * (1 + ev) + fee * price * (1 - price);

// Role-change check (NFL). Kalshi's 50/50 line for a player is compared with his own recent average this season. When the
// line is `ratio` times higher or lower, his role has probably changed and the model is still pricing the old one.
// `quotes`: parsed Kalshi markets; `games`: this season's player rows before the game. Returns norm -> { up, down, text }.
export function roleShifts(quotes, games, rule) {
  const byKey = new Map(), byNorm = new Map(), out = new Map();
  for (const m of quotes) {
    if (m.mid == null || m.spread > rule.maxSpread) continue;
    const k = m.norm + "|" + m.stat, cur = byKey.get(k);
    if (!cur || Math.abs(m.mid - 0.5) < Math.abs(cur.mid - 0.5)) byKey.set(k, m);
  }
  for (const g of games) { if (!byNorm.has(g.norm)) byNorm.set(g.norm, []); byNorm.get(g.norm).push(g); }
  for (const m of byKey.values()) {
    if (Math.abs(m.mid - 0.5) > rule.maxFromEven || rule.minGap[m.stat] == null) continue;
    // Passing uses the last 2 games so a backup who just took over is caught; everything else uses the last 4.
    const n = m.stat === "passing_yards" ? rule.passingGames : rule.games;
    const v = (byNorm.get(m.norm) || []).filter((g) => g.stats?.[m.stat] != null).sort((a, b) => a.week - b.week).slice(-n).map((g) => g.stats[m.stat]);
    if (!v.length) continue;
    const avg = v.reduce((a, b) => a + b, 0) / v.length, line = m.strike - 0.5;
    if (Math.abs(line - avg) < rule.minGap[m.stat]) continue;
    const up = line >= rule.ratio * Math.max(avg, 0), down = avg >= rule.ratio * line;
    if (!up && !down) continue;
    const o = out.get(m.norm) || { up: false, down: false, text: "" };
    o.up ||= up; o.down ||= down;
    o.text ||= `${m.stat.replace("_", " ")} line ${line}, recent average ${avg.toFixed(0)}`;
    out.set(m.norm, o);
  }
  return out;
}

// Corrected hit chance: start at the Kalshi mid and move only `w` of the way (log-odds) toward the model.
// w = 0 is the mid itself, w = 1 is the raw model. Weights per sport: rules.modelWeight. Null when an input is missing.
const lgt = (p) => { const q = Math.min(0.999, Math.max(0.001, p)); return Math.log(q / (1 - q)); };
const isP = (p) => Number.isFinite(p) && p >= 0 && p <= 1;
export const correctedChance = (model, mid, w) => (!isP(model) || !isP(mid) || !isP(w) ? null : w === 0 ? mid : w === 1 ? model : 1 / (1 + Math.exp(-(lgt(mid) + w * (lgt(model) - lgt(mid))))));

// Pure selection step: rows in, lists out. Tested by test/build_lists.test.mjs.
const teamsKey = (a, b) => [a, b].sort().join("-");
const gameKeyOf = (g) => { const m = String(g || "").split(" @ "); return m.length === 2 ? teamsKey(m[0], m[1]) : ""; };
const tipOf = (r) => r.game?.tip ?? r.game?.kickoff ?? null;
export function selectLists(rows, rules, { nowMs, verified = {}, logged = [], maxHoursToTip = null, weight } = {}) {
  if (!isP(weight)) throw new Error("selectLists needs weight, from 0 (price only) to 1 (raw model)");
  const doneGames = new Set(logged.map((r) => gameKeyOf(r.game)));
  const c = rules.common, fee = rules.fee;
  const out = { priced: [], ev: [], dropped: [] };
  const live = rows.map((r) => {
    const v = verified[r.ticker];
    const buy = v ?? r.buy;
    const model = r.model;
    // With a live price the mid moves by the same amount as the ask.
    const mid = Number.isFinite(r.mid) ? Math.min(0.99, Math.max(0.01, r.mid + (buy - r.buy))) : null;
    const fair = correctedChance(model, mid, weight), ev = fair === null ? null : evAt(fair, buy, fee);
    // Receiving yards carry no "hit" block from the NFL board; use the season log (same meaning: share of games on this side).
    let hit = r.hit;
    if (!hit && Array.isArray(r.log) && r.log.length) hit = { games: r.log.length, share: r.log.filter((x) => (r.side === "Over" ? x > r.line : x < r.line)).length / r.log.length };
    return { ...r, hit, buy, fair, ev, evRaw: evAt(model, buy, fee), verified: v != null, snapBuy: r.buy };
  });
  const why = (r, reason) => out.dropped.push({ player: r.player, ticker: r.ticker, side: r.side, line: r.line, buy: r.buy, reason });
  const flagOf = (r) => {
    const big = (r.teammatesOut || []).filter((t) => (t.minutes ?? 0) >= rules.teammateOutFlag.minMinutes);
    return r.side === rules.teammateOutFlag.side && big.length ? "Under with key teammate out: " + big.map((t) => t.name).join(", ") : "";
  };
  const common = (r, lst) => {
    const tip = Date.parse(tipOf(r) || "");
    if (!Number.isFinite(tip)) return "no start time";
    if (tip <= nowMs) return "game started";
    if (r.fair === null) return "no midpoint price or model value";
    if (maxHoursToTip && tip - nowMs > maxHoursToTip * 3600e3) return "too early: a later snapshot will price this game";
    if (doneGames.has(teamsKey(r.team, r.game?.opp))) return "game already logged";
    if (c.skipReportPending && r.reportPending) return "injury report pending";
    const rc = r.roleShift;
    if (rc && ((r.side === "Under" && rc.up) || (r.side === "Over" && rc.down))) return "role change: " + rc.text;
    const st = (r.injury?.status || "").toLowerCase();
    if (c.skipOutDoubtful && (st === "out" || st === "doubtful")) return "player " + st;
    if ((r.vol ?? 0) < c.minVolume) return "volume " + (r.vol ?? 0) + " under " + c.minVolume;
    if ((r.hit?.games ?? 0) < c.minGames) return "under " + c.minGames + " games";
    if ((r.hit?.share ?? 0) < c.minShare) return "hit share under " + c.minShare;
    if (lst === "ev" && r.model < c.minModel) return "model under " + c.minModel;
    if (lst === "ev" && r.model < r.buy - c.maxBelowPrice) return "model 10+ pts below price";
    if (lst === "ev" && r.model - r.buy >= c.maxAbovePrice) return "model 25+ pts above price (likely data error)";
    return null;
  };
  const pickList = (name, cond, rank) => {
    const best = new Map();
    for (const r of live) {
      if (!cond(r)) continue;
      const why1 = common(r, name); if (why1) { why(r, why1); continue; }
      r.flag = flagOf(r);
      const k = r.norm + "|" + (r.game?.opp ?? "");
      const cur = best.get(k);
      if (!cur || rank(r) > rank(cur)) best.set(k, r);
    }
    const sorted = [...best.values()].sort((a, b) => (name === "ev" ? (a.flag ? 1 : 0) - (b.flag ? 1 : 0) : 0) || rank(b) - rank(a));
    const perGame = new Map(), keep = [];
    for (const r of sorted) {
      const g = [r.team, r.game?.opp].sort().join("-"), n = perGame.get(g) || 0;
      if (n >= c.perGameCap) { why(r, "per-game cap " + c.perGameCap); continue; }
      perGame.set(g, n + 1); keep.push(r);
    }
    return keep.slice(0, Math.max(0, rules[name].size - logged.filter((r) => r.list === name).length));
  };
  const pb = rules.priced.band, eb = rules.ev.band;
  // A price table, not picks: the raw model neither filters nor ranks it.
  out.priced = pickList("priced", (r) => r.buy >= pb[0] - 1e-9 && r.buy <= pb[1] + 1e-9, (r) => r.fair);
  // At weight 0 the hit chance is the price, so there is nothing to call +EV, whatever the fee.
  if (weight > 0) out.ev = pickList("ev", (r) => r.buy >= eb[0] - 1e-9 && r.buy <= eb[1] + 1e-9 && (r.fair === null || r.ev >= rules.ev.minEv), (r) => r.ev);
  // "filtered" side-by-side variant: the same EV list minus Overs under 45c and gaps of 25+
  out.ev.forEach((r) => { r.filtered = !(r.side === "Over" && r.buy < rules.filtered.minOverPrice); });
  return out;
}

function buildNba(snap, date, { nowMs }) {
  return Promise.all([
    import(path.join(ROOT, "src/nba_board.js")), import(path.join(ROOT, "src/nba_model.js")), import(path.join(ROOT, "src/nba_injuries.js")),
  ]).then(([B, M, I]) => {
    const doc = JSON.parse(fs.readFileSync(path.join(ROOT, "nba-trend-logs.json"), "utf8"));
    const injDoc = JSON.parse(fs.readFileSync(path.join(ROOT, "nba-injuries.json"), "utf8"));
    const inj = I.injuryIndex(injDoc, nowMs), ctx = M.teamContext(doc, date), season = Number(doc.season);
    const rows = [];
    for (const [stat, ser] of Object.entries(B.KALSHI_NBA_SERIES)) {
      const raw = JSON.parse(fs.readFileSync(`${snap}/kalshi_${ser}.json`, "utf8")).markets;
      const vol = new Map(raw.map((m) => [m.ticker, Number(m.volume_fp)]));
      const mk = raw.map((m) => B.parseKalshiMarket(m, stat)).filter((m) => m && m.date === date);
      const b = B.buildNbaBoard({ markets: mk, doc, ctx, season, band: [0.05, 0.95], limit: 100000, injuries: inj, nowMs, dnpRule: "no", rankBy: "hit", onePerPlayer: false, sortBy: "market", disagree: 1 });
      for (const r of b.rows || b.picks || []) rows.push({ ...r, market: stat, vol: vol.get(r.ticker) ?? 0 });
    }
    const notes = [];
    if (!inj) notes.push("WARNING: no NBA injury report was loaded, so nobody was screened for injury.");
    else if (inj.meta.stale) notes.push(`WARNING: the injury report is ${inj.meta.ageHours}h old.`);
    if (inj && inj.notSubmitted.size) notes.push(`Teams with no injury report yet (their players are skipped): ${[...inj.notSubmitted].join(", ")}`);
    return { rows, notes, upcoming: (doc.upcoming || []).filter((u) => u.date === date) };
  });
}
const RULES = JSON.parse(fs.readFileSync(rulesPath, "utf8"));
async function buildNfl(snap, date, { nowMs }) {
  const B = await import(path.join(ROOT, "src/nfl_board.js"));
  const trend = JSON.parse(fs.readFileSync(path.join(ROOT, "trend-logs.json"), "utf8"));
  const weekly = JSON.parse(fs.readFileSync(path.join(ROOT, "weekly-stats.json"), "utf8"));
  const rows = [], quotes = [];
  for (const [stat, ser] of Object.entries(B.KALSHI_NFL_SERIES)) {
    const fp = `${snap}/kalshi_${ser}.json`; if (!fs.existsSync(fp)) continue;
    const raw = JSON.parse(fs.readFileSync(fp, "utf8")).markets;
    const vol = new Map(raw.map((m) => [m.ticker, Number(m.volume_fp)]));
    const mk = raw.map((m) => B.parseKalshiMarket(m, stat)).filter((m) => m && m.date === date);
    quotes.push(...mk);
    const b = B.buildNflBoard({ markets: mk, trend, weekly, limit: 100000, nowMs, onePerPlayer: false, rankBy: "hit", band: [0.05, 0.95], minEv: -1, errorGap: 9, sortBy: "market", disagree: 1 });
    for (const r of b.rows || b.picks || []) rows.push({ ...r, market: stat, vol: vol.get(r.ticker) ?? 0 });
  }
  const sched = (trend.schedule || []).filter((g) => g.date === date);
  const season = Math.max(...trend.players.map((p) => p.season)), week = sched[0]?.week ?? Infinity;
  const shifts = roleShifts(quotes, trend.players.filter((p) => p.season === season && p.week < week), RULES.roleChange);
  for (const r of rows) r.roleShift = shifts.get(r.norm) || null;
  return { rows, upcoming: sched, notes: ["NFL injuries are NOT checked by this list. Check inactives before buying."] };
}

const fmtTipET = (iso) => { if (!iso) return ""; return new Date(iso).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }); };
export function toLedgerRows(sel, { sport, date, snapshot, snapshotAt, rulesVersion, band }) {
  const mk = (r, list) => ({
    id: `${date}|${sport}|${list}|${r.ticker}`, date, sport, type: "prop", list, player: r.player, team: r.team,
    game: r.game ? (r.game.home ? `${r.game.opp} @ ${r.team}` : `${r.team} @ ${r.game.opp}`) : null, tip: tipOf(r),
    market: r.market, side: r.side, line: r.line, ask: r.buy, model: +r.model.toFixed(4), fair: +r.fair.toFixed(4), ev: +r.ev.toFixed(4), evRaw: +r.evRaw.toFixed(4), ticker: r.ticker,
    week: r.week ?? null, flag: r.flag || "", counted: list !== "priced", ...(list === "priced" && band ? { band } : {}), result: null, value: null, filtered: list === "ev" ? r.filtered : null,
    snapshot, snapshotAt, rulesVersion, verified: !!r.verified,
  });
  return [...sel.priced.map((r) => mk(r, "priced")), ...sel.ev.map((r) => mk(r, "ev"))];
}
// Readable list for the whole day, from ledger rows (so it always equals what is on record).
export function toMarkdown(rows, { sport, date }, notes = []) {
  const L = [`# ${sport} lists ${date}`, "", "Odds are American, fee ignored. Hit chance = the Kalshi midpoint price, moved slightly toward the model for NBA; for NFL it is the midpoint. Buy is the asking price, so it is also the hit rate needed to break even before fees. No list here has been shown to beat its price.", "", ...notes.map((n) => `- ${n}`), ""];
  for (const [t, list] of [["Probable (66-75c)", "probable"], ["Priced lines (reference, not picks)", "priced"], ["+EV (30-65c)", "ev"]]) {
    const rs = rows.filter((r) => r.list === list).sort((a, b) => (list === "ev" ? (a.flag ? 1 : 0) - (b.flag ? 1 : 0) : 0) || (b.fair ?? b.model) - (a.fair ?? a.model));
    if (!rs.length && list === "probable") continue;   // list name used before rules 2026-12-26.2
    L.push(`## ${t}: ${rs.length}`, "", "| # | Pick | Team | Game | Tip ET | Buy | Odds | Hit chance | Raw model | EV | Note |", "|---|---|---|---|---|---|---|---|---|---|---|");
    rs.forEach((r, i) => L.push(`| ${i + 1} | ${r.player} ${r.side} ${r.line} ${String(r.market).replace("_", " ")} | ${r.team} | ${r.game} | ${fmtTipET(r.tip)} | ${Math.round(r.ask * 100)}c | ${americanOdds(r.ask)} | ${r.fair == null ? "-" : Math.round(r.fair * 100) + "%"} | ${Math.round(r.model * 100)}% | ${(r.ev * 100).toFixed(1)}% | ${[r.flag, r.roleChange ? "ROLE CHANGED: " + r.roleChange : "", r.filtered === false ? "dropped by the filtered list" : ""].filter(Boolean).join("; ")} |`));
    L.push("");
  }
  return L.join("\n") + "\n";
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sport = arg("sport", "NBA"), date = arg("date"), snap = arg("snap"), outDir = arg("out", "lists");
  if (!date || !snap) { console.error("need --date and --snap"); process.exit(1); }
  const rules = JSON.parse(fs.readFileSync(rulesPath, "utf8"));
  const man = JSON.parse(fs.readFileSync(path.join(snap, "manifest.json"), "utf8"));
  const nowMs = arg("now") ? Date.parse(arg("now")) : Date.now();
  const ageH = (nowMs - Date.parse(man.takenAt)) / 3600e3;
  if (ageH > rules.common.maxSnapshotAgeHours) { console.error(`snapshot is ${ageH.toFixed(1)}h old (limit ${rules.common.maxSnapshotAgeHours}h). Run "Daily price snapshot" first.`); process.exit(1); }
  const verified = arg("verified") ? JSON.parse(fs.readFileSync(arg("verified"), "utf8")) : {};
  const { readLedger, writeLedger } = await import("./ledger.mjs");
  const lp = arg("ledger"), have = lp ? readLedger(lp) : [];
  const today = (rs) => rs.filter((r) => r.date === date && r.sport === sport && r.type === "prop");
  const built = await (sport === "NBA" ? buildNba : buildNfl)(snap, date, { nowMs });
  const weight = rules.modelWeight?.[sport];
  if (!(weight >= 0 && weight <= 1)) { console.error(`rules.modelWeight.${sport} is missing or not between 0 and 1`); process.exit(1); }
  if (weight === 0) (built.notes ||= []).push(`${sport} has no +EV list: the model has not added anything to the price, so the price is used as the hit chance.`);
  const sel = selectLists(built.rows, rules, { weight, nowMs, verified, logged: today(have), maxHoursToTip: process.argv.includes("--window") ? rules.common.maxHoursToTip : null });
  const meta = { sport, date, snapshot: man.takenAt.slice(11, 16).replace(":", "") + "Z", snapshotAt: man.takenAt, rulesVersion: rules.version, band: rules.priced.band.map((p) => Math.floor(p * 100 + 1e-6)).join("-") + "c" };
  const skipped = new Map(); for (const d of sel.dropped) if (d.reason.startsWith("role change")) skipped.set(d.player, d.reason.slice(13));
  if (skipped.size) (built.notes ||= []).push("Skipped because the role looks changed: " + [...skipped].map(([p, t]) => `${p} (${t})`).join("; "));
  const ids = new Set(have.map((r) => r.id)), nu = toLedgerRows(sel, meta).filter((r) => !ids.has(r.id));
  const why = {}; for (const d of sel.dropped) { const k = d.reason.replace(/^volume .*/, "volume too low").replace(/^Under with.*/, "Under with key teammate out").replace(/^role change.*/, "role change"); why[k] = (why[k] || 0) + 1; }
  console.log(`${sport} ${date}: games ${built.upcoming.length}, rungs ${built.rows.length}, new picks ${sel.priced.length} priced + ${sel.ev.length} +EV, already logged ${today(have).length}`);
  console.log("dropped:", JSON.stringify(why));
  if (lp && nu.length) writeLedger(lp, have.concat(nu));
  const all = today(have.concat(nu));
  if (all.length) {
    fs.mkdirSync(outDir, { recursive: true });
    const base = path.join(outDir, `${sport}_${date}`);
    fs.writeFileSync(base + ".json", JSON.stringify(all, null, 1));
    fs.writeFileSync(base + ".md", toMarkdown(all, meta, built.notes || []));
  }
}
