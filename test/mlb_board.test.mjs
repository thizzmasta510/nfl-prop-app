import assert from "node:assert/strict";
import fs from "node:fs";
import worker from "../src/index.js";
const src = fs.readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
// list logic used by the page
const code = src.slice(src.indexOf("function mlbPick("), src.indexOf("function mlbTable("));
const mlbPick = new Function(code + "; return mlbPick;")();
const t = new Date(Date.now() + 3600e3).toISOString(), row = (o) => ({ player: "A", prop: "k", over: 0.62, under: 0.4, fair: 0.61, model: 0.66, vol: 100, start: t, ...o });
const rows = [row({}), row({ line: 2, over: 0.7, under: 0.32, fair: 0.69 }), row({ player: "B", over: 0.3, under: 0.72, fair: 0.29, model: 0.2 }), row({ player: "C", vol: 5 }), row({ player: "D", start: "2026-01-01T00:00:00Z" }), row({ player: "E", prop: "hr", over: 0.15, under: 0.87, fair: 0.14 })];
const got = mlbPick(rows, ["k", "h", "tb"], 0.6, 0.75, ["Over", "Under"], 15);
assert.deepEqual(got.map((x) => [x.r.player, x.side]), [["B", "Under"], ["A", "Over"]]);   // one line each, best first, thin and started games dropped
assert.equal(got[1].ask, 0.7);
assert.deepEqual(mlbPick(rows, ["hr"], 0.03, 0.4, ["Over"], 10).map((x) => x.r.player), ["E"]);
// endpoint: missing file is an empty board, a broken source is an error
const real = globalThis.fetch, env = { APP_SECRET: "test-only", PROP_DATA: { get: async () => null, put: async () => {}, list: async () => ({ objects: [] }) } };
const call = () => worker.fetch(new Request("https://x.test/api/mlb-board", { headers: { "X-App-Secret": "test-only", Authorization: "Bearer test-only" } }), env, { waitUntil() {} });
globalThis.fetch = async () => new Response("", { status: 404 }); let r = await call();
assert.equal(r.status, 200); assert.deepEqual((await r.json()).rows, []);
globalThis.fetch = async () => new Response(JSON.stringify({ date: "2027-04-01", rows: [1] })); assert.equal((await (await call()).json()).rows.length, 1);
globalThis.fetch = async () => new Response("", { status: 500 }); assert.equal((await call()).status, 502);
assert.equal((await worker.fetch(new Request("https://x.test/api/mlb-board"), env, { waitUntil() {} })).status, 401);   // needs sign-in
console.log("mlb board tests passed, endpoint status", r.status);
globalThis.fetch = real;
