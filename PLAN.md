# Fidget playground: build plan

This repo is becoming a fidget playground: one place to build small UI fidgets, each with its own logic and its own test, plus a home page that lists them and opens one. The pulsing text box and its 75+ WPM rainbow are the heart of it.

Read `CLAUDE.md` before starting any step. Each step runs in its own fresh chat. Do only the step marked `current`. When the code is finished, stop and ask the user to check it on the HDMI touchscreen. A step isn't done, and isn't committed, until they've looked and said OK. Then mark it `done` and mark the next one `current`.

Every step also needs `npm run test:e2e` passing, `npm run lint` at zero warnings, and `npm run build` working, before the screen check.

## Decisions (2026-10-03)

- **Run counter, checkpoints, session log and CSV/JSON export:** removed (step 3). They're operator tools, not fidgets, and theo-station has already rebuilt the timer, watchdog, checkpoints and run saving. The git tag `wpm-widget-final` keeps the full old widget one click away on GitHub.
- **Robot cup game:** kept, as the second fidget (step 5).
- **Repo rename:** yes, on GitHub, as the last step (step 6). The local folder keeps its name, because Claude's memory for this project and theo-station's docs point at `~/Projects/wpm-fidget`.
- **Each fidget:** its own folder, its own settings (saved in git), its own test, one line in the list, and its own address (like `/#/pulse-box`). Only the open fidget is on the page, so only its keyboard keys listen.
- **Colors:** one shared palette file. The existing rule stays: color is always inline `style`, never Tailwind color classes.

## Where we're headed

```
src/
  App.jsx               home page: lists the fidgets, opens one
  theme/colors.js       the shared dark palette
  fidgets/
    index.js            the list: one line per fidget
    pulse-box/
      PulseBox.jsx      the text box, pulse and rainbow
      usePulse.js       the logic: typing speed + pulse timing
      settings.js       speed window, tiers, the 75 cutoff
      pulse-box.spec.js its test
    robot-cups/
      RobotCupGame.jsx
      settings.js
      robot-cups.spec.js
```

---

### 1. Pulse box into its own fidget (no visible change)
- **Status:** current
- **Scope:**
  - New folder `src/fidgets/pulse-box/`:
    - `usePulse.js`: the `useWpmPulse` hook from `src/wpm-fidget-demo.jsx`, moved as-is (rolling keystroke buffer, 200 ms re-sample, 160 ms pulse, reset).
    - `PulseBox.jsx`: the live WPM readout, the pulsing border, the notes textarea, and the pulse and rainbow CSS (`.pulse-border`, `.rainbow-border`, `@property --hue`, the reduced-motion rule).
  - The box owns its typing-speed logic. The WPM widget passes in the note text, the effects switch, the locked state and the placeholder, and can reset the speed on Save/Discard.
  - `src/wpm-fidget-demo.jsx` renders `<PulseBox>` in the same spot. Everything else in the widget stays as it is.
  - Keep the test hooks exactly: `data-testid="notes-border"`, `data-pulsing`, `data-rainbow`, `data-testid="live-wpm"`, the `rainbow-border` class, and the 4px / 2px padding.
  - The speed math still comes from `src/config/wpmConfig.js`, and the 75 cutoff from `src/rainbow.js`. Both stay where they are for this step.
  - Update `CLAUDE.md`: file structure and feature state.
- **Dependencies:** none
- **Out of scope:** `e2e/wpm-pulse.spec.js` (don't edit it at all; it must pass as it is), colors, settings files, the home page, the run tools, the robot game.
- **Done when:** the 4 Playwright tests pass with the test file untouched.
- **Check on the screen:** type in the notes box. It pulses on every key, the color climbs through the tiers, the rainbow comes on at 75+, and the speed eases back when you stop. The effects switch turns all of it off. Save and Discard still clear the box. Nothing should look or feel different.

### 2. One shared palette, and the pulse's settings saved in git
- **Status:** not-started
- **Scope:**
  - `src/theme/colors.js`: the shared palette (`BG`, `PANEL`, `TEXT`, `GREEN`, `LABEL`, `RED`, the page background `#120A1C`, and the repeated `#141414`). The WPM widget, the pulse box, the robot game and `App.jsx` import from it instead of defining their own. Same hex values, so nothing changes on screen. Colors that belong to one fidget (the cup colors, the rainbow gradient in CSS) stay with that fidget.
  - `src/fidgets/pulse-box/settings.js`, saved in git: the speed window, the tiers (cutoffs, labels, colors), `getTierDef` and `computeLiveWpm`, moved out of the gitignored `wpmConfig.js`. Use the values from the user's local `wpmConfig.js`, which they tuned on the HDMI screen (4-second window, tier cutoffs 20 / 45 / 75), not the example's. Tier colors can point at the palette where they match.
  - Remove those from `wpmConfig.js` and `wpmConfig.example.js`. Both keep only the run settings until step 3.
  - Update `CLAUDE.md`: the palette is shared now, and the pulse settings are no longer in the config.
- **Dependencies:** 1
- **Out of scope:** changing any color or number, `src/rainbow.js` (it moves in step 4), the test file, the run tools, the home page.
- **Done when:** the 4 tests pass. GitHub now runs them with the tuned numbers too, so the screen and the tests finally match.
- **Check on the screen:** both widgets look the same as before, and the pulse feels the same.

### 3. Remove the run tools
- **Status:** not-started
- **Before starting:** if the HDMI screen's browser has saved runs you want to keep, export them as CSV or JSON first. The export buttons go away in this step.
- **Scope:**
  - First, tag the current commit `wpm-widget-final` and push the tag, so the full old widget stays on GitHub.
  - Remove the run counter, the run timer and checkpoint watchdog, the 4 checkpoints and Alt+1–4, Save/Discard, the session panel and history, CSV/JSON export, the session-complete state, saved-run storage, and the leave-page warning.
  - Delete `src/runLog.js`, `src/config/wpmConfig.js`, `src/config/wpmConfig.example.js` and the `wpmConfig` line in `.gitignore`. Stop `scripts/ensure-local-config.js` copying it.
  - What's left of the WPM widget becomes the pulse box page: the effects switch, the live readout and the pulsing box. Add a small Clear button that empties the box and resets the speed, in place of Save/Discard. Change the placeholder so it doesn't mention runs or evaluations.
  - Delete `src/wpm-fidget-demo.jsx`. `App.jsx` shows the pulse box page next to the robot game. The home page is still the side-by-side page, so the test still finds the box at `/`.
  - `README.md`: drop the Alt+1–4 row and the mentions of runs and export. `CLAUDE.md`: remove the run tools from the feature state, and note that Alt+1–4 are free.
- **Dependencies:** 2
- **Out of scope:** the home page, the robot game, theo-station (its docs point at the old file; the tag covers that), and any saved runs left in the browser (harmless, leave them).
- **Done when:** the 4 tests pass, with the test file still untouched.
- **Check on the screen:** the pulse box stands on its own with its effects switch and Clear button. The pulse and rainbow feel the same. The robot game still works beside it. The `wpm-widget-final` tag shows up on GitHub.

### 4. Home page that lists the fidgets
- **Status:** not-started
- **Scope:**
  - `src/fidgets/index.js`: the list of fidgets, one entry each (id, name, one-line description, component). It starts with the pulse box and the robot cups. The robot entry points at `src/RobotCupGame.jsx` where it is now, until step 5.
  - `App.jsx` becomes the shell. The home page shows one big tile per fidget, sized for a finger. Tapping a tile opens that fidget at its own address (`/#/pulse-box`, `/#/robot-cups`). A back control returns home, and an unknown address goes home. Use the address hash; no router library.
  - Move the pulse test to `src/fidgets/pulse-box/pulse-box.spec.js` and point it at `/#/pulse-box`. Move `src/rainbow.js` into that folder too (into `settings.js` or next to it). The 4 checks stay the same; only the address and file paths change. Point `playwright.config.js` at the new test locations and delete the empty `e2e/` folder. GitHub runs the tests the same way.
  - Add a short home-page test: every fidget in the list has a tile, tapping a tile opens it, and back returns home.
  - `CLAUDE.md`: update the file structure and testing notes, and add a short "How to add a fidget" checklist: its own folder, settings and test; one line in the list; keys that only listen while it's open; colors from the shared palette.
- **Dependencies:** 3
- **Out of scope:** moving or testing the robot game (step 5), and restyling the fidgets themselves.
- **Done when:** the 4 pulse tests and the home-page test pass.
- **Check on the screen:** the tiles are easy to hit with a finger. Each one opens its fidget, and back works. Going straight to `/#/pulse-box` opens the box. The pulse and rainbow feel unchanged.

### 5. Robot cups into its own fidget, with its first test
- **Status:** not-started
- **Scope:**
  - Move `src/RobotCupGame.jsx` into `src/fidgets/robot-cups/`. Its rules (step scoring, sweep timings) move out of the gitignored `robotConfig.js` into a `settings.js` saved in git. Use the user's local tuned values (700 / 500 / 420 ms), not the example's.
  - With nothing left in `src/config/`, delete that folder, `scripts/ensure-local-config.js`, the `pretest:e2e` script in `package.json`, and the config lines in `.gitignore`.
  - `src/fidgets/robot-cups/robot-cups.spec.js`, opening `/#/robot-cups`: tap a cup to pick it up and tap again to put it down; stack all three and the robot sweeps and resets; Alt+7/8/9 and Alt+0 work. Use Playwright's fake clock for the sweep timing, like the pulse test does.
  - Update the list entry, `CLAUDE.md` and `README.md` (the tests now cover the robot too).
- **Dependencies:** 4
- **Out of scope:** changing how the robot looks or plays, or its keys.
- **Done when:** all tests pass.
- **Check on the screen:** the robot plays exactly as before by touch: pick up, hold beside the head, stack, sweep, and cycle the hats and legs.

### 6. New name and README
- **Status:** not-started
- **Scope:**
  - Pick the new name with the user (suggestion: `fidget-playground`).
  - Rename the repo on GitHub. Confirm with the user right before doing it. GitHub redirects the old link.
  - Update the `name` in `package.json`, the page title in `index.html`, the badge links in `README.md`, and this checkout's git remote address.
  - Rewrite `README.md` for the playground: what it is, the list of fidgets, how to add one, and how the tests work. Keep the pulse story ("A bug I found"); it's the portfolio piece.
  - Offer to update the link in the user's `keanii2022` profile README. It's a separate repo, so ask first.
- **Dependencies:** 5
- **Out of scope:** renaming the local folder, and theo-station's references to this repo.
- **Done when:** the new GitHub link works, the old link redirects, and the tests pass on GitHub under the new badge.
- **Check on the screen:** the browser tab shows the new name, and everything else is unchanged.

---

After step 6, each new fidget gets its own step here, written before it's built.
