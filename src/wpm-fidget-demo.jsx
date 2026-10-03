import React, { useState, useRef, useEffect, useEffectEvent, useCallback } from "react";
import { Zap, Flame, Wind, Coffee, Play, Square, Save, RotateCcw, Check, Download, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import {
  TOTAL_RUNS,
  RUN_SECONDS,
  CHECKPOINT_SECONDS,
  getTierDef,
  computeLiveWpm,
  computeRunWpm,
  shouldRefreshCheckpointWindow,
} from "./config/wpmConfig";
import {
  END_REASON_LABELS,
  loadRuns,
  persistRuns,
  storageAvailable,
  runsToCsv,
  runsToJson,
  exportFilename,
  downloadText,
} from "./runLog";
import { isRainbow } from "./rainbow";

const TIER_ICONS = { warmup: Coffee, cruise: Wind, fire: Flame, blaze: Zap };
const CHECK_LABELS = ["Step 1", "Step 2", "Step 3", "Step 4"];
const CHECK_KEYS = ["Digit1", "Digit2", "Digit3", "Digit4"];

const BG = "#1A1A1A";
const PANEL = "#242424";
const TEXT = "#E5E5E5";
const LABEL = "#FF9F45";
const GREEN = "#39D98A";
const RED = "#FF5C5C";

function getTier(wpm) {
  const def = getTierDef(wpm);
  return { ...def, icon: TIER_ICONS[def.id] };
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function useWpmPulse() {
  const [wpm, setWpm] = useState(0);
  const [pulse, setPulse] = useState(false);
  const charTimes = useRef([]);
  const prevLength = useRef(0);

  const onNoteChange = useCallback((value) => {
    const now = Date.now();
    const grew = value.length > prevLength.current;
    prevLength.current = value.length;
    if (!grew) return;

    charTimes.current.push(now);
    const { wpm: currentWpm, recent } = computeLiveWpm(charTimes.current, now);
    charTimes.current = recent;
    setWpm(currentWpm);

    setPulse(true);
    setTimeout(() => setPulse(false), 160);
  }, []);

  // Keep the rolling window rolling between keystrokes so WPM eases down when typing stops
  useEffect(() => {
    const interval = setInterval(() => {
      const { wpm: currentWpm, recent } = computeLiveWpm(charTimes.current, Date.now());
      charTimes.current = recent;
      setWpm(currentWpm);
    }, 200);
    return () => clearInterval(interval);
  }, []);

  const reset = useCallback(() => {
    charTimes.current = [];
    prevLength.current = 0;
    setWpm(0);
  }, []);

  return { wpm, pulse, onNoteChange, reset };
}

const BTN_FX = "transition-all duration-150 hover:brightness-110 hover:-translate-y-0.5 active:scale-95 active:translate-y-0 disabled:opacity-40 disabled:pointer-events-none";

export default function WpmFidgetToy() {
  const { wpm, pulse, onNoteChange, reset: resetPulse } = useWpmPulse();

  const [savedRuns, setSavedRuns] = useState(loadRuns);
  const [checks, setChecks] = useState([false, false, false, false]);
  const [checkTimes, setCheckTimes] = useState([null, null, null, null]);
  const [checkpointBonusUsed, setCheckpointBonusUsed] = useState([false, false, false, false]);
  const [poofing, setPoofing] = useState([false, false, false, false]);
  const [runStarted, setRunStarted] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [endReason, setEndReason] = useState(null);
  const [fidgetOn, setFidgetOn] = useState(true);
  const [note, setNote] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [checkpointElapsed, setCheckpointElapsed] = useState(0);
  const [toast, setToast] = useState(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [storageOk] = useState(storageAvailable);
  // Timer is wall-clock based: timestamps of run start / checkpoint window start, sampled on each tick
  const runStartAt = useRef(0);
  const checkpointStartAt = useRef(0);
  const toastSeq = useRef(0);
  const toastTimeout = useRef(null);
  const confirmTimeout = useRef(null);
  const poofTimeouts = useRef([null, null, null, null]);

  const runIndex = savedRuns.length + 1;
  const sessionDone = savedRuns.length >= TOTAL_RUNS;
  const timeLeft = Math.max(0, RUN_SECONDS - elapsed);
  const checkpointTimeLeft = Math.max(0, CHECKPOINT_SECONDS - checkpointElapsed);

  const tier = getTier(wpm);
  const Icon = tier.icon;
  const rainbow = fidgetOn && isRainbow(wpm);
  const timerCritical = timerRunning && timeLeft <= 10;
  const checkpointCritical = timerRunning && checkpointTimeLeft <= 10;

  const showToast = (msg) => {
    toastSeq.current += 1;
    setToast({ id: toastSeq.current, msg });
    clearTimeout(toastTimeout.current);
    toastTimeout.current = setTimeout(() => setToast(null), 2200);
  };

  const secondsSince = (t) => Math.floor((performance.now() - t) / 1000);

  const startRun = () => {
    const now = performance.now();
    runStartAt.current = now;
    checkpointStartAt.current = now;
    setElapsed(0);
    setCheckpointElapsed(0);
    setEndReason(null);
    setRunStarted(true);
    setTimerRunning(true);
  };

  const endRun = (reason) => {
    setElapsed(Math.min(RUN_SECONDS, secondsSince(runStartAt.current)));
    setTimerRunning(false);
    setEndReason(reason);
    if (reason === "time") showToast("Time's up — run stopped");
    else if (reason === "checkpoint") showToast("Checkpoint timeout — run stopped");
  };

  const onTick = useEffectEvent(() => {
    const runSec = secondsSince(runStartAt.current);
    const checkpointSec = secondsSince(checkpointStartAt.current);
    setElapsed(Math.min(RUN_SECONDS, runSec));
    setCheckpointElapsed(Math.min(CHECKPOINT_SECONDS, checkpointSec));
    if (runSec >= RUN_SECONDS) endRun("time");
    else if (checkpointSec >= CHECKPOINT_SECONDS) endRun("checkpoint");
  });

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => onTick(), 200);
    return () => clearInterval(id);
  }, [timerRunning]);

  const toggleCheck = (i) => {
    if (!timerRunning) return;
    const newVal = !checks[i];
    setChecks((c) => c.map((v, idx) => (idx === i ? newVal : v)));
    if (newVal) {
      const stamp = secondsSince(runStartAt.current);
      setCheckTimes((t) => t.map((v, idx) => (idx === i ? stamp : v)));
      if (shouldRefreshCheckpointWindow(checkpointBonusUsed[i], timerRunning)) {
        checkpointStartAt.current = performance.now();
        setCheckpointElapsed(0);
        setCheckpointBonusUsed((b) => b.map((v, idx) => (idx === i ? true : v)));
      }
    } else {
      setCheckTimes((t) => t.map((v, idx) => (idx === i ? null : v)));
      setPoofing((p) => p.map((v, idx) => (idx === i ? true : v)));
      clearTimeout(poofTimeouts.current[i]);
      poofTimeouts.current[i] = setTimeout(() => {
        setPoofing((p) => p.map((v, idx) => (idx === i ? false : v)));
      }, 450);
    }
  };

  const onShortcut = useEffectEvent((e) => {
    if (!e.altKey || e.repeat || !timerRunning) return;
    const idx = CHECK_KEYS.indexOf(e.code);
    if (idx === -1) return;
    e.preventDefault();
    toggleCheck(idx);
  });

  useEffect(() => {
    const handler = (e) => onShortcut(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    persistRuns(savedRuns);
  }, [savedRuns]);

  // Saved runs survive a refresh, the run in progress doesn't — ask before throwing it away
  const hasUnsavedRun = runStarted || note.trim().length > 0;
  useEffect(() => {
    if (!hasUnsavedRun) return;
    const handler = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [hasUnsavedRun]);

  const resetRunFields = () => {
    setChecks([false, false, false, false]);
    setCheckTimes([null, null, null, null]);
    setCheckpointBonusUsed([false, false, false, false]);
    setPoofing([false, false, false, false]);
    setRunStarted(false);
    setTimerRunning(false);
    setEndReason(null);
    setNote("");
    setElapsed(0);
    setCheckpointElapsed(0);
    resetPulse();
  };

  const handleSaveRun = () => {
    if (!runStarted || sessionDone) return;
    const durationSec = timerRunning ? Math.min(RUN_SECONDS, secondsSince(runStartAt.current)) : elapsed;
    const run = {
      runNumber: runIndex,
      wpm: computeRunWpm(note.trim().length, durationSec),
      checksCompleted: checks.filter(Boolean).length,
      checkTimestamps: [...checkTimes],
      durationSec,
      endedBy: timerRunning ? "save" : endReason,
      notes: note.trim(),
      savedAt: new Date().toISOString(),
    };
    setSavedRuns((prev) => [...prev, run]);
    showToast(runIndex >= TOTAL_RUNS ? `Run ${runIndex} saved — session complete` : `Run ${runIndex} saved`);
    resetRunFields();
  };

  const handleDiscardRun = () => {
    showToast(`Run ${runIndex} discarded`);
    resetRunFields();
  };

  const exportRuns = (format) => {
    if (format === "csv") downloadText(exportFilename("csv"), "text/csv;charset=utf-8", runsToCsv(savedRuns));
    else downloadText(exportFilename("json"), "application/json", runsToJson(savedRuns, { totalRuns: TOTAL_RUNS, runSeconds: RUN_SECONDS, checkpointSeconds: CHECKPOINT_SECONDS }));
    showToast(`Exported ${savedRuns.length} run${savedRuns.length === 1 ? "" : "s"} as ${format.toUpperCase()}`);
  };

  const handleClearSession = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      clearTimeout(confirmTimeout.current);
      confirmTimeout.current = setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    clearTimeout(confirmTimeout.current);
    setConfirmClear(false);
    setSavedRuns([]);
    setHistoryOpen(false);
    resetRunFields();
    showToast("Session cleared — back to run 1");
  };

  const lastRun = savedRuns.length ? savedRuns[savedRuns.length - 1] : null;
  const avgWpm = savedRuns.length
    ? Math.round(savedRuns.reduce((a, r) => a + r.wpm, 0) / savedRuns.length)
    : null;
  const progressPct = Math.min(100, (savedRuns.length / TOTAL_RUNS) * 100);
  const timerPct = (timeLeft / RUN_SECONDS) * 100;
  const runEnded = runStarted && !timerRunning;

  return (
    <div className="w-full min-h-full flex flex-col items-center justify-center p-6 rounded-lg" style={{ background: BG }}>
      <style>{`
        .pulse-border { transition: box-shadow 140ms ease, padding 140ms ease; }
        .notes-area::placeholder { color: ${TEXT}55; }
        @keyframes toastFade { 0% { opacity: 0; } 15% { opacity: 1; } 85% { opacity: 1; } 100% { opacity: 0; } }
        .toast-fade { animation: toastFade 2.2s ease-in-out forwards; }
        @keyframes poofOut {
          0% { transform: translate(0,0) scale(1); opacity: 1; }
          100% { transform: translate(var(--tx), var(--ty)) scale(0); opacity: 0; }
        }
        .poof-dot { position: absolute; width: 6px; height: 6px; border-radius: 9999px; animation: poofOut 450ms ease-out forwards; }
        @property --hue { syntax: '<angle>'; initial-value: 0deg; inherits: false; }
        @keyframes rainbowSpin { 0% { --hue: 0deg; } 100% { --hue: 360deg; } }
        .rainbow-border {
          animation: rainbowSpin 2.5s linear infinite;
          background: conic-gradient(from var(--hue), #FF5D73, #FFD23F, #C4F42B, #3FE8D0, #B084F5, #FF5D73);
        }
        @media (prefers-reduced-motion: reduce) {
          .rainbow-border { animation: none !important; }
        }
      `}</style>

      <div className="w-full max-w-xl flex items-center justify-between mb-2">
        <span className="text-xs uppercase tracking-[0.2em] font-semibold" style={{ color: sessionDone ? GREEN : LABEL, fontFamily: "system-ui" }}>
          {sessionDone ? `session complete · ${savedRuns.length} runs` : `run ${runIndex} of ${TOTAL_RUNS}`}
        </span>
        <button
          onClick={() => setFidgetOn((v) => !v)}
          className={`flex items-center gap-2 -my-2 py-2 pl-3 ${BTN_FX}`}
          aria-pressed={fidgetOn}
          title={fidgetOn ? "Fidget effects on" : "Fidget effects off (analog)"}
        >
          <span className="text-[10px] uppercase tracking-[0.2em]" style={{ color: `${TEXT}55`, fontFamily: "system-ui" }}>effects</span>
          <span className="flex items-center rounded-full" style={{ width: 34, height: 18, background: fidgetOn ? GREEN : PANEL, border: "1px solid #FFFFFF22", padding: 2 }}>
            <span
              className="rounded-full transition-transform duration-150"
              style={{ width: 12, height: 12, background: fidgetOn ? "#141414" : "#FFFFFF55", transform: fidgetOn ? "translateX(16px)" : "translateX(0px)" }}
            />
          </span>
        </button>
      </div>
      <div className="w-full max-w-xl h-1 rounded-sm mb-4 overflow-hidden" style={{ background: PANEL }}>
        <div className="h-full rounded-sm transition-all duration-300" style={{ width: `${progressPct}%`, background: GREEN }} />
      </div>

      <div className="w-full max-w-xl rounded-md px-4 py-3 mb-3 flex items-center justify-between gap-3" style={{ background: PANEL }}>
        <span className="text-2xl font-bold tabular-nums" style={{ color: timerCritical ? RED : TEXT, fontFamily: "system-ui" }}>
          {formatTime(timeLeft)}
        </span>
        <div className="flex gap-2">
          {timerRunning ? (
            <button
              onClick={() => endRun("stop")}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-md text-xs font-bold ${BTN_FX}`}
              style={{ background: LABEL, color: "#141414", fontFamily: "system-ui" }}
            >
              <Square size={13} strokeWidth={3} /> Stop
            </button>
          ) : runEnded ? (
            <span className="text-[11px] text-right leading-tight" style={{ color: `${LABEL}CC`, fontFamily: "system-ui" }}>
              ended · {END_REASON_LABELS[endReason]}
              <br />
              <span style={{ color: `${TEXT}66` }}>save or discard below</span>
            </span>
          ) : sessionDone ? (
            <span className="text-[11px] font-bold" style={{ color: GREEN, fontFamily: "system-ui" }}>all runs saved</span>
          ) : (
            <button
              onClick={startRun}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-md text-xs font-bold ${BTN_FX}`}
              style={{ background: GREEN, color: "#141414", fontFamily: "system-ui" }}
            >
              <Play size={13} strokeWidth={3} /> Start
            </button>
          )}
        </div>
      </div>
      <div className="w-full max-w-xl h-1 rounded-sm mb-4 overflow-hidden" style={{ background: PANEL }}>
        <div className="h-full rounded-sm transition-all duration-1000 ease-linear" style={{ width: `${timerPct}%`, background: timerCritical ? RED : GREEN }} />
      </div>

      <div className="w-full max-w-xl flex items-center justify-between mb-1.5">
        <span className="text-[11px]" style={{ color: `${LABEL}AA`, fontFamily: "system-ui" }}>checkpoint window</span>
        <span className="text-xs font-bold tabular-nums" style={{ color: checkpointCritical ? RED : `${LABEL}CC`, fontFamily: "system-ui" }}>
          {formatTime(checkpointTimeLeft)}
        </span>
      </div>
      <div className="w-full max-w-xl h-1 rounded-sm mb-3 overflow-hidden" style={{ background: PANEL }}>
        <div className="h-full rounded-sm transition-all duration-1000 ease-linear" style={{ width: `${(checkpointTimeLeft / CHECKPOINT_SECONDS) * 100}%`, background: checkpointCritical ? RED : LABEL }} />
      </div>

      <div className="w-full max-w-xl grid grid-cols-2 gap-2 mb-1.5">
        {CHECK_LABELS.map((label, i) => (
          <div key={label} className="relative">
            <button
              onClick={() => toggleCheck(i)}
              disabled={!timerRunning}
              className={`w-full flex items-center gap-2 px-3 py-3 rounded-md text-xs font-semibold ${BTN_FX}`}
              style={{
                background: checks[i] ? `${GREEN}22` : PANEL,
                color: checks[i] ? GREEN : `${TEXT}99`,
                border: `1px solid ${checks[i] ? GREEN : "#FFFFFF1A"}`,
                fontFamily: "system-ui",
              }}
            >
              <span
                className="flex items-center justify-center rounded-sm"
                style={{ width: 16, height: 16, background: checks[i] ? GREEN : "transparent", border: checks[i] ? "none" : "1px solid #FFFFFF44" }}
              >
                {checks[i] && <Check size={12} color="#141414" strokeWidth={3} />}
              </span>
              {label}
              {checks[i] && checkTimes[i] !== null && (
                <span className="ml-auto text-[10px] tabular-nums" style={{ color: `${GREEN}AA` }}>
                  {formatTime(checkTimes[i])}
                </span>
              )}
            </button>
            {poofing[i] && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                {[[-14, -14], [14, -14], [-14, 14], [14, 14]].map(([tx, ty], d) => (
                  <span key={d} className="poof-dot" style={{ "--tx": `${tx}px`, "--ty": `${ty}px`, background: `${TEXT}AA` }} />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="w-full max-w-xl text-[10px] mb-3" style={{ color: `${TEXT}44`, fontFamily: "system-ui" }}>
        Checkpoints unlock while a run is live · Alt+1–4 toggles them without leaving the keyboard
      </p>

      {fidgetOn && (
        <div className="w-full max-w-xl flex items-center gap-2 mb-1.5">
          <Icon size={14} color={tier.color} strokeWidth={2.5} />
          <span data-testid="live-wpm" className="text-xs font-bold" style={{ color: tier.color, fontFamily: "system-ui" }}>
            {wpm} wpm · {tier.label}
          </span>
        </div>
      )}

      <div
        data-testid="notes-border"
        data-pulsing={fidgetOn && pulse}
        data-rainbow={rainbow}
        className={`pulse-border w-full max-w-xl rounded-md ${rainbow ? "rainbow-border" : ""}`}
        style={{
          padding: fidgetOn && pulse ? 4 : 2,
          background: rainbow ? undefined : fidgetOn ? tier.color : "#FFFFFF22",
          boxShadow: rainbow
            ? pulse ? "0 0 26px #FF5D73CC, 0 0 8px #FFD23F" : "0 0 24px #FF5D7355"
            : fidgetOn && pulse ? `0 0 26px ${tier.color}CC, 0 0 8px ${tier.color}` : fidgetOn ? `0 0 6px ${tier.color}44` : "none",
        }}
      >
        <textarea
          value={note}
          disabled={sessionDone}
          onChange={(e) => { setNote(e.target.value); onNoteChange(e.target.value); }}
          placeholder={sessionDone ? "Session complete — export your runs below, or clear to start over." : "Add observations, flags, or annotations while collecting or evaluating..."}
          className="notes-area w-full min-h-[140px] rounded-md p-4 text-sm outline-none resize-none block"
          style={{ background: PANEL, color: TEXT, fontFamily: "system-ui" }}
        />
      </div>

      <div className="w-full max-w-xl flex gap-2 mt-3">
        <button
          onClick={handleDiscardRun}
          disabled={!hasUnsavedRun}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-3 rounded-md text-xs font-bold ${BTN_FX}`}
          style={{ background: PANEL, color: `${TEXT}99`, border: "1px solid #FFFFFF1A", fontFamily: "system-ui" }}
        >
          <RotateCcw size={13} strokeWidth={2.5} /> Discard
        </button>
        <button
          onClick={handleSaveRun}
          disabled={!runStarted || sessionDone}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-3 rounded-md text-xs font-bold ${BTN_FX}`}
          style={{ background: GREEN, color: "#141414", fontFamily: "system-ui" }}
        >
          <Save size={13} strokeWidth={3} /> Save Run
        </button>
      </div>

      <div className="w-full max-w-xl mt-3 rounded-md px-4 py-3" style={{ background: PANEL, border: sessionDone ? `1px solid ${GREEN}66` : "1px solid transparent" }}>
        {fidgetOn && (
          <div className="mb-3">
            <div className="flex items-center justify-between">
              <span className="text-xs" style={{ color: `${LABEL}CC`, fontFamily: "system-ui" }}>last run wpm</span>
              <span className="text-sm font-bold" style={{ color: TEXT, fontFamily: "system-ui" }}>{lastRun ? lastRun.wpm : "—"}</span>
            </div>
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-[11px]" style={{ color: `${LABEL}99`, fontFamily: "system-ui" }}>running average</span>
              <span className="text-[11px] font-bold" style={{ color: `${TEXT}AA`, fontFamily: "system-ui" }}>{avgWpm !== null ? avgWpm : "—"}</span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            onClick={() => setHistoryOpen((v) => !v)}
            disabled={!savedRuns.length}
            className={`flex items-center gap-1 py-2 pr-2 text-[11px] font-semibold ${BTN_FX}`}
            style={{ color: `${TEXT}AA`, fontFamily: "system-ui" }}
          >
            {historyOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            {savedRuns.length} saved run{savedRuns.length === 1 ? "" : "s"}
          </button>
          <div className="ml-auto flex gap-1.5">
            {["csv", "json"].map((format) => (
              <button
                key={format}
                onClick={() => exportRuns(format)}
                disabled={!savedRuns.length}
                className={`flex items-center gap-1 px-3 py-2 rounded-md text-[11px] font-bold uppercase ${BTN_FX}`}
                style={sessionDone
                  ? { background: GREEN, color: "#141414", fontFamily: "system-ui" }
                  : { background: BG, color: `${TEXT}AA`, border: "1px solid #FFFFFF1A", fontFamily: "system-ui" }}
              >
                <Download size={12} strokeWidth={2.5} /> {format}
              </button>
            ))}
          </div>
        </div>

        {historyOpen && savedRuns.length > 0 && (
          <div className="mt-2">
            <div className="max-h-48 overflow-y-auto rounded-md" style={{ background: BG }}>
              {[...savedRuns].reverse().map((r) => (
                <div key={r.runNumber} className="flex items-baseline gap-3 px-3 py-2 text-[11px] tabular-nums" style={{ borderBottom: "1px solid #FFFFFF0D", color: `${TEXT}AA`, fontFamily: "system-ui" }}>
                  <span className="font-bold" style={{ color: LABEL }}>#{r.runNumber}</span>
                  {fidgetOn && <span style={{ color: TEXT }}>{r.wpm} wpm</span>}
                  <span>{r.checksCompleted}/4</span>
                  <span>{r.durationSec !== undefined ? formatTime(r.durationSec) : "—"}</span>
                  <span style={{ color: `${TEXT}66` }}>{END_REASON_LABELS[r.endedBy] ?? ""}</span>
                  <span className="flex-1 truncate text-right" style={{ color: `${TEXT}66` }} title={r.notes}>{r.notes}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {(historyOpen || sessionDone) && savedRuns.length > 0 && (
          <button
            onClick={handleClearSession}
            disabled={timerRunning}
            className={`mt-2 flex items-center gap-1.5 px-3 py-2 rounded-md text-[11px] font-bold ${BTN_FX}`}
            style={{ background: confirmClear ? `${RED}22` : "transparent", color: confirmClear ? RED : `${TEXT}66`, border: `1px solid ${confirmClear ? RED : "#FFFFFF1A"}`, fontFamily: "system-ui" }}
          >
            <Trash2 size={12} strokeWidth={2.5} />
            {confirmClear ? `Tap again to erase ${savedRuns.length} runs` : sessionDone ? "Start new session" : "Clear session"}
          </button>
        )}

        {!storageOk && (
          <p className="mt-2 text-[10px]" style={{ color: RED, fontFamily: "system-ui" }}>
            Browser storage unavailable — runs won't survive a refresh, export before closing.
          </p>
        )}
      </div>

      <div className="h-5 mt-2">
        {toast && (
          <p key={toast.id} className="toast-fade text-[11px] text-center" style={{ color: `${LABEL}AA`, fontFamily: "system-ui" }}>
            {toast.msg}
          </p>
        )}
      </div>
    </div>
  );
}
