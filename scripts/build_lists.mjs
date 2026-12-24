// Build the daily pick lists from a saved Kalshi snapshot using config/rules.json.
//   node scripts/build_lists.mjs --sport NBA --date 2026-12-23 --snap <dir with manifest.json + kalshi_*.json> --out lists
//        [--verified verified.json]   (optional live prices: { "<ticker>": 0.57, ... }; EV is recomputed, picks with no price kept at snapshot price and marked unverified)
//        [--ledger ledger/picks.jsonl] (append the rows)
// Writes lists/<sport>_<date>.json (all rows), lists/<sport>_<date>.md (readable), and ledger rows (jsonl).
// Every rung is read (onePerPlayer:false); the best rung per player per list is chosen here, by rule, not by the board.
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

// Pure selection step: rows in, lists out. Tested by test/build_lists.test.mjs.
export function selectLists(rows, rules, { nowMs, verified = {} } = {}) {
  const c = rules.common, fee = rules.fee;
  const out = { probable: [], ev: [], dropped: [] };
  const live = rows.map((r) => {
    const v = verified[r.ticker];
    const buy = v ?? r.buy;
    const model = r.model;
    const ev = v != null ? evAt(recoverEst(r.buy, r.ev, fee), v, fee) : r.ev;
    return { ...r, buy, ev, verified: v != null, snapBuy: r.buy };
  });
  const why = (r, reason) => out.dropped.push({ player: r.player, ticker: r.ticker, side: r.side, line: r.line, buy: r.buy, reason });
  const flagOf = (r) => {
    const big = (r.teammatesOut || []).filter((t) => (t.minutes ?? 0) >= rules.teammateOutFlag.minMinutes);
    return r.side === rules.teammateOutFlag.side && big.length ? "Under with key teammate out: " + big.map((t) => t.name).join(", ") : "";
  };
  const common = (r, lst) => {
    const tipIso = r.game?.tip ?? r.game?.kickoff;
    if (tipIso && Date.parse(tipIso) <= nowMs) return "game started";
    if (c.skipReportPending && r.reportPending) return "injury report pending";
    const st = (r.injury?.status || "").toLowerCase();
    if (c.skipOutDoubtful && (st === "out" || st === "doubtful")) return "player " + st;
    if ((r.vol ?? 0) < c.minVolume) return "volume " + (r.vol ?? 0) + " under " + c.minVolume;
    if ((r.hit?.games ?? 0) < c.minGames) return "under " + c.minGames + " games";
    if ((r.hit?.share ?? 0) < c.minShare) return "last-10 hit share under " + c.minShare;
    if (r.model < c.minModel) return "model under " + c.minModel;
    if (r.model < r.buy - c.maxBelowPrice) return "model 10+ pts below price";
    if (lst === "ev" && r.model - r.buy >= c.maxAbovePrice) return "model 25+ pts above price (likely data error)";
    return null;
  };
  const pickList = (name, cond, rank) => {
    const best = new Map();
    for (const r of live) {
      if (!cond(r)) continue;
      const why1 = common(r, name); if (why1) { why(r, why1); continue; }
      r.flag = flagOf(r);
      if (name === "probable" && r.flag) { why(r, r.flag + " (probable list drops these)"); continue; }
      const k = r.norm + "|" + (r.game?.opp ?? "");
      const cur = best.get(k);
      if (!cur || rank(r) > rank(cur)) best.set(k, r);
    }
    const sorted = [...best.values()].sort((a, b) => (a.flag ? 1 : 0) - (b.flag ? 1 : 0) || rank(b) - rank(a));
    const perGame = new Map(), keep = [];
    for (const r of sorted) {
      const g = [r.team, r.game?.opp].sort().join("-"), n = perGame.get(g) || 0;
      if (n >= c.perGameCap) { why(r, "per-game cap " + c.perGameCap); continue; }
      perGame.set(g, n + 1); keep.push(r);
    }
    return keep.slice(0, rules[name].size);
  };
  const pb = rules.probable.band, eb = rules.ev.band;
  out.probable = pickList("probable", (r) => r.buy >= pb[0] - 1e-9 && r.buy <= pb[1] + 1e-9, (r) => r.model);
  out.ev = pickList("ev", (r) => r.buy >= eb[0] - 1e-9 && r.buy <= eb[1] + 1e-9 && r.ev >= rules.ev.minEv, (r) => r.ev);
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
      const b = B.buildNbaBoard({ markets: mk, doc, ctx, season, band: [0.05, 0.95], limit: 100000, injuries: inj, nowMs, dnpRule: "no", rankBy: "hit", onePerPlayer: false, sortBy: "market" });
      for (const r of b.rows || b.picks || []) rows.push({ ...r, market: stat, vol: vol.get(r.ticker) ?? 0 });
    }
    return { rows, upcoming: (doc.upcoming || []).filter((u) => u.date === date) };
  });
}
async function buildNfl(snap, date, { nowMs }) {
  const B = await import(path.join(ROOT, "src/nfl_board.js"));
  const trend = JSON.parse(fs.readFileSync(path.join(ROOT, "trend-logs.json"), "utf8"));
  const weekly = JSON.parse(fs.readFileSync(path.join(ROOT, "weekly-stats.json"), "utf8"));
  const rows = [];
  for (const [stat, ser] of Object.entries(B.KALSHI_NFL_SERIES)) {
    const fp = `${snap}/kalshi_${ser}.json`; if (!fs.existsSync(fp)) continue;
    const raw = JSON.parse(fs.readFileSync(fp, "utf8")).markets;
    const vol = new Map(raw.map((m) => [m.ticker, Number(m.volume_fp)]));
    const mk = raw.map((m) => B.parseKalshiMarket(m, stat)).filter((m) => m && m.date === date);
    const b = B.buildNflBoard({ markets: mk, trend, weekly, limit: 100000, nowMs, onePerPlayer: false, rankBy: "hit", band: [0.05, 0.95], minEv: -1, errorGap: 9, sortBy: "market" });
    for (const r of b.rows || b.picks || []) rows.push({ ...r, market: stat, vol: vol.get(r.ticker) ?? 0 });
  }
  const sched = (trend.schedule || []).filter((g) => (g.kickoff || "").slice(0, 10) === date || g.date === date);
  return { rows, upcoming: sched };
}

const fmtTipET = (iso) => { if (!iso) return ""; return new Date(iso).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" }); };
export function toLedgerRows(sel, { sport, date, snapshot, rulesVersion }) {
  const mk = (r, list) => ({
    id: `${date}|${sport}|${list}|${r.ticker}`, date, sport, type: "prop", list, player: r.player, team: r.team,
    game: r.game ? (r.game.home ? `${r.game.opp} @ ${r.team}` : `${r.team} @ ${r.game.opp}`) : null, tip: r.game?.tip ?? r.game?.kickoff ?? null,
    market: r.market, side: r.side, line: r.line, ask: r.buy, model: +r.model.toFixed(4), ev: +r.ev.toFixed(4), ticker: r.ticker,
    week: r.week ?? null, flag: r.flag || "", counted: true, result: null, value: null, filtered: list === "ev" ? r.filtered : null,
    snapshot, rulesVersion, verified: !!r.verified,
  });
  return [...sel.probable.map((r) => mk(r, "probable")), ...sel.ev.map((r) => mk(r, "ev"))];
}
export function toMarkdown(sel, { sport, date, snapshot, rulesVersion }) {
  const L = [`# ${sport} lists ${date}`, "", `Snapshot ${snapshot}Z, rules ${rulesVersion}. Odds are American, fee ignored. Team and game on every pick.`, ""];
  const tbl = (t, rs) => {
    L.push(`## ${t} (${rs.length})`, "", "| # | Pick | Team | Game | Tip ET | Buy | Odds | Model | EV | Note |", "|---|---|---|---|---|---|---|---|---|---|");
    rs.forEach((r, i) => L.push(`| ${i + 1} | ${r.player} ${r.side} ${r.line} ${r.market} | ${r.team} | ${r.game ? (r.game.home ? r.game.opp + " @ " + r.team : r.team + " @ " + r.game.opp) : ""} | ${fmtTipET(r.game?.tip ?? r.game?.kickoff)} | ${(r.buy * 100).toFixed(0)}c | ${americanOdds(r.buy)} | ${(r.model * 100).toFixed(0)}% | ${(r.ev * 100).toFixed(0)}% | ${r.flag || ""}${r.verified ? "" : " "}${r.filtered === false ? "unfiltered only" : ""} |`));
    L.push("");
  };
  tbl("Probable (66-75c)", sel.probable); tbl("+EV (30-65c)", sel.ev);
  return L.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sport = arg("sport", "NBA"), date = arg("date"), snap = arg("snap"), outDir = arg("out", "lists");
  if (!date || !snap) { console.error("need --date and --snap"); process.exit(1); }
  const rules = JSON.parse(fs.readFileSync(rulesPath, "utf8"));
  const man = JSON.parse(fs.readFileSync(path.join(snap, "manifest.json"), "utf8"));
  const nowMs = arg("now") ? Date.parse(arg("now")) : Date.parse(man.takenAt);
  const verified = arg("verified") ? JSON.parse(fs.readFileSync(arg("verified"), "utf8")) : {};
  const built = await (sport === "NBA" ? buildNba : buildNfl)(snap, date, { nowMs });
  const sel = selectLists(built.rows, rules, { nowMs, verified });
  const meta = { sport, date, snapshot: man.takenAt.slice(11, 16).replace(":", ""), rulesVersion: rules.version };
  fs.mkdirSync(outDir, { recursive: true });
  const base = path.join(outDir, `${sport}_${date}`);
  fs.writeFileSync(base + ".json", JSON.stringify({ meta, probable: sel.probable, ev: sel.ev, dropped: sel.dropped }, null, 1));
  fs.writeFileSync(base + ".md", toMarkdown(sel, meta));
  const lr = toLedgerRows(sel, meta);
  fs.writeFileSync(base + ".ledger.jsonl", lr.map((r) => JSON.stringify(r)).join("\n") + "\n");
  console.log(`rungs ${built.rows.length}; probable ${sel.probable.length}; ev ${sel.ev.length}; dropped by rule ${sel.dropped.length}; games on slate ${built.upcoming.length}`);
  const lp = arg("ledger");
  if (lp) { const { readLedger, writeLedger } = await import("./ledger.mjs"); const have = readLedger(lp), ids = new Set(have.map((r) => r.id)); const nu = lr.filter((r) => !ids.has(r.id)); writeLedger(lp, have.concat(nu)); console.log(`ledger +${nu.length}`); }
}
