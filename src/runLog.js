// Saved-run persistence (localStorage) and export (CSV / JSON download) for the WPM Fidget Toy.
// Pure helpers apart from the storage/download calls, so the shapes are easy to reuse elsewhere.

const STORAGE_KEY = "wpm-fidget.savedRuns.v1";

export const END_REASON_LABELS = {
  stop: "stopped",
  time: "time's up",
  checkpoint: "checkpoint timeout",
  save: "saved mid-run",
};

function isRun(r) {
  return r && typeof r === "object" && Number.isFinite(r.runNumber) && Array.isArray(r.checkTimestamps);
}

export function loadRuns() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isRun) : [];
  } catch {
    return [];
  }
}

export function storageAvailable() {
  try {
    const probe = `${STORAGE_KEY}.probe`;
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function persistRuns(runs) {
  try {
    if (runs.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(runs));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage full or blocked — storageAvailable() already warned the operator at load
  }
}

const CSV_COLUMNS = [
  "run", "wpm", "steps_completed",
  "step1_sec", "step2_sec", "step3_sec", "step4_sec",
  "duration_sec", "ended_by", "saved_at", "notes",
];

function csvCell(value) {
  if (value === null || value === undefined) return "";
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function runsToCsv(runs) {
  const rows = runs.map((r) => [
    r.runNumber, r.wpm, r.checksCompleted,
    ...[0, 1, 2, 3].map((i) => r.checkTimestamps[i]),
    r.durationSec, END_REASON_LABELS[r.endedBy] ?? r.endedBy, r.savedAt, r.notes,
  ]);
  // BOM so Excel opens UTF-8 notes correctly
  return "﻿" + [CSV_COLUMNS, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function runsToJson(runs, config) {
  return JSON.stringify({ app: "wpm-fidget", version: 1, exportedAt: new Date().toISOString(), config, runs }, null, 2);
}

export function exportFilename(ext, date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
  return `wpm-fidget-runs-${stamp}.${ext}`;
}

export function downloadText(filename, mime, text) {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
