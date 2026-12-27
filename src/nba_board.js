// NBA Board: the NFL "most probable near -250" workflow, automated for the NBA.
//
// 1. Kalshi lists NBA player props as "X+" ladders (e.g. "Jalen Brunson: 25+
//    points"). Each rung is Over X-0.5; the Under is the other side of the rung.
// 2. Keep sides the market prices inside a band (default 66-75%, about -195 to
//    -300), skip games that have started, players with no recent games, wide
//    spreads, and sides where the model strongly disagrees with the market.
// 3. Rank what is left by the model's probability, with the matchup context
//    and the last-10 record at that number next to it.
//
// Pure functions; the Worker fetches the markets (src/index.js). Research tool:
// the market price is usually the better estimate, and a big model-over-market
// gap is more often model error than value.

import { normalizeName } from "./model.js";
import { gameLogs } from "./trends.js";
import { nbaProjection, probAtLeast, matchupFactor, nextGame, posGroup } from "./nba_model.js";
import { injuryFor, teammatesOut, SKIP_STATUSES, PLAY_PROBABILITY } from "./nba_injuries.js";
import { opportunityLogs, opportunityProjection, efficiencyIndex, currentCorrection, OPP_STATS } from "./nba_opportunity.js";
import { nbaHitChance, historyIndex } from "./hit_chance.js";

export const KALSHI_NBA_SERIES = { points: "KXNBAPTS", rebounds: "KXNBAREB", assists: "KXNBAAST", threes: "KXNBA3PT" };
const MONTHS = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };

// "26OCT21NYKCLE" -> "2026-10-21"
export function eventDate(eventTicker) {
  const seg = String(eventTicker || "").split("-")[1] || "";
  const m = seg.match(/^(\d{2})([A-Z]{3})(\d{2})/);
  if (!m || !MONTHS[m[2]]) return null;
  return `20${m[1]}-${String(MONTHS[m[2]]).padStart(2, "0")}-${m[3]}`;
}

const price = (dollars, cents) => {
  const d = Number(dollars);
  if (dollars !== undefined && dollars !== null && dollars !== "" && Number.isFinite(d)) return d;
  const c = Number(cents);
  return cents !== undefined && cents !== null && Number.isFinite(c) ? c / 100 : null;
};

/** One Kalshi market object -> { player, strike, stat, date, bid, ask, mid, ticker } or null. */
export function parseKalshiMarket(m, stat) {
  if (!m || !m.ticker) return null;
  if (m.status && !["active", "open", "initialized"].includes(String(m.status).toLowerCase())) return null;
  const title = String(m.title || m.yes_sub_title || "");
  const t = title.match(/^\s*(.+?)\s*:\s*(\d+)\s*\+/);
  const strikeFromTicker = Number(String(m.ticker).split("-").pop());
  const strike = t ? Number(t[2]) : strikeFromTicker;
  const player = t ? t[1] : null;
  if (!player || !Number.isFinite(strike) || strike <= 0) return null;
  const bid = price(m.yes_bid_dollars, m.yes_bid), ask = price(m.yes_ask_dollars, m.yes_ask), last = price(m.last_price_dollars, m.last_price);
  // Kalshi sets no_bid = 1 - yes_ask and no_ask = 1 - yes_bid. A row where the two sides disagree is a bad read
  // (the wrong side, or a stale book), so it is set aside rather than priced.
  const nb = price(m.no_bid_dollars, m.no_bid), na = price(m.no_ask_dollars, m.no_ask);
  if ((ask !== null && ask > 0 && nb !== null && nb > 0 && Math.abs((1 - nb) - ask) > 0.04) ||
      (bid !== null && bid > 0 && na !== null && na > 0 && Math.abs((1 - na) - bid) > 0.04)) return null;
  let mid = null;
  if (bid !== null && ask !== null && bid > 0 && ask > 0 && ask < 1 && ask >= bid) mid = (bid + ask) / 2;
  else if (last !== null && last > 0 && last < 1) mid = last;
  if (mid === null) return null;
  return { ticker: m.ticker, event: m.event_ticker || String(m.ticker).split("-").slice(0, 2).join("-"),
    date: eventDate(m.event_ticker || m.ticker), player, norm: normalizeName(player), stat, strike,
    bid: bid && bid > 0 ? bid : null, ask: ask && ask > 0 && ask < 1 ? ask : null, mid,
    spread: bid && ask && ask >= bid ? ask - bid : null };
}

/**
 * A "N+" ladder can only get cheaper as N rises. A higher rung priced above a lower rung of the same
 * player and stat (by more than 2 cents) means one of the two quotes is wrong, so that rung is dropped.
 * Works on parsed markets ({ ticker, strike, mid }); the group is the ticker without its strike.
 */
export function dropBrokenRungs(markets) {
  const groups = new Map();
  for (const m of markets || []) { const k = String(m.ticker).replace(/-[^-]*$/, ""); (groups.get(k) || groups.set(k, []).get(k)).push(m); }
  const bad = new Set();
  for (const list of groups.values()) {
    list.sort((a, b) => a.strike - b.strike);
    let floor = Infinity;
    for (const m of list) { if (m.mid > floor + 0.02) bad.add(m); else floor = Math.min(floor, m.mid); }
  }
  return (markets || []).filter((m) => !bad.has(m));
}

function gameOn(doc, team, date) {
  for (const g of doc.upcoming || []) {
    if ((g.home === team || g.away === team) && (!date || g.date === date)) {
      return { gameId: g.g, date: g.date, tip: g.tip, home: g.home === team, opp: g.home === team ? g.away : g.home };
    }
  }
  return null;
}

const shortKey = (norm) => { const p = norm.split(" "); return p.length < 2 ? norm : `${p[0][0]} ${p[p.length - 1]}`; };

const DAY = 86400000;
const dayMs = (d) => Date.parse(String(d).slice(0, 10) + "T00:00:00Z");
const ymdOf = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Did the team play (or is it scheduled to play) the day before `date`? */
function backToBack(doc, team, date) {
  if (!team || !date) return false;
  const prev = ymdOf(dayMs(date) - DAY);
  return (doc.teamGames || []).some((g) => g.t === team && String(g.d) === prev) ||
    (doc.upcoming || []).some((g) => (g.home === team || g.away === team) && g.date === prev);
}

/**
 * opts: { markets: [parsed], doc, ctx, season, nowMs, band: [lo, hi], limit, injuries,
 *         sortBy = "market" | "model", onePerPlayer = true, dnpRule = "no" | "void",
 *         maxSpread = 0.10, disagree = 0.10, staleDays = 21 }
 *
 * Band and sort use the BUY price (the ask for an Over, 1 - bid for an Under), the
 * price you can actually get; the mid is used only when there is no quote.
 * Default sort is by that market price, with the model as a veto: within a narrow
 * band, ranking by the model mostly ranks the model's own errors (it has not been
 * shown to beat the market). sortBy = "model" is kept as a research view.
 * dnpRule: how Kalshi settles a player who does not play. "no" (default) treats it
 * as a No, so P(Over) = P(plays) x P(Over | plays); "void" uses P(Over | plays).
 * Check the contract terms on Kalshi and set KALSHI_DNP_RULE if they say void.
 */
/**
 * A limit price to rest instead of paying the ask: the side's mid + 1 cent, in whole
 * cents (Kalshi's tick), never above the current buy price. Resting orders that fill
 * as makers pay no fee on most Kalshi markets; taking the ask pays the spread plus the
 * taker fee.
 */
export function suggestedLimit(mid, buy) {
  const m = Number(mid);
  if (!(m > 0 && m < 1)) return null;
  let p = Math.floor((m + 0.01) * 100 + 1e-9) / 100;
  const b = Number(buy);
  if (b > 0 && b < 1 && p > b) p = b;
  return Math.round(p * 100) / 100;
}

// Expected value of buying one side at the ask, per dollar staked, after Kalshi's taker
// fee (7% x price x (1 - price) per contract, rounded up to a cent on the whole order).
//
// The chance used is not the app's raw estimate. The Kalshi price has been the more
// accurate number, so the chance starts at the Kalshi mid and moves only part of the
// way (in log-odds) toward the estimate: blendWithPrice(). The share it moves is fixed per
// sport in PRICE_WEIGHT, the same numbers as modelWeight in config/rules.json (a test
// checks they match). The Model Report still shows what the graded slates would fit, but
// that fit never changes the Boards. See config/RULES_CHANGELOG.md, 2026-12-26.
export const PRICE_WEIGHT = { nba: 0.14, nfl: 0 };
export const KALSHI_TAKER_FEE = 0.07;
// errorGap: an estimate 25+ points above the price is set aside, not listed. On real prices
// those were players whose role had just changed (a back with 4 games on file priced as the
// starter): the app is missing news, and blending alone still ranked them first.
export const EV_RULES = { band: [0.30, 0.65], minEv: 0.03, priorNights: 1000, errorGap: 0.25, rawErrorGap: 0.15 };
const lgt = (p) => { const q = Math.min(0.999, Math.max(0.001, p)); return Math.log(q / (1 - q)); };
/** The Kalshi mid moved `w` of the way (log-odds) toward the estimate. 0 = the mid itself, 1 = the estimate. */
export function blendWithPrice(estimate, mid, w) {
  if (!(w >= 0 && w <= 1)) throw new Error("blendWithPrice needs a weight from 0 to 1");
  if (!(estimate >= 0 && estimate <= 1)) return null;
  if (!(mid > 0 && mid < 1)) return null;
  if (w === 0) return mid;
  return 1 / (1 + Math.exp(-(lgt(mid) + w * (lgt(estimate) - lgt(mid)))));
}
export function evPerDollar(estimate, price, fee = KALSHI_TAKER_FEE) {
  if (!(price > 0 && price < 1) || !(estimate >= 0 && estimate <= 1)) return null;
  return (estimate - price - fee * price * (1 - price)) / price;
}

/** The chance shown and sorted on: the corrected one, or the estimate on rows without it. */
const shown = (r) => (Number.isFinite(r.fair) ? r.fair : r.model);
/** Board order. "edge" = corrected chance / price (expected return per dollar), the useful order for plus-money bands;
 *  "ev" = expected value after the fee, highest first. */
export function boardSort(sortBy) {
  if (sortBy === "ev") return (a, b) => b.ev - a.ev || b.model - a.model;
  if (sortBy === "edge") return (a, b) => shown(b) / b.market - shown(a) / a.market || shown(b) - shown(a);
  if (sortBy === "model") return (a, b) => shown(b) - shown(a) || b.market - a.market;
  return (a, b) => b.market - a.market || b.model - a.model;
}

export function buildNbaBoard(opts) {
  const { doc, ctx, season } = opts;
  const markets = dropBrokenRungs(opts.markets);
  const nowMs = opts.nowMs ?? Date.now();
  const [lo, hi] = opts.band || [0.66, 0.75];
  const maxSpread = opts.maxSpread ?? 0.10, disagree = opts.disagree ?? 0.10, staleDays = opts.staleDays ?? 21;
  // Coin-flip band (about -110 to +100): a pick only makes sense where the model disagrees with
  // the price, so minGap requires the model to be that far ABOVE the buy price; errorGap sets
  // aside sides where the model is so far above that it is more likely a data error.
  const minGap = Number.isFinite(opts.minGap) ? opts.minGap : null, errorGap = Number.isFinite(opts.errorGap) ? opts.errorGap : null;
  const minEv = Number.isFinite(opts.minEv) ? opts.minEv : null;   // EV list: keep a side only at this EV or better
  const evWeight = Number.isFinite(opts.evWeight) ? opts.evWeight : PRICE_WEIGHT.nba;
  const dataErrors = [];
  const sortBy = ["model", "edge", "ev"].includes(opts.sortBy) ? opts.sortBy : "market";
  const onePerPlayer = opts.onePerPlayer !== false;
  const dnpRule = opts.dnpRule === "void" ? "void" : "no";
  const rankBy = ["hit", "proj"].includes(opts.rankBy) ? opts.rankBy : "model";
  const excluded = { unknownPlayer: 0, inactive: 0, started: 0, notOnSchedule: 0, wideSpread: 0, outOfBand: 0,
    modelDisagrees: 0, fewGames: 0, injured: 0, duplicateRung: 0, belowMinGap: 0, belowMinEv: 0, likelyDataError: 0 };
  const inj = opts.injuries || null;             // injuryIndex(...) or null
  const injuredSkipped = new Map(), notScheduled = new Set();
  const unknown = new Set();
  const logsByStat = {};
  const newestDate = (doc.players || []).reduce((mx, r) => (String(r.date) > mx ? String(r.date) : mx), "");
  const hasSchedule = Array.isArray(doc.upcoming) && doc.upcoming.length > 0;
  // Opportunity projection (points and threes): built once, only when the logs carry shot data.
  let oppLogs = null, effIdx = null;
  const older = historyIndex(doc, normalizeName);   // games 21-40 per player, when the data job provides them
  const oppCache = new Map(), oppCorr = {};

  let rows = [];
  for (const mk of markets) {
    let logs = logsByStat[mk.stat];
    if (!logs) {
      const byNorm = gameLogs(doc.players || [], { sport: "nba", stat: mk.stat, season });
      const byShort = new Map();
      for (const p of byNorm.values()) { const k = shortKey(p.norm); byShort.set(k, byShort.has(k) ? null : p); } // null = ambiguous
      logs = logsByStat[mk.stat] = { byNorm, byShort };
    }
    const p = logs.byNorm.get(mk.norm) || logs.byShort.get(shortKey(mk.norm)) || null;
    if (!p) { excluded.unknownPlayer++; unknown.add(mk.player); continue; }
    // Official injury report: skip Out / Doubtful; Questionable and Probable are kept,
    // with their chance of playing applied below.
    const ir = injuryFor(inj, p.norm, p.team);
    if (ir && SKIP_STATUSES.has(ir.status)) { excluded.injured++; injuredSkipped.set(p.name, ir.status); continue; }
    const lastDate = p.games.length ? String(p.games[0].tag) : "";
    if (!lastDate || (newestDate && (dayMs(newestDate) - dayMs(lastDate)) / DAY > staleDays)) { excluded.inactive++; continue; }
    // This market's game must be on the schedule with tip-off still ahead. Games
    // missing from the schedule (postponed, moved, or the schedule is stale) are
    // counted separately from games that have started, and listed.
    let ng = null;
    if (hasSchedule) {
      ng = gameOn(doc, p.team, mk.date);
      if (!ng) { excluded.notOnSchedule++; notScheduled.add(`${p.team} ${mk.date}`); continue; }
      if (Date.parse(ng.tip) <= nowMs) { excluded.started++; continue; }
    } else {
      ng = nextGame(doc, p.team, nowMs);
    }
    if (mk.spread !== null && mk.spread > maxSpread) { excluded.wideSpread++; continue; }
    const mf = matchupFactor(mk.stat, ctx, p.team, ng && ng.opp, p.position);
    const proj = nbaProjection(p.games, ng ? mf.factor : 1, mk.stat);
    if (!proj) { excluded.fewGames++; continue; }
    const pOverIfPlays = probAtLeast(mk.strike, proj.mean, proj.dispersion);
    let opp = null;
    if (OPP_STATS.includes(mk.stat)) {
      if (!oppLogs) { oppLogs = opportunityLogs(doc.players || []); effIdx = efficiencyIndex(doc); }
      const ck = `${p.norm}|${mk.stat}|${mf.factor}`;
      if (!oppCache.has(ck)) {
        const og = oppLogs.get(p.norm);
        oppCorr[mk.stat] ||= currentCorrection(oppLogs, mk.stat);
        oppCache.set(ck, og ? opportunityProjection(og.games, mk.stat, ng ? mf.factor : 1, { totals: effIdx.get(p.norm) || null, scoringAdj: oppCorr[mk.stat].factor }) : null);
      }
      opp = oppCache.get(ck);
    }
    const oppOverIfPlays = opp ? probAtLeast(mk.strike, opp.mean, opp.dispersion) : null;
    // Hit chance: the estimate above (Proj where it exists) after the second pass over
    // his longer record and last-game minutes (src/hit_chance.js).
    const og40 = older.get(p.norm) || [];
    const hc = nbaHitChance(mk.stat, { pOver: oppOverIfPlays ?? pOverIfPlays, strike: mk.strike, modelMean: proj.mean, projMinutes: proj.minutes, factor: ng ? mf.factor : 1,
      games: p.games.slice(0, 20).map((g) => ({ value: g.value, minutes: g.minutes })).concat(og40.map((g) => ({ value: g[mk.stat], minutes: g.minutes }))) });
    const pPlays = ir ? (PLAY_PROBABILITY[ir.status] ?? 1) : 1;
    const pOver = dnpRule === "no" ? pPlays * pOverIfPlays : pOverIfPlays;
    const gameDate = (ng && ng.date) || mk.date;
    const daysOff = gameDate && lastDate ? Math.round((dayMs(gameDate) - dayMs(lastDate)) / DAY) : null;
    const flags = {
      backToBack: backToBack(doc, p.team, gameDate),
      returning: daysOff !== null && daysOff > 10 ? daysOff : null,  // days since his last game
      matchupCapped: !!mf.capped,
    };
    const last10 = p.games.slice(0, 10).map((g) => g.value);
    // rankBy "proj": the opportunity projection decides (filters, gap, sort) where it exists
    // (points, 3-pointers); the current model stays on every row as modelCurrent.
    const projOver = opp ? (dnpRule === "no" ? pPlays * oppOverIfPlays : oppOverIfPlays) : null;
    const hitOver = hc ? (dnpRule === "no" ? pPlays * hc.pOver : hc.pOver) : null;
    const useHit = rankBy === "hit" && hitOver !== null;
    const useProj = !useHit && rankBy !== "model" && projOver !== null;
    const sides = [
      { side: "Over", mid: mk.mid, buy: mk.ask, cur: pOver, proj: projOver, hit: hitOver, hits: last10.filter((v) => v >= mk.strike).length },
      { side: "Under", mid: 1 - mk.mid, buy: mk.bid !== null ? 1 - mk.bid : null, cur: 1 - pOver, proj: projOver === null ? null : 1 - projOver, hit: hitOver === null ? null : 1 - hitOver, hits: last10.filter((v) => v < mk.strike).length },
    ];
    for (const s of sides) s.model = useHit ? s.hit : useProj ? s.proj : s.cur;
    for (const s of sides) {
      const price = s.buy !== null && s.buy > 0 && s.buy < 1 ? s.buy : s.mid;   // what you can actually get
      if (price < lo || price > hi) { excluded.outOfBand++; continue; }
      if (s.model < price - disagree) { excluded.modelDisagrees++; continue; }
      if (minGap !== null && s.model < price + minGap) { excluded.belowMinGap++; continue; }
      const fair = blendWithPrice(s.model, s.mid, evWeight), ev = evPerDollar(fair, price);
      if (minEv !== null && !(ev >= minEv)) { excluded.belowMinEv++; continue; }
      if (errorGap !== null && s.model - price > errorGap) { excluded.likelyDataError++; dataErrors.push({ player: p.name, side: s.side, line: mk.strike - 0.5, stat: mk.stat, model: s.model, market: price }); continue; }
      const O = ng && ctx && ctx.teams[ng.opp];
      const grp = posGroup(p.position);
      const d = ng && ctx && grp && ctx.dvp[ng.opp] && ctx.dvp[ng.opp][grp] && ctx.dvp[ng.opp][grp][mk.stat];
      const avgMin = (norm) => {
        const q = logs.byNorm.get(norm);
        const ms = q ? q.games.slice(0, 10).map((x) => x.minutes).filter((x) => Number.isFinite(x)) : [];
        return ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length) : null;
      };
      rows.push({
        player: p.name, norm: p.norm, team: p.team, position: p.position, stat: mk.stat, ticker: mk.ticker,
        side: s.side, line: mk.strike - 0.5, rung: `${mk.strike}+`,
        market: price, mid: s.mid, buy: s.buy, priceBasis: price === s.buy ? "buy" : "mid",
        spread: mk.spread, limit: suggestedLimit(s.mid, s.buy),
        model: s.model, modelCurrent: s.cur, modelProj: s.proj, hitChance: s.hit, ev, evRaw: evPerDollar(s.model, price), fair, rankedBy: useHit ? "hit" : useProj ? "proj" : "model",
        hit: hc ? { games: hc.games, share: s.side === "Over" ? hc.share : 1 - hc.share, lastMin: hc.lastMin } : null,
        modelIfPlays: s.side === "Over" ? pOverIfPlays : 1 - pOverIfPlays, pPlays,
        gap: s.model - price,
        caution: s.model - price > 0.10 ? "model far above market: more likely model error than value" : null,
        injury: ir ? { status: ir.status, reason: ir.reason } : null,
        teammatesOut: teammatesOut(inj, p.team, p.norm, avgMin).slice(0, 4),
        reportPending: inj ? inj.notSubmitted.has(p.team) : false,
        flags,
        projection: proj.mean, minutes: proj.minutes, minutesSd: proj.minutesSd,
        // Opportunity projection: shots x regressed efficiency. Shown next to the model,
        // not used to pick or filter (see backtest/nba_opportunity_backtest.mjs).
        opportunity: opp ? {
          mean: opp.mean, floor: opp.floor, median: opp.median, ceiling: opp.ceiling,
          model: s.proj,
          volumePerMin: opp.volumePerMin, efficiency: opp.efficiency, efficiencyRaw: opp.efficiencyRaw,
          flag: opp.volume.flag, note: opp.volume.note, scoringAdj: opp.scoringAdj,
        } : null,
        last10, last10Record: `${s.hits} of ${last10.length}`,
        game: ng ? { opp: ng.opp, home: ng.home, tip: ng.tip, date: ng.date } : { date: mk.date },
        context: {
          paceRank: O ? O.paceRank : null, drtgRank: O ? O.drtgRank : null,
          dvp: d ? { group: grp, rank: d.rank, of: d.of } : null, factor: mf.factor,
        },
      });
    }
  }
  // One row per player, stat and side: neighboring rungs (Under 29.5 and Under 24.5
  // points) are the same bet on the same game, so keep the one the market rates
  // most likely and count the rest.
  if (onePerPlayer) {
    const best = new Map();
    for (const r of rows) {
      const k = `${r.norm}|${r.stat}|${r.side}`;
      const cur = best.get(k);
      if (!cur || r.market > cur.market) { if (cur) excluded.duplicateRung++; best.set(k, { ...r, otherRungs: (cur ? cur.otherRungs + 1 : 0) }); }
      else { excluded.duplicateRung++; cur.otherRungs++; }
    }
    rows = [...best.values()];
  }
  // Flag players who appear in more than one market (points and 3-pointers move together).
  const perPlayer = {};
  for (const r of rows) perPlayer[r.norm] = (perPlayer[r.norm] || 0) + 1;
  for (const r of rows) r.sameGameRows = perPlayer[r.norm] - 1;
  rows.sort(boardSort(sortBy));
  return {
    band: [lo, hi], priceBasis: "buy price (mid when there is no quote)", sortBy, dnpRule, rankBy,
    scoringCorrection: oppCorr.points || null,
    count: rows.length, excluded, unknownPlayers: [...unknown].slice(0, 25), minGap, minEv, evWeight,
    // points / 3-pointers asked for but the logs carry no shot data: Proj cannot run and the hit chance starts from the Model
    projMissing: oppLogs !== null && oppLogs.size === 0, dataErrors: dataErrors.slice(0, 15),
    injuredSkipped: [...injuredSkipped].slice(0, 25).map(([name, status]) => ({ name, status })),
    notOnSchedule: [...notScheduled].slice(0, 25),
    injuries: inj ? inj.meta : null,
    rows: rows.slice(0, opts.limit ?? 25),
    note: "Kalshi 'X+' rungs: Over = X-0.5, Under = the other side of the rung. A side is kept when its buy price is inside the band and the model is not 10+ points below it; one rung per player, stat and side. " +
      (sortBy === "market" ? "Sorted by market price; the model is only a veto." : "Sorted by the model (research view; the model has not been shown to beat the market).") +
      " Out and Doubtful players are skipped; Questionable and Probable players' chance of playing (rough, unfitted: 75% and 97%) is applied" +
      (dnpRule === "no" ? ", assuming a player who doesn't play settles as No" : "") + ". Teammates out, back-to-backs and returns from absence are shown, not modeled. Check lineups before tip-off.",
  };
}

// American odds for a probability (for display).
export function americanOdds(p) {
  if (!(p > 0 && p < 1)) return null;
  return p >= 0.5 ? -Math.round((100 * p) / (1 - p)) : Math.round((100 * (1 - p)) / p);
}
