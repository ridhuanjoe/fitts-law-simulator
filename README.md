# Motor Control Lab Simulators

Static browser-based simulators for the PSB SPS2516 lab activities.

## Included pages

- `index.html` — Fitts' Law reciprocal tapping simulator
- `anticipation.html` — Bassin-style anticipation timing simulator

## Fitts' Law simulator

- Exact 24-trial sequence from the lab manual
- 10-second official trials
- Built-in 10-second rest interval between trials
- Practice mode
- Hits, misses, and accuracy percentage
- Average movement time per trial
- Index of difficulty (ID) using `ID = log2(2A/W)`
- Mean movement time versus ID plot with line of best fit
- CSV export for detailed trial data and per-condition summary
- Responsive layout for desktop/laptop and phones/tablets

## Bassin anticipation timing simulator

- 2-second warning period
- Runway speeds of 5 mph and 15 mph
- Two practice trials per speed
- Official 48-trial protocol: 8 trials each of full vision, first segment covered, and last segment covered at 5 mph, then repeated at 15 mph
- Early / late / on-time feedback
- Signed error, absolute error, within-±100 ms count, CE, AE, and VE summaries
- CSV export for detailed trial data and condition summaries
- Keyboard and touch support

## Deploy to GitHub Pages

1. Create a new GitHub repository.
2. Upload **both** `index.html` and `anticipation.html` to the repository root.
3. Upload `README.md` too if you want the deployment instructions stored in the repo.
4. Commit the files.
5. In the repository, open **Settings** → **Pages**.
6. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
7. Choose the `main` branch and the `/ (root)` folder.
8. Save.
9. GitHub will publish the site and provide a live URL.

## Suggested classroom notes

### Fitts' Law
- Best on desktop/laptop with mouse.
- Works on phones/tablets too, with landscape mode recommended.
- This version preserves width-to-amplitude ratios rather than physical centimetre calibration.
- Movement time is calculated as trial duration divided by successful hits.

### Anticipation timing
- Best on desktop/laptop with keyboard.
- Touch response works, but device latency may vary more across phones/tablets.
- The simulator is designed for teaching and classroom comparison rather than millisecond-grade instrumentation.
- The full experiment can take a few minutes because it includes the complete 48-trial protocol.
