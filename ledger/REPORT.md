# Results report

Rows: 36 (graded 30, pending 6).

## Running record (baseline + ledger rows after it)

Baseline through 2026-12-21 (rebuilt from chat history), plus ledger rows marked counted.

- NBA props since Oct 31: 143-92 (60.9%)
- NFL props since Week 5: 150-87 (63.3%)
- Combined: 293-179 (62.1%)

- NFL spreads/totals (separate): 18-11

## Edge by list (ledger rows with a price; includes pre-ledger research rows)

Edge = hit rate minus average buy price. Interval resamples whole games. Brier: lower is better; model vs price tells you if the model adds anything.

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| NBA probable | 10-5 | 66.7% | 72.0% | -5.3 | -26.3 to +16.6 | -9.3% | 0.259 | 0.225 |
| NBA +EV | 5-10 | 33.3% | 53.3% | -20.0 | -39.1 to +3.1 | -39.6% | 0.362 | 0.270 |
| NFL probable | 0 | - | - | - | - | - | - | - |
| NFL +EV | 0 | - | - | - | - | - | - | - |

### Side by side: +EV clean vs flagged (Under with a 20+ minute teammate out), and all vs filtered (no Overs under 45c)

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| +EV clean | 3-5 | 37.5% | 53.6% | -16.1 | -55.7 to +24.7 | -34.1% | 0.323 | 0.257 |
| +EV flagged | 2-5 | 28.6% | 53.0% | -24.4 | -53.7 to +13.8 | -45.9% | 0.407 | 0.286 |
| +EV all | 5-10 | 33.3% | 53.3% | -20.0 | -39.1 to +3.1 | -39.6% | 0.362 | 0.270 |
| +EV filtered | 5-10 | 33.3% | 53.3% | -20.0 | -39.1 to +3.1 | -39.6% | 0.362 | 0.270 |

### Picks marked "role changed" (still counted in the record)

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| Role changed | 0 | - | - | - | - | - | - | - |

## Holdout: EV 15%+ group (pre-registered)

Holdout days: 2026-12-15 onward. Screens: price 30-65c, model gap under 25 pts, last-10 hit share 55%+, model 55%+. Edge = hit rate minus buy price, interval clustered by game.

| Group | Picks | Hit | Price | Edge | 95% interval (pts) | ROI |
|---|---|---|---|---|---|---|
| EV 15%+ | 20 | 65.0% | 57.4% | +7.6 pts | -16.2 to 31.4 | 7.2% |
| EV 3-15% (comparison) | 53 | 58.5% | 59.7% | -1.2 pts | -12.2 to 9.7 | -5.8% |

**Not settled yet (20 of 150 picks).**

Before the holdout (training days, for reference): EV 15%+ edge was about +9 pts on roughly 70 picks (interval about +/-10), same sign in both halves.

## Spreads / totals (separate tracker)

| List | W-L |
|---|---|
| spread_probable | 0-0 |
| spread_tilt | 0-0 |
| total | 0-0 |

## Closing-line value

No later snapshot found for these picks yet.

## Calendar (daily record, props, counted rows only)

- 2026-12-23: 15-15
- 2026-12-24: 0-0 (6 pending/void)
