// The WPM pulse: live words-per-minute, a border that pulses on each
// keystroke, and a rainbow border at 75+ WPM.
//
// The widget measures speed with Date.now() and runs its pulse and decay on
// setTimeout/setInterval. Playwright's fake clock controls all three, so
// time only moves when a test says so — no real waiting, no flaky timing.
import { test, expect } from "@playwright/test";
import { RAINBOW_WPM, isRainbow } from "../src/rainbow.js";

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T09:00:00") });
  await page.goto("/");
  await page.clock.pauseAt(new Date("2026-01-01T09:00:10"));
});

async function readWpm(page) {
  const text = await page.getByTestId("live-wpm").textContent();
  return Number.parseInt(text, 10);
}

test("typing updates the WPM count", async ({ page }) => {
  const notes = page.locator("textarea");
  const liveWpm = page.getByTestId("live-wpm");
  await expect(liveWpm).toHaveText(/^0 wpm/);

  await notes.pressSequentially("hello");
  await expect(notes).toHaveValue("hello");
  const afterFiveKeys = await readWpm(page);
  expect(afterFiveKeys).toBeGreaterThan(0);

  await notes.pressSequentially(" world");
  await expect(notes).toHaveValue("hello world");
  expect(await readWpm(page)).toBeGreaterThan(afterFiveKeys);

  await page.clock.runFor(5000);
  await expect(liveWpm).toHaveText(/^0 wpm/);
});

test("the border pulses on each keystroke, then settles", async ({ page }) => {
  const notes = page.locator("textarea");
  const border = page.getByTestId("notes-border");
  await expect(border).toHaveAttribute("data-pulsing", "false");

  await notes.press("a");
  await expect(border).toHaveAttribute("data-pulsing", "true");
  await expect(border).toHaveCSS("padding", "4px");

  await page.clock.runFor(100);
  await expect(border).toHaveAttribute("data-pulsing", "true");

  await page.clock.runFor(100);
  await expect(border).toHaveAttribute("data-pulsing", "false");
  await expect(border).toHaveCSS("padding", "2px");

  await notes.press("b");
  await expect(border).toHaveAttribute("data-pulsing", "true");
});

test("the rainbow turns on at 75+ WPM and off below it", async ({ page }) => {
  const notes = page.locator("textarea");
  const border = page.getByTestId("notes-border");
  const seen = { on: false, off: false };

  async function checkRainbowMatchesWpm() {
    const wpm = await readWpm(page);
    const shouldBeOn = wpm >= RAINBOW_WPM;
    await expect(border).toHaveAttribute("data-rainbow", String(shouldBeOn));
    seen[shouldBeOn ? "on" : "off"] = true;
    return wpm;
  }

  // Type steadily, 10 keys a second (120 WPM), until the speed passes 75.
  let typed = "";
  for (let key = 0; key < 60 && (await checkRainbowMatchesWpm()) < RAINBOW_WPM; key++) {
    typed += "a";
    await notes.press("a");
    await expect(notes).toHaveValue(typed);
    await page.clock.runFor(100);
  }
  await expect(border).toHaveClass(/rainbow-border/);

  // Stop typing. Speed eases back down as old keystrokes age out.
  for (let tick = 0; tick < 60 && (await checkRainbowMatchesWpm()) > 0; tick++) {
    await page.clock.runFor(200);
  }
  await expect(border).not.toHaveClass(/rainbow-border/);

  expect(seen).toEqual({ on: true, off: true });
});

test("the rainbow threshold is exactly 75: 74 is off, 75 is on", () => {
  expect(RAINBOW_WPM).toBe(75);
  expect(isRainbow(74)).toBe(false);
  expect(isRainbow(75)).toBe(true);
});
