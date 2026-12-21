### Workout Tracker — Baba & Mumma

A small PWA-style app for the family workout plan. Two users (Baba, Mumma), each with a 4-week full plan:

- **Week 1–4** plans from `public/data/userN/weeks/weekN.json` — strength on Sun/Tue/Thu, balance & stamina on Mon/Wed.
- The week pills at the top of the app switch between them (default: Week 1); the choice is remembered per user in browser localStorage.

**Friday and Saturday are rest days for both users** (empty day arrays in every plan file). The app shows a "Rest Day" screen for them.

### How tracking works

- Every exercise on every day has a **checkbox**; the bar under the day title tracks that day, and the bar under the week pills tracks the whole week (`x/y this week`).
- Each day ends with an **End of day** card: it counts what is left, and turns green when every exercise for that day is checked (the day tab gets a green dot too).
- Checks **persist for the whole week** per user. When every exercise of every day is checked, a celebration shows and the app **automatically moves to the next week** (Week 4 wraps around to Week 1) with a fresh checklist.
- "Reset week" clears the current week's checks.

Note: in the current data, week 4 is identical to week 1 (the cycle repeats) — edit `weeks/week4.json` if you want it to differ.

### Data layout

```text
public/
  data/
    users.json                 # [{ id, name }] — user1 = Baba, user2 = Mumma
    user1/weeks/week1..4.json  # Baba — full plan weeks
    user2/weeks/week1..4.json  # Mumma — full plan weeks
  gifs/                        # exercise demo GIFs, referenced by "gifFile"
```

Each day's value (lowercase weekday keys `sunday`..`saturday`) is an array of exercises: `id` (unique within the user's plan), `name`, `sets`, `reps`, `gifFile` (filename inside `public/gifs`), and `notes`. `"reps": 1` marks a **timed** exercise — the seconds are written in the notes; the UI shows "timed" instead of "1 reps". For one-side exercises, `reps` is the count per side. Notes start with a category word (`Warm-up.`, `Strength.`, `Balance.`, `Mobility.`, `Stamina.`, `Cool-down.`) which is shown as a colored badge.

To change the plan, edit the JSON files and refresh (data is fetched with a cache-busting query). For cached images, use a new filename and update its reference.

### Storage

Completion (per user, per week), selected user and selected week are saved in browser localStorage only — no database or API needed. Progress does not sync across devices and is lost when browser storage is cleared.

### Local setup

Install Node.js 22 LTS. If Corepack is available, `corepack enable` enables Yarn. Open a terminal in the `workout-tracker` folder:

```sh
yarn install
yarn dev
```

Open http://localhost:3000. Keep the terminal open; Ctrl+C stops the server. Internet access is required for dependency installation and font downloads during initial compilation/build.

### Static deployment (no server needed)

**GitHub Pages (this repo's automated route):** the repo contains the full source, and `.github/workflows/deploy.yml` builds and deploys it automatically on every push to `main`. The site is served at `https://<username>.github.io/<repo-name>/` — the workflow injects the matching base path automatically. Edit any plan JSON directly on github.com and it redeploys by itself.

**Manual static build:** build a fully static site into `out/`:

```sh
NEXT_OUTPUT_MODE=export yarn build
```

For hosting under a subdirectory (e.g. a GitHub Pages project site manually), add the base path: `NEXT_BASE_PATH=/repo-name NEXT_OUTPUT_MODE=export yarn build`. All URLs in the app are relative, so the build works at a domain root or any subdirectory.

The `out/` folder is a plain static site — drop it on any static host (Netlify, Vercel static, S3, nginx), or serve it locally with the `start-workout-tracker.bat` in the parent folder (opens http://127.0.0.1:4321). All data files and GIFs are copied into the output; everything runs in the browser, so no Node.js server is required at runtime.

Note: `yarn start` (production Node server) also works if you prefer serving it that way.
