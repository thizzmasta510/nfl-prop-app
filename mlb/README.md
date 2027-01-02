# MLB model (research, not connected to the app)
Stage 1: pitcher strikeouts. Nothing here feeds the site, the lists or the record.
1. `parse_retrosheet.py` reads play-by-play from github.com/chadwickbureau/retrosheet (2022-2026).
2. `strikeout_features.py` builds what was known before each start. `strikeout_fit.py` trains on 2023-2025 and tests on 2026.
3. `kalshi_history.py` (GitHub job "MLB price history") saves past prices to the `mlb-data` branch.
4. `strikeout_vs_price.py` compares model and price. Its pass rules were written before the first run.

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".
