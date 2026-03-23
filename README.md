# Fitts' Law Lab Simulator

A static browser-based simulator for the PSB SPS2516 Fitts' tapping task.

## What it includes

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

## Files

- `index.html` — complete simulator, with embedded CSS and JavaScript

## Deploy to GitHub Pages

1. Create a new GitHub repository.
2. Upload `index.html` to the repository root.
3. Commit the file.
4. In the repository, open **Settings** → **Pages**.
5. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
6. Choose the `main` branch and the `/root` folder.
7. Save.
8. GitHub will publish the page and provide a live URL.

## Suggested classroom notes

- Best on desktop/laptop with mouse.
- Works on phones/tablets too, with landscape mode recommended.
- This version preserves width-to-amplitude ratios rather than physical centimetre calibration.
- Movement time is calculated as trial duration divided by successful hits.

