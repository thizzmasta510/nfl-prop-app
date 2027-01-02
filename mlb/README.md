# MLB model
Props: pitcher strikeouts, hits, total bases, home runs (home runs are kept in their own long-shot list). Reference only: nothing here is a pick or counts in the NFL/NBA record.

- `core.py` the model. One code path for past seasons (Retrosheet) and live games.
- `live.py` turns MLB's live data into the same records. Checked against Retrosheet by the "MLB live data check" job.
- `daily.py` board, lists, ledger rows, grading (job "MLB daily", March to October). Settings: `config/mlb.json`. Results: `ledger/MLB_REPORT.md` on the `snapshots` branch.
- `model.json` the fitted model (`daily.py train`). Refit each winter when Retrosheet adds the season.
- `kalshi_history.py`, `holdout_2026.py`, `strikeout_vs_price.py`, `batter_vs_price.py` the test against 2026 Kalshi prices. Rules are at the top of the two `_vs_price` files and were written before any result was seen.

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".
