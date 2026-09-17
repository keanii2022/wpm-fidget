# wpm-fidget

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
saved runs track a running WPM average. Session length, checkpoint timing,
and speed-tier thresholds are pulled from a local config file (see below).

**Robot Cup Game** — stack three cups by clicking; a robot's face and mood
(droopy to gleeful, with tears or floating hearts) react to your progress.
Fully stacking all three triggers an auto-sweep and reset, with cosmetic hat
and leg variants that re-roll each time.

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

## Roadmap / known limitations

- The WPM tool doesn't persist anything — saved runs live only in React
  state, so a page refresh clears them. No export/download yet.
- Primarily built and tested for a touchscreen kiosk setup; mouse/trackpad
  use works but touch is the intended input.
- A few non-blocking `react-hooks/exhaustive-deps` lint warnings remain
  (intentional effect dependencies, not bugs).
