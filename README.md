# wpm-fidget

[![tests](https://github.com/keanii2022/wpm-fidget/actions/workflows/tests.yml/badge.svg)](https://github.com/keanii2022/wpm-fidget/actions/workflows/tests.yml)

## What it does

A typing-practice widget that shows your live words-per-minute, and the
notes box's border pulses on every keystroke. Past 75 WPM the border
turns into a spinning rainbow. A small robot cup-stacking game sits
beside it as a fidget toy.

License: [All Rights Reserved](LICENSE). It's here for portfolio viewing only.

## How it works

I build it with Claude Code. It writes the code and runs the tests,
following the rules in `CLAUDE.md`. Those rules cover the color
convention, the keyboard-shortcut split between the two widgets, and
the test hooks to keep when restyling.

**Where a human approves:** the real target is a touchscreen connected
over HDMI. `CLAUDE.md` tells Claude to stop after a change and ask me
to check it on that screen, rather than trying to fake touch input
itself. Passing tests don't count as done until I've looked.

Under the hood: speed comes from a rolling buffer of recent keystrokes,
re-checked every 200 ms so it eases down when you stop. Each keystroke
fires a 160 ms pulse.

## How I know it works

Browser tests (Playwright) type into the real page and check what
happens. They run on every push (badge above). The tests control the
page's clock, so timing is exact and they don't flake. They passed
100 out of 100 times on repeat. Real output:

```
✓  typing updates the WPM count
✓  the border pulses on each keystroke, then settles
✓  the rainbow turns on at 75+ WPM and off below it
✓  the rainbow threshold is exactly 75: 74 is off, 75 is on
4 passed
```

I checked that they catch real breakage by breaking the code on purpose:
I removed the rainbow, stopped the pulse from resetting, froze the WPM,
and changed `75+` to `over 75`. Each change made a test fail.

## A bug I found, and what it changed

The rainbow border disappeared without anyone noticing. It was lost in
a restyle when the robot game was added, and nothing checked for it.
I brought it back and pulled the 75 WPM threshold into one shared place
(`src/rainbow.js`), so the widget and the tests can't disagree. Then I
added the tests above, so if it disappears again, the build goes red.

## How to run it

```bash
npm install
npm run test:e2e     # sets up the config files, then runs the tests above
npm run dev          # then open the printed local URL
```

Timing and speed-tier settings live in `src/config/*.js`, which isn't
tracked in git. On a fresh copy, `npm run test:e2e` creates them from
the `.example.js` versions, or you can copy them yourself.

| Keys | Widget | Action |
| --- | --- | --- |
| Alt+1–4 | WPM widget | Toggle checkpoint Step 1–4 during a run |
| Alt+7 / 8 / 9 | Robot game | Tap the orange / black / red cup |
| Alt+0 | Robot game | Sweep and reset |

## Status

Finished. This widget later grew into a separate private project. I
keep this one because the keystroke pulse started here. Saved runs live
in that browser only; export to CSV/JSON to move them. The tests cover
the WPM pulse and rainbow, not the robot game.
