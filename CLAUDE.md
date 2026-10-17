# wpm-fidget

## Plan
This repo is becoming a fidget playground. The build plan is in `PLAN.md`: one step per fresh chat, and only the step marked `current`. After each step, stop and ask the user to check it on the HDMI touchscreen (see Testing). A step isn't done, or committed, until they have.

## Stack
- React 19 + Vite 8
- Tailwind CSS 4 via `@tailwindcss/vite` — used only for layout/spacing/typography utility classes, never for color
- `lucide-react` for icons
- `oxlint` for linting (`react/rules-of-hooks` enforced)
- No TypeScript — plain `.jsx`
- Playwright for end-to-end tests of the WPM pulse (`e2e/`), with Playwright's fake clock so timing is deterministic

Commands: `npm run dev` / `build` / `lint` / `preview` / `test:e2e`

## File structure
- `src/main.jsx` — entry point
- `src/App.jsx` — shell; renders both widgets side by side in a flex row on a dark page background
- `src/wpm-fidget-demo.jsx` — the WPM Fidget Toy widget
- `src/rainbow.js` — `RAINBOW_WPM` (75) and `isRainbow`; shared by the widget and the e2e tests, deliberately not in the gitignored config
- `src/runLog.js` — saved-run persistence (`localStorage`) and CSV/JSON export helpers for the WPM widget; no React, so the shapes are portable
- `src/RobotCupGame.jsx` — the Robot Cup Game widget
- `src/index.css` — Tailwind import plus kiosk touch hardening (no double-tap zoom, no overscroll bounce, no text selection on buttons)
- `src/config/wpmConfig.js`, `src/config/robotConfig.js` — gitignored local calibration (run/checkpoint timing, WPM tier thresholds, step-scoring and sweep-timing constants); `.example.js` counterparts are tracked and show the shape with placeholder values

## Feature state

### WPM Fidget Toy (`wpm-fidget-demo.jsx`)
- Run counter (`TOTAL_RUNS`, from `wpmConfig.js`)
- Per-run timer (`RUN_SECONDS`) plus a checkpoint watchdog (`CHECKPOINT_SECONDS`) that resets once per checkpoint the first time it's checked; either timeout auto-stops the run with a toast and a persistent "ended · reason" label — durations come from `wpmConfig.js`. Timers are wall-clock based (`performance.now()` start stamps sampled by a 200ms tick), not a chain of 1s timeouts, so they don't drift
- Stop ends the run (no resume); after that the operator can still edit notes, then Save or Discard
- 4 checkpoints ("Step 1–4"), toggleable by click or Alt+1–4 **only while the run is live** (locked before Start and after the run ends, so timestamps are always real); checking one stamps an elapsed-time timestamp, unchecking triggers a "poof" particle animation
- Live WPM computed from a rolling keystroke buffer (`computeLiveWpm` in `wpmConfig.js`, re-sampled every 200ms so it eases down when typing stops), mapped to 4 tiers (color + lucide icon: warming up → cruising → on fire → blazing; thresholds in `TIER_DEFS`)
- Notes textarea with a border glow that pulses on each keystroke, colored by current tier — at `RAINBOW_WPM`+ (75) the border spins through a rainbow instead (`.rainbow-border`, a conic-gradient — the one colour that lives in CSS, since it animates; respects reduced motion). All of it can be switched off via the "fidget effects" toggle (`fidgetOn`) for an analog/no-effects mode
- Save Run (enabled once a run has started) / Discard Run buttons; Save pushes `{ runNumber, wpm, checksCompleted, checkTimestamps, durationSec, endedBy, notes, savedAt }` into `savedRuns`. The run counter is derived (`savedRuns.length + 1`), not separate state. `endedBy` is one of `stop | time | checkpoint | save` (labels in `END_REASON_LABELS`)
- Session panel: last-run WPM + running average (fidget mode only), collapsible run history, CSV/JSON export, two-tap Clear session
- Session complete once `TOTAL_RUNS` are saved: Start/notes lock, export buttons go green, "Start new session" clears
- **Persistence**: `savedRuns` is written to `localStorage` (`wpm-fidget.savedRuns.v1`) on every change and loaded on mount. The in-progress run is not persisted; a `beforeunload` prompt guards it. If storage is blocked, an inline warning says to export before closing

### Robot Cup Game (`RobotCupGame.jsx`)
- 3 cups (orange/black/red): click to pick up (the robot raises its right arm and holds the cup beside its head, so the face stays visible), click again to release, click the top of the pile to stack; also drivable via Alt+7/8/9 — deliberately not Alt+1–3, which the WPM widget owns
- Robot's face mood is driven by a 0–4 step score (`computeSteps` in `robotConfig.js`: first grab + stack merges, capped, + fully-stacked bonus) — droopy/tearful at low steps, gleeful with floating hearts at high steps
- When the pile reaches all 3 cups and nothing is held, auto-sweeps after a short delay (`SWEEP_TRIGGER_DELAY_MS`): belly flashes green, cups shrink into the belly, then everything resets and the hat/legs re-randomize
- Manual reset via Alt+0 or clicking the robot's belly
- Cosmetic hat (`HATS`) and leg style (`LEG_STYLES`) cycle buttons, also independent of game state
- Purely a fidget/reward toy alongside the WPM tool — no scoring persisted beyond current session

## Conventions
- Color is always inline `style`, never Tailwind color classes. Each file defines its own small palette of hex constants near the top (`BG`, `PANEL`, `TEXT`, `GREEN`, and `LABEL` in the fidget toy) and uses alpha-suffixed hex strings for opacity (e.g. `` `${GREEN}AA` ``). Both widgets independently redefine nearly the same dark palette (`#1A1A1A` / `#242424` / `#E5E5E5` / `#39D98A`) — worth extracting to a shared module if a third widget shows up, but not done yet.
- Shared `BTN_FX` string per file for consistent hover/active button transitions.
- Everything is hand-rolled function components with local `useState`/`useRef` — no component library, no global store.
- Keyboard shortcuts follow an Alt+digit pattern. Both widgets listen on `window`, so each widget owns a disjoint set of digits (WPM: 1–4, robot: 7/8/9/0) — keep it that way when adding shortcuts. Handlers ignore `e.repeat`.
- Effects that need the latest state without re-subscribing (window key listeners, timer ticks, the auto-sweep) call a `useEffectEvent` callback (React 19.2) instead of listing the handler in deps. Lint is currently at zero warnings — keep it there.

## Git commits
This repo's commit log is a build-in-progress story, not a conventional-commits log — read `git log --oneline` before writing a message to match the voice already there (e.g. "Auto-sweep completion/reset, bigger touch targets, hats and legs", "Lock checkpoint watchdog reset timer to first check, precent resuming a stopped run"). Keep writing commits that way: a short, plain-language summary of what was added/changed/fixed, in the same continuing-narrative tone, not a generic prefix like `feat:`/`fix:`.

## Testing
`npm run test:e2e` runs the Playwright suite (it copies the `.example.js` configs into place first if the local ones are missing). The border exposes `data-pulsing` / `data-rainbow` and the live readout has `data-testid="live-wpm"` for the tests — keep those when restyling.

There's a touchscreen display connected over HDMI set up specifically to test this on real hardware — that's the actual target, not just a mouse in a browser. After a change, ask the user to verify on that screen rather than trying to simulate touch/click interaction yourself.
