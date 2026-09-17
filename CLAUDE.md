# wpm-fidget

## Stack
- React 19 + Vite 8
- Tailwind CSS 4 via `@tailwindcss/vite` — used only for layout/spacing/typography utility classes, never for color
- `lucide-react` for icons
- `oxlint` for linting (`react/rules-of-hooks` enforced)
- No TypeScript, no test runner/framework — plain `.jsx`, manual testing only

Commands: `npm run dev` / `build` / `lint` / `preview`

## File structure
- `src/main.jsx` — entry point
- `src/App.jsx` — shell; renders both widgets side by side in a flex row on a dark page background
- `src/wpm-fidget-demo.jsx` — the WPM Fidget Toy widget
- `src/RobotCupGame.jsx` — the Robot Cup Game widget
- `src/App.css`, `src/index.css`, `src/assets/*` — boilerplate from the Vite template, largely unused
- `src/config/wpmConfig.js`, `src/config/robotConfig.js` — gitignored local calibration (run/checkpoint timing, WPM tier thresholds, step-scoring and sweep-timing constants); `.example.js` counterparts are tracked and show the shape with placeholder values

## Feature state

### WPM Fidget Toy (`wpm-fidget-demo.jsx`)
- Run counter (`TOTAL_RUNS`, from `wpmConfig.js`)
- Per-run timer (`RUN_SECONDS`) plus a checkpoint watchdog (`CHECKPOINT_SECONDS`) that resets once per checkpoint the first time it's checked; either timeout auto-stops the run with a toast — durations come from `wpmConfig.js`
- 4 checkpoints ("Step 1–4"), toggleable by click or Alt+1–4; checking one stamps an elapsed-time timestamp, unchecking triggers a "poof" particle animation
- Live WPM computed from a rolling keystroke buffer (`computeLiveWpm` in `wpmConfig.js`), mapped to 4 tiers (color + lucide icon: warming up → cruising → on fire → blazing; thresholds in `TIER_DEFS`)
- Notes textarea with a border glow that pulses on each keystroke, colored by current tier — can be switched off via the "fidget effects" toggle (`fidgetOn`) for an analog/no-effects mode
- Save Run / Discard Run buttons; Save pushes `{ runNumber, wpm, checksCompleted, checkTimestamps }` into a `savedRuns` array and advances the run counter; shows last-run WPM and a running average
- **No persistence** — `savedRuns` and all in-progress state live only in React state; a refresh loses everything, there's no export/download of collected data

### Robot Cup Game (`RobotCupGame.jsx`)
- 3 cups (orange/black/red): click to pick up, click again to release, click the top of the pile to stack; also drivable via Alt+1/2/3
- Robot's face mood is driven by a 0–4 step score (`computeSteps` in `robotConfig.js`: first grab + stack merges, capped, + fully-stacked bonus) — droopy/tearful at low steps, gleeful with floating hearts at high steps
- When the pile reaches all 3 cups and nothing is held, auto-sweeps after a short delay (`SWEEP_TRIGGER_DELAY_MS`): belly flashes green, cups fade out, then everything resets and the hat/legs re-randomize
- Manual reset via Alt+0 or clicking the robot's belly
- Cosmetic hat (`HATS`) and leg style (`LEG_STYLES`) cycle buttons, also independent of game state
- Purely a fidget/reward toy alongside the WPM tool — no scoring persisted beyond current session

## Conventions
- Color is always inline `style`, never Tailwind color classes. Each file defines its own small palette of hex constants near the top (`BG`, `PANEL`, `TEXT`, `GREEN`, and `LABEL` in the fidget toy) and uses alpha-suffixed hex strings for opacity (e.g. `` `${GREEN}AA` ``). Both widgets independently redefine nearly the same dark palette (`#1A1A1A` / `#242424` / `#E5E5E5` / `#39D98A`) — worth extracting to a shared module if a third widget shows up, but not done yet.
- Shared `BTN_FX` string per file for consistent hover/active button transitions.
- Everything is hand-rolled function components with local `useState`/`useRef` — no component library, no global store.
- Keyboard shortcuts follow an Alt+digit pattern, scoped per widget.

## Git commits
This repo's commit log is a build-in-progress story, not a conventional-commits log — read `git log --oneline` before writing a message to match the voice already there (e.g. "Auto-sweep completion/reset, bigger touch targets, hats and legs", "Lock checkpoint watchdog reset timer to first check, precent resuming a stopped run"). Keep writing commits that way: a short, plain-language summary of what was added/changed/fixed, in the same continuing-narrative tone, not a generic prefix like `feat:`/`fix:`.

## Testing
There's a touchscreen display connected over HDMI set up specifically to test this on real hardware — that's the actual target, not just a mouse in a browser. After a change, ask the user to verify on that screen rather than trying to simulate touch/click interaction yourself.
