// Example shape for wpmConfig.js (gitignored, not included in this repo).
// Copy this file to wpmConfig.js and adjust values to taste.

export const TOTAL_RUNS = 10;
export const RUN_SECONDS = 60;
export const CHECKPOINT_SECONDS = 30;

const WPM_WINDOW_MS = 3000;

export const TIER_DEFS = [
  { id: "warmup", max: 20, label: "warming up", color: "#4ADE80" },
  { id: "cruise", max: 40, label: "cruising", color: "#39D98A" },
  { id: "fire", max: 60, label: "on fire", color: "#FF9F45" },
  { id: "blaze", max: Infinity, label: "blazing", color: "#FF5C5C" },
];

export function getTierDef(wpm) {
  return TIER_DEFS.find((t) => wpm <= t.max) || TIER_DEFS[TIER_DEFS.length - 1];
}

export function computeLiveWpm(charTimes, now) {
  const recent = charTimes.filter((t) => now - t <= WPM_WINDOW_MS);
  const words = recent.length / 5;
  const wpm = Math.round(words / (WPM_WINDOW_MS / 60000));
  return { wpm, recent };
}

export function computeRunWpm(noteLength, elapsedSec) {
  if (elapsedSec <= 0) return 0;
  const words = noteLength / 5;
  return Math.round(words / (elapsedSec / 60));
}

export function shouldRefreshCheckpointWindow(bonusAlreadyUsed, timerRunning) {
  return timerRunning && !bonusAlreadyUsed;
}
