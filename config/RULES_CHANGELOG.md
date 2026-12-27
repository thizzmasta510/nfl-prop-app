# Rules changelog

Every rule needs a line here: what it is, why, and what the test said. Rules freeze while a test period is running. Nothing changes the lists unless a line is added and `config/rules.json` `version` goes up.

| Date | Version | Rule | Evidence | Status |
|---|---|---|---|---|
| 2026-10 | app | Probable band 66-75c; model not 10+ pts below price | App rule. Backtest (16 days, 8,851 rungs): probable band hit about 72% vs 71% price, no edge | keep, label as "most likely", not "mispriced" |
| 2026-10 | app | EV list 30-65c, EV 3%+ after fee, model under 25 pts above price | App rule. Gap 15+ flagged group hit 40% vs 39% price | keep |
| 2026-11 | house | volume 30+, 6+ games, hit share 55%+ (share of logged games on this side: NBA up to 40, NFL this season; earlier notes wrongly called it "last-10"), model 55%+ | Judgment, never tested alone | keep until tested; log result here |
| 2026-12-13 | house | "Filtered": drop Overs under 45c and gap 25+ | Backtest: flagged group 40% vs 39% price, no support. Probable filter never binds; EV filter changed 2 of 16 days (1-1) | keep side by side, no claim |
| 2026-12 | house | Skip Unders when a 20+ min teammate is out (flag, listed after clean picks) | Backtest: teammates-out showed no edge (market prices it) | caution only |
| 2026-12-23 | 2026-12-23.1 | Max 3 picks per game per list | Same-game stacking (BKN, MIA) makes a 15-pick list far fewer independent bets | new, untested on results |
| 2026-12-23 | 2026-12-23.2 | Receiving yards get a hit share from the season log | Bug fix: the NFL board gives them no hit block, so every one was dropped as "under 6 games". Not backtested as a list | new |
| 2026-12-23 | 2026-12-23.2 | Each game logged once; automatic runs only log games within 9h of start | Process rule, no effect on which bets qualify | new |
| 2026-12-24 | 2026-12-24.1 | NFL role change: skip Unders when the 50/50 line is 2x+ the player's recent average, and Overs when it is half or less (last 4 games; last 2 for passing yards) | Replay of Nov 19 - Dec 21 snapshots. Probable picks it removes: 12-12 at 70.5c (model said 83%). Probable picks kept: 209-94, 69.0% at 71.2c. +EV picks it removes went 12-10 at 49.9c, so there is no support on that list; applied there because the model is pricing an old role. Ratio 2 was picked after looking at 1.5, 1.75 and 2, and the passing window was added for backup QBs, so expect less going forward. Some replay snapshots were taken after early games began | new |
| 2026-12-26 | 2026-12-26.1 | Hit chance and EV use the Kalshi mid moved 14% (NBA) or 0% (NFL) toward the model in log-odds; probable list ranked by it | Replay of 34 NBA and 16 NFL days: old probable list said 82%, hit 70.8% at 71.9c. Fitted weight NBA 0.14 (0.02 to 0.28), NFL -0.14 (-0.43 to 0.16). 0.14 only ties the price out of sample, so no edge is claimed. NFL +EV list is now empty by design | new |
| 2026-12-26 | 2026-12-26.1 | Unders with a 20+ minute teammate out are labelled on the probable list, no longer dropped | Dropping them had no support and made the Dec 23 list 15 of 15 Overs | new |
| 2026-12-26 | rejected | Weight that shrinks as the model-price gap grows | Tested: no better than one weight in either sport (walk-forward Brier NBA .19763 vs .19761, NFL .2111 vs .2103) | not adopted |
| 2026-12-26 | code only | The app's Boards use the same fixed weights as the lists (0.14 NBA, 0 NFL). The Model Report still fits a weight for information, but it no longer changes the Boards. Missing midpoints drop the pick; the list builder refuses to run without a weight | Second outside review. Same picks as before on the Dec 26 test snapshot; holdout inputs unchanged | new |
| 2026-12-26 | 2026-12-26.2 | Probable list renamed "Priced 66-75c" and its raw-model filters removed (55%+, not 10+ pts below price). It is a reference table: still graded, no longer in the running record | Replay: they do not change results. NBA lines they block hit 70.9% at 70.3c, lines that pass hit 69.9% at 70.6c; NFL blocked 74.5% at 70.7c, passed 69.0% at 70.6c. No ranking tested (corrected chance, small gap, hit share) beat the price | new |
| 2026-12-15 | holdout | EV 15%+ group, price 30-65c, gap under 25, share 55%+, model 55%+ | Pre-registered. Settles at 150 picks, success = 95% interval (clustered by game) for hit minus price above 0 | running, frozen |

## Mistakes found and fixed
- 2026-12-18: NBA list used a two-sided "within 10 pts of price" screen; the real rule only drops picks where the model is 10+ below. Fixed in `build_lists.mjs` by reading `maxBelowPrice` / `maxAbovePrice` separately.
- 2026-12-23: the board option `onePerPlayer:true` keeps only the highest-priced rung per player/stat/side. It hid most +EV rungs, and it ALSO shaped the probable list sent that day: Wembanyama O9.5 reb, Reaves O19.5 pts, Kessler O9.5 reb and D. Mitchell O3.5 ast qualified and were never seen (Schroder was dropped because his live price moved to 76c). Their slots went to Murphy, D. Jones Jr., Reid, Z. Williams and J. Jackson Jr. The sent list stays as the record.
- 2026-12-23: the first report computed the holdout from the blended EV, which almost never reaches 15%. It now copies results/NBA_HOLDOUT.md.
- Known, not changed: the holdout grader also uses `onePerPlayer:true`. It is pre-registered, so it stays, but it tests a narrower set of bets than the lists.
