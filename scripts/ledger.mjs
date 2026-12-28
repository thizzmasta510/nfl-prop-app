// Append-only pick ledger: grade, report, add.
//   node scripts/ledger.mjs grade  --ledger L.jsonl [--nba nba-trend-logs.json] [--nfl trend-logs.json] [--games games.csv] [--now ISO]
//   node scripts/ledger.mjs report --ledger L.jsonl [--baseline baseline.json] [--snap snapshots_dir] [--holdout NBA_HOLDOUT.md] [--out report.md]
//   node scripts/ledger.mjs add    --ledger L.jsonl --file new_rows.jsonl     (skips ids already present)
// Rows are never deleted. Grading only fills result/value on rows that are still null.
import fs from "node:fs";

const FEE = 0.07;
export const normName = (s) =>
  String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[.'’`,-]/g, " ").replace(/\b(jr|sr|ii|iii|iv|v)\b/g, " ").replace(/\s+/g, " ").trim();
const NFLFIX = { JAC: "JAX", LAR: "LA" };
const fix = (t) => NFLFIX[t] || t;

export const readLedger = (p) =>
  fs.existsSync(p) ? fs.readFileSync(p, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
export const writeLedger = (p, rows) => fs.writeFileSync(p, rows.map((r) => JSON.stringify(r)).join("\n") + "\n");

const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : d; };

function cmpSide(side, v, line) { return side === "Over" ? (v > line ? "W" : "L") : (v < line ? "W" : "L"); }

export function gradeRows(rows, { nba, nfl, games, nowMs = Date.now() }) {
  const nbaIdx = new Map(), nflIdx = new Map();
  if (nba) for (const p of nba.players) nbaIdx.set(`${normName(p.name)}|${p.date}`, p);
  if (nfl) for (const p of nfl.players) nflIdx.set(`${normName(p.name)}|${p.season}|${p.week}`, p);
  const nflTeamWeek = new Set(nfl ? nfl.players.map((p) => `${p.team}|${p.season}|${p.week}`) : []);
  const nbaTeamDay = new Set(nba ? nba.players.map((p) => `${p.team}|${p.date}`) : []);
  let changed = 0;
  for (const r of rows) {
    if (r.result) continue;
    if (r.type === "prop") {
      if (r.sport === "NBA" && nba) {
        const p = nbaIdx.get(`${normName(r.player)}|${r.date}`);
        const dayDone = nba.latestGameDate >= r.date && nowMs > Date.parse(r.date) + 36 * 3600e3;
        if (p) {
          const v = p.stats[r.market];
          if (v == null) { r.result = "void"; } else { r.value = v; r.result = cmpSide(r.side, v, r.line); }
          changed++;
        } else if (dayDone && nbaTeamDay.size) {
          // the team played that day (other players present) but this player has no row: did not play
          const teamPlayed = r.team && nbaTeamDay.has(`${r.team}|${r.date}`);
          if (teamPlayed) { r.result = "void"; r.value = null; changed++; }
        }
      } else if (r.sport === "NFL" && nfl) {
        const season = nfl.season || 2026;
        const p = nflIdx.get(`${normName(r.player)}|${season}|${r.week}`);
        if (p) { const v = p.stats[r.market]; if (v != null) { r.value = v; r.result = cmpSide(r.side, v, r.line); changed++; } }
        else if (r.team && nflTeamWeek.has(`${fix(r.team)}|${season}|${r.week}`)) { r.result = "void"; changed++; } // team has stats that week, player does not: did not play
      }
    } else if (games && r.sport === "NFL") {
      const a = fix(r.away), h = fix(r.home);
      const g = games.find((x) => x.away_team === a && x.home_team === h && x.gameday >= shift(r.date, -7) && x.gameday <= shift(r.date, 7) && x.home_score !== "");
      if (!g) continue;
      const margin = Number(g.home_score) - Number(g.away_score), total = Number(g.home_score) + Number(g.away_score);
      if (r.type === "total") { r.value = total; r.result = total === r.line ? "void" : cmpSide(r.side, total, r.line); }
      else {
        const m = fix(r.spreadTeam) === h ? margin : -margin; r.value = m;
        r.result = m + r.line === 0 ? "void" : m + r.line > 0 ? "W" : "L";
      }
      changed++;
    }
  }
  return changed;
}
const shift = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

export function parseCsv(t) {
  const [h, ...ls] = t.trim().split("\n"); const k = h.split(",");
  return ls.map((l) => { const c = l.split(","); return Object.fromEntries(k.map((x, i) => [x, c[i]])); });
}

// ---------- stats ----------
export const cost = (p) => p + FEE * p * (1 - p);          // buy price plus fee, per contract
export function summarize(rows) {
  const g = rows.filter((r) => r.result === "W" || r.result === "L");
  const n = g.length, w = g.filter((r) => r.result === "W").length;
  if (!n) return { n: 0, w: 0, l: 0, voids: rows.filter((r) => r.result === "void").length };
  const priced = g.filter((r) => r.ask != null);
  const hit = w / n, price = priced.reduce((s, r) => s + r.ask, 0) / (priced.length || 1);
  const out = { n, w, l: n - w, hit, voids: rows.filter((r) => r.result === "void").length };
  if (priced.length) {
    const y = (r) => (r.result === "W" ? 1 : 0);
    const pw = priced.filter((r) => r.result === "W").length / priced.length;
    out.price = price; out.edge = pw - price; out.pricedN = priced.length;
    out.roi = priced.reduce((s, r) => s + (y(r) - cost(r.ask)) / r.ask, 0) / priced.length;
    out.brierPrice = priced.reduce((s, r) => s + (r.ask - y(r)) ** 2, 0) / priced.length;
    const mod = priced.filter((r) => r.model != null);
    if (mod.length) out.brierModel = mod.reduce((s, r) => s + (r.model - y(r)) ** 2, 0) / mod.length;
    const fr = priced.filter((r) => r.fair != null);   // rows since rules 2026-12-26.1
    if (fr.length) out.brierFair = [fr.length, fr.reduce((s, r) => s + (r.fair - y(r)) ** 2, 0) / fr.length, fr.reduce((s, r) => s + (r.ask - y(r)) ** 2, 0) / fr.length];
    out.ci = clusteredCI(priced);
  }
  return out;
}
// 95% interval for hit - price, resampling games (picks in one game move together).
export function clusteredCI(rows, B = 2000, seed = 7) {
  const by = new Map(); for (const r of rows) { const k = r.date + "|" + (r.game || r.id); (by.get(k) || by.set(k, []).get(k)).push(r); }
  const cl = [...by.values()].map((c) => ({ n: c.length, e: c.reduce((s, r) => s + (r.result === "W" ? 1 : 0) - r.ask, 0) }));
  if (cl.length < 3) return null;
  let s = seed; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const est = [];
  for (let b = 0; b < B; b++) { let n = 0, e = 0; for (let i = 0; i < cl.length; i++) { const c = cl[(rnd() * cl.length) | 0]; n += c.n; e += c.e; } est.push(e / n); }
  est.sort((a, b) => a - b);
  return [est[Math.floor(B * 0.025)], est[Math.floor(B * 0.975)]];
}
const pct = (x) => (x == null ? "-" : (x * 100).toFixed(1) + "%");
const pts = (x) => (x == null ? "-" : (x >= 0 ? "+" : "") + (x * 100).toFixed(1));
const line = (name, s) => !s.n ? `| ${name} | 0 | - | - | - | - | - | - | - |` :
  `| ${name} | ${s.w}-${s.l}${s.voids ? ` (${s.voids}v)` : ""} | ${pct(s.hit)} | ${pct(s.price)} | ${pts(s.edge)} | ${s.ci ? `${pts(s.ci[0])} to ${pts(s.ci[1])}` : "-"} | ${pct(s.roi)} | ${s.brierModel?.toFixed(3) ?? "-"} | ${s.brierPrice?.toFixed(3) ?? "-"} |`;

export function clvStats(rows, closeFn) {
  const d = []; for (const r of rows) { if (!r.ticker || r.ask == null) continue; const c = closeFn(r); if (c != null) d.push(c - r.ask); }
  return d.length ? { n: d.length, avg: d.reduce((a, b) => a + b, 0) / d.length } : null;
}

export function report(rows, baseline, closeFn, holdoutMd) {
  const L = [];
  const props = rows.filter((r) => r.type === "prop");
  const bandOf = (r) => r.band || "66-75c";   // rows logged before 2026-12-28.2 were all 66-75c
  const groups = [["NBA probable", (r) => r.sport === "NBA" && r.list === "probable"], ["NBA +EV", (r) => r.sport === "NBA" && r.list === "ev"],
    ["NFL probable", (r) => r.sport === "NFL" && r.list === "probable"], ["NFL +EV", (r) => r.sport === "NFL" && r.list === "ev"],
    ...["NBA", "NFL"].flatMap((sp) => [...new Set(props.filter((r) => r.list === "priced").map(bandOf))].sort().map((b) => [`${sp} priced ${b} (reference)`, (r) => r.sport === sp && r.list === "priced" && bandOf(r) === b]))];
  L.push("# Results report", "", `Rows: ${rows.length} (graded ${rows.filter((r) => r.result === "W" || r.result === "L").length}, pending ${rows.filter((r) => !r.result).length}).`, "");
  L.push("## Running record (baseline + ledger rows after it)", "");
  if (baseline) {
    const cnt = (sport) => { const c = rows.filter((r) => r.counted && r.type === "prop" && r.sport === sport); return [c.filter((r) => r.result === "W").length, c.filter((r) => r.result === "L").length]; };
    const add = (b, a) => [b[0] + a[0], b[1] + a[1]];
    const nbaT = add(baseline.nba_since_oct31.no_coin_flips, cnt("NBA")), nflT = add(baseline.nfl_since_week5.no_coin_flips, cnt("NFL"));
    const f = (a) => `${a[0]}-${a[1]} (${pct(a[0] / (a[0] + a[1]))})`;
    L.push(`Baseline through ${baseline.throughDate} (rebuilt from chat history), plus ledger rows marked counted.`, "", `- NBA props since Oct 31: ${f(nbaT)}`, `- NFL props since Week 5: ${f(nflT)}`, `- Combined: ${f(add(nbaT, nflT))}`, "");
    const sp = rows.filter((r) => r.counted && r.type !== "prop"), sw = sp.filter((r) => r.result === "W").length, sl = sp.filter((r) => r.result === "L").length;
    L.push(`- NFL spreads/totals (separate): ${baseline.nfl_spreads_totals[0] + sw}-${baseline.nfl_spreads_totals[1] + sl}`, "");
  }
  L.push("## Edge by list (ledger rows with a price; includes pre-ledger research rows)", "", "The priced lists replaced the probable lists on 2026-12-26. They are graded here but are not picks, so they are not in the running record. Edge = hit rate minus average buy price. Interval resamples whole games. Brier: lower is better. The model column is the raw model.", "",
    "| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |", "|---|---|---|---|---|---|---|---|---|");
  for (const [n, f] of groups) L.push(line(n, summarize(props.filter(f))));
  L.push("", "### Side by side: +EV clean vs flagged (Under with a 20+ minute teammate out), and all vs filtered (no Overs under 45c)", "");
  L.push("| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |", "|---|---|---|---|---|---|---|---|---|");
  L.push(line("+EV clean", summarize(props.filter((r) => r.list === "ev" && !r.flag))), line("+EV flagged", summarize(props.filter((r) => r.list === "ev" && r.flag))),
    line("+EV all", summarize(props.filter((r) => r.list === "ev"))), line("+EV filtered", summarize(props.filter((r) => r.list === "ev" && !(r.side === "Over" && r.ask < 0.45)))));
  for (const sport of ["NBA", "NFL"]) { const f = summarize(props.filter((r) => r.sport === sport)).brierFair; if (f) L.push("", `Corrected hit chance, ${sport}: Brier ${f[1].toFixed(3)} against ${f[2].toFixed(3)} for the price, on ${f[0]} picks.`); }
  const rc = props.filter((r) => r.roleChange);
  if (rc.length) L.push("", "### Picks marked \"role changed\" (still counted in the record)", "", "| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |", "|---|---|---|---|---|---|---|---|---|", line("Role changed", summarize(rc)));
  // The holdout is graded by scripts/grade_nba.mjs on every board candidate, with EV from the raw model. Ledger "ev" is the
  // blended EV, so it cannot be used here. Copy the official result instead of recomputing it.
  L.push("", holdoutMd ? holdoutMd.trim() : "## Holdout\n\nSee results/NBA_HOLDOUT.md on the snapshots branch.");
  const sp = rows.filter((r) => r.type !== "prop");
  L.push("", "## Spreads / totals (separate tracker)", "", "| List | W-L |", "|---|---|");
  for (const l of ["spread_probable", "spread_tilt", "total"]) { const s = sp.filter((r) => r.list === l); L.push(`| ${l} | ${s.filter((r) => r.result === "W").length}-${s.filter((r) => r.result === "L").length} |`); }
  if (closeFn) { const c = clvStats(props, closeFn); L.push("", "## Closing-line value", "", c ? `${c.n} picks with a later price: average ask moved ${pts(c.avg)} pts from list time to the last snapshot before tip. Positive = the market moved toward our side.` : "No later snapshot found for these picks yet."); }
  L.push("", "## Calendar (daily record, props, counted rows only)", "");
  const days = new Map(); for (const r of props.filter((r) => r.counted)) { const d = days.get(r.date) || days.set(r.date, [0, 0, 0]).get(r.date); if (r.result === "W") d[0]++; else if (r.result === "L") d[1]++; else d[2]++; }
  for (const [d, v] of [...days].sort()) L.push(`- ${d}: ${v[0]}-${v[1]}${v[2] ? ` (${v[2]} pending/void)` : ""}`);
  return L.join("\n") + "\n";
}

// Ask from the last snapshot taken after the pick was priced and before the game started. Null when there is none.
export function makeCloseFn(snapDir) {
  if (!snapDir || !fs.existsSync(snapDir)) return null;
  const times = [];
  for (const d of fs.readdirSync(snapDir).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)))
    for (const t of fs.readdirSync(`${snapDir}/${d}`).filter((x) => /^\d{4}Z$/.test(x)))
      times.push({ dir: `${snapDir}/${d}/${t}`, ms: Date.parse(`${d}T${t.slice(0, 2)}:${t.slice(2, 4)}:00Z`) });
  times.sort((a, b) => b.ms - a.ms);
  const cache = new Map();
  return (r) => {
    if (!r.snapshotAt || !r.tip) return null;
    const from = Date.parse(r.snapshotAt) + 60e3, to = Date.parse(r.tip);   // folder names drop the seconds
    const hit = times.find((x) => x.ms > from && x.ms < to); if (!hit) return null;
    const f = `${hit.dir}/kalshi_${r.ticker.split("-")[0]}.json`; if (!fs.existsSync(f)) return null;
    if (!cache.has(f)) cache.set(f, new Map(JSON.parse(fs.readFileSync(f, "utf8")).markets.map((m) => [m.ticker, m])));
    const m = cache.get(f).get(r.ticker); if (!m) return null;
    const v = Number(r.side === "Over" ? m.yes_ask_dollars : m.no_ask_dollars);
    return v > 0 && v < 1 ? v : null;
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cmd = process.argv[2], L = arg("ledger", "ledger/picks.jsonl");
  if (cmd === "grade") {
    const rows = readLedger(L);
    const j = (p) => (p && fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null);
    const gp = arg("games"); const games = gp && fs.existsSync(gp) ? parseCsv(fs.readFileSync(gp, "utf8")) : null;
    const n = gradeRows(rows, { nba: j(arg("nba", "nba-trend-logs.json")), nfl: j(arg("nfl", "trend-logs.json")), games, nowMs: arg("now") ? Date.parse(arg("now")) : Date.now() });
    writeLedger(L, rows); console.log(`graded ${n} rows; pending ${rows.filter((r) => !r.result).length}`);
  } else if (cmd === "report") {
    const rows = readLedger(L); const b = arg("baseline"); const base = b && fs.existsSync(b) ? JSON.parse(fs.readFileSync(b, "utf8")) : null;
    const h = arg("holdout"), md = report(rows, base, makeCloseFn(arg("snap")), h && fs.existsSync(h) ? fs.readFileSync(h, "utf8") : null);
    if (arg("out")) fs.writeFileSync(arg("out"), md); else process.stdout.write(md);
  } else if (cmd === "add") {
    const rows = readLedger(L), ids = new Set(rows.map((r) => r.id));
    const nu = fs.readFileSync(arg("file"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((r) => !ids.has(r.id));
    writeLedger(L, rows.concat(nu)); console.log(`added ${nu.length} rows`);
  } else { console.error("usage: ledger.mjs grade|report|add"); process.exit(1); }
}
