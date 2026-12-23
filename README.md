# wpm-fidget

[![tests](https://github.com/keanii2022/wpm-fidget/actions/workflows/tests.yml/badge.svg)](https://github.com/keanii2022/wpm-fidget/actions/workflows/tests.yml)

A typing widget that shows live words per minute. The border pulses on each keystroke and turns rainbow at 75 WPM. Comes with a small robot cup-stacking game.

## Run it

```bash
npm install
npm run test:e2e     # creates the config files, then runs the tests
npm run dev
```

| Keys | Widget | Action |
| --- | --- | --- |
| Alt+1–4 | WPM widget | Toggle checkpoint Step 1–4 during a run |
| Alt+7 / 8 / 9 | Robot game | Tap the orange / black / red cup |
| Alt+0 | Robot game | Sweep and reset |

## Notes

- Saved runs stay in the browser. Export to CSV or JSON.
- Browser tests (Playwright) cover the typing widget, not the robot game.
- Built with Claude Code. Finished.

License: [All Rights Reserved](LICENSE). For portfolio viewing only.
