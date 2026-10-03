# wpm-fidget

[![tests](https://github.com/keanii2022/wpm-fidget/actions/workflows/tests.yml/badge.svg)](https://github.com/keanii2022/wpm-fidget/actions/workflows/tests.yml)

Two small React fidget toys, side by side: a typing/focus practice widget that
tracks words-per-minute with live visual feedback, and a stacking mini-game
with a robot that reacts to how you're doing. Built as an exercise in
hand-rolled animation and state management — timers, keystroke buffers, and
particle effects, all without a UI library.

License: [All Rights Reserved](LICENSE) — portfolio/demo viewing only, see
license file for terms.

## What's here

**WPM Fidget Toy** — a series of timed writing sessions with four toggleable
checkpoints, a checkpoint watchdog timer, and a notes field whose border
glows and pulses based on your live typing speed. Save or discard each run;
each saved run keeps its notes, step timestamps, duration, and why it ended.
Saved runs persist in the browser across refreshes, show up in a run history
list, and export as CSV or JSON. The session wraps up after the configured
number of runs, with a two-tap "start new session" to clear. Session length,
checkpoint timing, and speed-tier thresholds are pulled from a local config
file (see below).

**Robot Cup Game** — stack three cups by clicking; a robot's face and mood
(droopy to gleeful, with tears or floating hearts) react to your progress.
Fully stacking all three triggers an auto-sweep and reset, with cosmetic hat
and leg variants that re-roll each time.

### Keyboard shortcuts

| Keys | Widget | Action |
| --- | --- | --- |
| Alt+1–4 | WPM Fidget Toy | Toggle checkpoint Step 1–4 (while a run is live) |
| Alt+7 / 8 / 9 | Robot Cup Game | Tap the orange / black / red cup |
| Alt+0 | Robot Cup Game | Sweep and reset |

## Tech stack

- React 19 + Vite
- Tailwind CSS 4 (layout/spacing only — all color is inline `style`)
- `lucide-react` for icons
- `oxlint` for linting
- No TypeScript, no test framework — plain `.jsx`, manually tested

## Running locally

```bash
cp src/config/wpmConfig.example.js src/config/wpmConfig.js
cp src/config/robotConfig.example.js src/config/robotConfig.js
npm install
npm run dev
```

Then open the printed local URL. `npm run build` produces a production
build; `npm run lint` runs oxlint. The two config files above aren't tracked
in git — copy the `.example.js` versions and tune the values as you like.

## Known limitations

- Saved runs persist in the browser's `localStorage`, so they're tied to that
  browser profile on that machine. Export CSV/JSON to move them anywhere
  else. A run that's still in progress isn't persisted; the page asks before
  you leave with one open.
- Primarily built and tested for a touchscreen kiosk setup; mouse/trackpad
  use works but touch is the intended input.
