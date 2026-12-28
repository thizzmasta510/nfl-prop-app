# Results report

Rows: 150 (graded 93, pending 55).

## Running record (baseline + ledger rows after it)

Baseline through 2026-12-21 (rebuilt from chat history), plus ledger rows marked counted.

- NBA props since Oct 31: 171-107 (61.5%)
- NFL props since Week 5: 153-90 (63.0%)
- Combined: 324-197 (62.2%)

- NFL spreads/totals (separate): 18-11

## Edge by list (ledger rows with a price; includes pre-ledger research rows)

The priced lists replaced the probable lists on 2026-12-26. They are graded here but are not picks, so they are not in the running record. Edge = hit rate minus average buy price. Interval resamples whole games. Brier: lower is better. The model column is the raw model.

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| NBA probable | 30-11 | 73.2% | 71.6% | +1.6 | -9.7 to +13.8 | 0.4% | 0.221 | 0.197 |
| NBA +EV | 13-19 (1v) | 40.6% | 51.9% | -11.2 | -25.6 to +3.3 | -20.4% | 0.338 | 0.275 |
| NFL probable | 2-1 | 66.7% | 72.7% | -6.0 | - | -11.8% | 0.279 | 0.208 |
| NFL +EV | 1-2 | 33.3% | 56.3% | -23.0 | - | -51.8% | 0.375 | 0.225 |
| NBA priced 60-75c (reference) | 0 | - | - | - | - | - | - | - |
| NBA priced 66-75c (reference) | 11-3 (1v) | 78.6% | 72.9% | +5.7 | -8.7 to +27.0 | 5.9% | 0.176 | 0.171 |
| NFL priced 60-75c (reference) | 0 | - | - | - | - | - | - | - |
| NFL priced 66-75c (reference) | 0 | - | - | - | - | - | - | - |

### Side by side: +EV clean vs flagged (Under with a 20+ minute teammate out), and all vs filtered (no Overs under 45c)

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| +EV clean | 8-12 | 40.0% | 55.6% | -15.6 | -34.0 to +2.6 | -30.8% | 0.339 | 0.267 |
| +EV flagged | 6-9 (1v) | 40.0% | 47.7% | -7.7 | -32.4 to +14.3 | -12.7% | 0.343 | 0.275 |
| +EV all | 14-21 (1v) | 40.0% | 52.3% | -12.3 | -25.2 to +1.4 | -23.1% | 0.341 | 0.271 |
| +EV filtered | 14-20 (1v) | 41.2% | 52.5% | -11.3 | -24.4 to +2.5 | -20.7% | 0.339 | 0.273 |

Corrected hit chance, NBA: Brier 0.187 against 0.189 for the price, on 15 picks.

### Picks marked "role changed" (still counted in the record)

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| Role changed | 3-2 | 60.0% | 68.6% | -8.6 | - | -17.4% | 0.315 | 0.222 |

## Holdout: EV 15%+ group (pre-registered)

Holdout days: 2026-12-15 onward. Screens: price 30-65c, model gap under 25 pts, last-10 hit share 55%+, model 55%+. Edge = hit rate minus buy price, interval clustered by game.

| Group | Picks | Hit | Price | Edge | 95% interval (pts) | ROI |
|---|---|---|---|---|---|---|
| EV 15%+ | 39 | 64.1% | 56.3% | +7.8 pts | -7.6 to 23.2 | 8.0% |
| EV 3-15% (comparison) | 85 | 55.3% | 59.1% | -3.8 pts | -13.3 to 5.7 | -9.5% |

**Not settled yet (39 of 150 picks).**

Before the holdout (training days, for reference): EV 15%+ edge was about +9 pts on roughly 70 picks (interval about +/-10), same sign in both halves.

## Spreads / totals (separate tracker)

| List | W-L |
|---|---|
| spread_probable | 0-0 |
| spread_tilt | 0-0 |
| total | 0-0 |

## Closing-line value

93 picks with a later price: average ask moved -0.0 pts from list time to the last snapshot before tip. Positive = the market moved toward our side.

## Calendar (daily record, props, counted rows only)

- 2026-12-23: 15-15
- 2026-12-24: 3-3
- 2026-12-25: 10-9 (17 pending/void)
- 2026-12-26: 17-6 (12 pending/void)
- 2026-12-27: 1-0
