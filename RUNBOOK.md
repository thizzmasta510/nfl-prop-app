# Runbook

## Each game day
1. Snapshots run on schedule, usually 3-6 hours late. Lists build after each one and log to the ledger. Nothing to do.
2. To force it: Actions > Daily price snapshot > Run workflow. Lists follow by themselves.
3. Read `lists/` or the run summary. Re-check prices and NFL inactives before buying.
4. Grading runs when new stats land (NBA about midday Pacific). Read `ledger/REPORT.md`.

## Files
- `config/rules.json` all thresholds. `config/RULES_CHANGELOG.md` why. Bump `version` on any change.
- `scripts/ledger.mjs` grade / report / add. `scripts/build_lists.mjs` lists.
- `ledger/seed/` starting ledger (the 30 NBA picks sent 2026-12-23) and baseline totals through 2026-12-21. The live ledger is `ledger/picks.jsonl` on the snapshots branch.
- Tests: `node test/build_lists.test.mjs`. Replay: `node test/replay_2026-12-23.mjs <snapshot dir>`.

## Known limits
- NFL props grade from `trend-logs.json` (updated Tue/Fri), so NFL results appear after the next refresh. Spreads/totals grade from nflverse `games.csv`.
- The baseline totals were rebuilt from 1,671 chat turns (+-1 on one slate).
