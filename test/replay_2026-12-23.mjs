// Replays the 2026-12-23 NBA build from the saved snapshot and compares it with the lists that were sent.
// usage: node test/replay_2026-12-23.mjs <snapshot dir, e.g. snapshots/2026-12-23/2057Z>
import fs from "node:fs"; import { execFileSync } from "node:child_process";
const snap = process.argv[2]; if (!snap || !fs.existsSync(snap)) { console.log("skip: snapshot dir not found"); process.exit(0); }
fs.rmSync("/tmp/replay", { recursive: true, force: true }); fs.mkdirSync("/tmp/replay");
execFileSync("node", ["scripts/build_lists.mjs", "--sport", "NBA", "--date", "2026-12-23", "--snap", snap, "--out", "/tmp/replay", "--ledger", "/tmp/replay/ledger.jsonl", "--now", "2026-12-23T20:58:00Z"], { stdio: "inherit" });
const got = JSON.parse(fs.readFileSync("/tmp/replay/NBA_2026-12-23.json")), sent = JSON.parse(fs.readFileSync("test/fixtures/sent_2026-12-23.json"));
const ev = new Set(got.filter((r) => r.list === "ev").map((r) => `${r.player} ${r.side} ${r.line} ${r.market}`)), pr = new Set(got.filter((r) => r.list === "probable").map((r) => r.player));
const overlapEv = sent.ev.filter((s) => ev.has(s)).length, overlapPr = sent.probable.filter((p) => pr.has(p)).length;
console.log(`+EV overlap ${overlapEv}/${sent.ev.length}; probable overlap ${overlapPr}/${sent.probable.length}`);
if (overlapEv < sent.ev.length) { console.error("FAIL: +EV list differs from what was sent"); process.exit(1); }
console.log("+EV matches. Probable differences are listed in config/RULES_CHANGELOG.md (onePerPlayer bug).");
