name: Grade NBA candidates
# Each morning (after the stats job refreshes the box scores) this grades every candidate from the saved
# Kalshi snapshots against final results and updates a calibration table on the "snapshots" branch under results/.
# It stores only prices, model estimates and outcomes. It does not touch main, the Worker or any picks.
on:
  schedule:
    - cron: "40 14 * * *"
  workflow_dispatch: {}
permissions:
  contents: write
concurrency:
  group: snapshots-branch
  cancel-in-progress: false
jobs:
  grade:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/checkout@v4
        with:
          ref: snapshots
          path: _snap
          fetch-depth: 1
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - name: Grade
        run: |
          echo "grader code: $(git rev-parse --short HEAD)"
          node scripts/grade_nba.mjs --snap _snap/snapshots --out _snap/results
      - name: Save results to the snapshots branch
        run: |
          cd _snap
          git config user.name "nba-grader"
          git config user.email "nba-grader@users.noreply.github.com"
          git add results
          git diff --cached --stat
          git diff --cached --quiet && exit 0
          git commit -m "grade NBA $(date -u +%F)"
          git pull --rebase origin snapshots
          git push origin snapshots
