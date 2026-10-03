// Past this speed the notes border stops glowing in its tier colour and
// spins through a rainbow instead. Lives on its own (not in the gitignored
// wpmConfig.js) so the widget and the Playwright tests read the same number.
export const RAINBOW_WPM = 75;

export function isRainbow(wpm) {
  return wpm >= RAINBOW_WPM;
}
