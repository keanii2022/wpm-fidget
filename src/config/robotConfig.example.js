// Example shape for robotConfig.js (gitignored, not included in this repo).
// Copy this file to robotConfig.js and adjust values to taste.

export const SWEEP_TRIGGER_DELAY_MS = 500;
export const BELLY_FLASH_MS = 400;
export const SWEEP_RESET_DELAY_MS = 300;

const MAX_MERGE_STEPS = 2;

export function computeSteps({ pileLength, firstGrabDone, fullyStacked }) {
  const merges = pileLength > 0 ? pileLength - 1 : 0;
  return (firstGrabDone ? 1 : 0) + Math.min(merges, MAX_MERGE_STEPS) + (fullyStacked ? 1 : 0);
}
