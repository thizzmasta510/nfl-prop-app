# Research principles (read before changing anything)

1. **Goal:** accurate hit-rate estimates for props, not beating the market. Judge every list by edge (hit rate minus buy price), not by win-loss.
2. **Bands:** priced = buy 50-66c (-200 to -100; see `priced.band` in config/rules.json), a reference table and not picks (called "probable" until 2026-12-26); +EV = 30-65c with EV 3%+ after the 7% fee (fee is 0.07 x price x (1 - price), win or lose).
3. **Every rule needs a changelog line** (`config/RULES_CHANGELOG.md`) with the test that supports it. No evidence = label it "judgment".
4. **Rules freeze during a test period.** The pre-registered holdout (EV 15%+, from 2026-12-15, settles at 150 picks, success = 95% interval clustered by game above 0) is the only path to promoting a rule.
5. **Lists come from code, not by hand.** `scripts/build_lists.mjs` + `config/rules.json`. A manual skip must be written into the list file as a note or it does not happen.
6. **Log before the games.** Every pick goes into the ledger (`ledger/picks.jsonl` on the snapshots branch) with team, game, tip, price, model and rules version. Never edit a result by hand; regrade.
7. **Verify, don't assume.** Tests run on every push (`ci.yml`). Prices are re-checked near tip; picks with a moved price get EV recomputed (`--verified`).
8. **Known data gaps:** scheduled jobs start 3-6 hours late; ESPN injury summaries truncate; there is no NFL inactives feed (the role-change rule catches some of it, not all). Say so on the list.
9. **Public repo:** never commit account details, keys, or sportsbook prices.
10. **Same-game picks are correlated.** Max 3 per game per list; read intervals by game, not by pick.
