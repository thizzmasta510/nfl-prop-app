# Results report

Rows: 216 (graded 193, pending 18).

## Running record (baseline + ledger rows after it)

Baseline through 2026-12-21 (rebuilt from chat history), plus ledger rows marked counted.

- NBA props since Oct 31: 171-107 (61.5%)
- NFL props since Week 5: 163-108 (60.1%)
- Combined: 334-215 (60.8%)

- NFL spreads/totals (separate): 18-11

## Edge by list (ledger rows with a price; includes pre-ledger research rows)

The priced lists replaced the probable lists on 2026-12-26. They are graded here but are not picks, so they are not in the running record. Edge = hit rate minus average buy price. Interval resamples whole games. Brier: lower is better. The model column is the raw model.

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| NBA probable | 30-11 | 73.2% | 71.6% | +1.6 | -9.7 to +13.8 | 0.4% | 0.221 | 0.197 |
| NBA +EV | 13-19 (1v) | 40.6% | 51.9% | -11.2 | -25.6 to +3.3 | -20.4% | 0.338 | 0.275 |
| NFL probable | 9-9 | 50.0% | 72.2% | -22.2 | -38.7 to -0.4 | -33.2% | 0.377 | 0.293 |
| NFL +EV | 4-12 | 25.0% | 53.1% | -28.1 | -40.9 to -15.8 | -58.0% | 0.421 | 0.257 |
| NBA priced 60-75c (reference) | 40-14 (3v) | 74.1% | 73.7% | +0.4 | -12.6 to +11.3 | -1.3% | 0.202 | 0.192 |
| NBA priced 66-75c (reference) | 11-3 (1v) | 78.6% | 72.9% | +5.7 | -8.7 to +27.0 | 5.9% | 0.176 | 0.171 |
| NFL priced 60-75c (reference) | 1-2 | 33.3% | 74.3% | -41.0 | - | -57.4% | 0.406 | 0.386 |
| NFL priced 66-75c (reference) | 12-3 | 80.0% | 75.0% | +5.0 | -8.3 to +18.8 | 4.9% | 0.165 | 0.163 |

### Side by side: +EV clean vs flagged (Under with a 20+ minute teammate out), and all vs filtered (no Overs under 45c)

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| +EV clean | 11-22 | 33.3% | 54.3% | -21.0 | -33.6 to -7.1 | -42.1% | 0.375 | 0.266 |
| +EV flagged | 6-9 (1v) | 40.0% | 47.7% | -7.7 | -32.4 to +14.3 | -12.7% | 0.343 | 0.275 |
| +EV all | 17-31 (1v) | 35.4% | 52.3% | -16.9 | -28.1 to -5.3 | -32.9% | 0.365 | 0.269 |
| +EV filtered | 17-29 (1v) | 37.0% | 52.7% | -15.7 | -27.5 to -3.6 | -29.8% | 0.363 | 0.273 |

Corrected hit chance, NBA: Brier 0.192 against 0.191 for the price, on 69 picks.

Corrected hit chance, NFL: Brier 0.199 against 0.200 for the price, on 18 picks.

### Picks marked "role changed" (still counted in the record)

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| Role changed | 3-2 | 60.0% | 68.6% | -8.6 | - | -17.4% | 0.315 | 0.222 |

## Holdout: EV 15%+ group (pre-registered)

Holdout days: 2026-12-15 onward. Screens: price 30-65c, model gap under 25 pts, last-10 hit share 55%+, model 55%+. Edge = hit rate minus buy price, interval clustered by game.

| Group | Picks | Hit | Price | Edge | 95% interval (pts) | ROI |
|---|---|---|---|---|---|---|
| EV 15%+ | 48 | 58.3% | 56.7% | +1.6 pts | -12.3 to 15.5 | -1.8% |
| EV 3-15% (comparison) | 113 | 56.6% | 59.1% | -2.4 pts | -12.1 to 7.3 | -6.7% |

**Not settled yet (48 of 150 picks).**

Before the holdout (training days, for reference): EV 15%+ edge was about +9 pts on roughly 70 picks (interval about +/-10), same sign in both halves.

## Spreads / totals (separate tracker)

| List | W-L |
|---|---|
| spread_probable | 0-0 |
| spread_tilt | 0-0 |
| total | 0-0 |

## Closing-line value

138 picks with a later price: average ask moved +0.1 pts from list time to the last snapshot before tip. Positive = the market moved toward our side.

## Calendar (daily record, props, counted rows only)

- 2026-12-23: 15-15
- 2026-12-24: 3-3
- 2026-12-25: 15-20 (1 pending/void)
- 2026-12-26: 22-13
- 2026-12-27: 1-0
- 2027-01-01: 0-0 (1 pending/void)
