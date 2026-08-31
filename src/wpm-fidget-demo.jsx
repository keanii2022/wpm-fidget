import React, { useState, useRef, useEffect, useCallback } from "react";
import { Zap, Flame, Wind, Coffee, Play, Square, Save, RotateCcw, Check } from "lucide-react";

const TIERS = [
  { max: 20, label: "warming up", color: "#3FE8D0", icon: Coffee },
  { max: 45, label: "cruising", color: "#C4F42B", icon: Wind },
  { max: 75, label: "on fire", color: "#FFD23F", icon: Flame },
  { max: Infinity, label: "blazing", color: "#FF5D73", icon: Zap },
];

const TOTAL_RUNS = 30;
const RUN_SECONDS = 90; // fixed ceiling — never resets
const CHECKPOINT_SECONDS = 45; // watchdog — resets each time a checkbox is checked
const CHECK_LABELS = ["Step 1", "Step 2", "Step 3", "Step 4"]; // placeholder — swap for real task steps

function getTier(wpm) {
  return TIERS.find((t) => wpm <= t.max) || TIERS[TIERS.length - 1];
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// ---- Live pulse: just the "fidget" glow/speed feel while typing ----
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
    charTimes.current = charTimes.current.filter((t) => now - t <= 4000);

    const words = charTimes.current.length / 5;
    const currentWpm = Math.round(words / (4 / 60));
    setWpm(currentWpm);

    setPulse(true);
    setTimeout(() => setPulse(false), 120);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      charTimes.current = charTimes.current.filter((t) => now - t <= 4000);
      if (charTimes.current.length === 0) setWpm(0);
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

export default function WpmFidgetToy() {
  const { wpm, pulse, onNoteChange, reset: resetPulse } = useWpmPulse();

  const [runIndex, setRunIndex] = useState(1);
  const [runStarted, setRunStarted] = useState(false);
  const [savedRuns, setSavedRuns] = useState([]); // { runNumber, wpm, checksCompleted }
  const [checks, setChecks] = useState([false, false, false, false]);
  const [checkTimes, setCheckTimes] = useState([null, null, null, null]); // elapsed seconds when each was checked
  const [checkpointBonusUsed, setCheckpointBonusUsed] = useState([false, false, false, false]); // tracks whether this checkpoint already reset the watchdog
  const [fidgetOn, setFidgetOn] = useState(true); // visual flair toggle — data still captures either way
  const [note, setNote] = useState("");
  const [timeLeft, setTimeLeft] = useState(RUN_SECONDS);
  const [checkpointTimeLeft, setCheckpointTimeLeft] = useState(CHECKPOINT_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);
  const [toast, setToast] = useState("");
  const elapsedRef = useRef(0);
  const toastTimeout = useRef(null);

  const tier = getTier(wpm);
  const Icon = tier.icon;
  const rainbow = wpm >= 75;
  const timerCritical = timerRunning && timeLeft <= 10;
  const checkpointCritical = timerRunning && checkpointTimeLeft <= 10;

  // Ticks both timers every second while a run is active
  useEffect(() => {
    if (!timerRunning) return;
    const id = setTimeout(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
      setCheckpointTimeLeft((t) => Math.max(0, t - 1));
      elapsedRef.current += 1;
    }, 1000);
    return () => clearTimeout(id);
  }, [timerRunning, timeLeft, checkpointTimeLeft]);

  // Stops the run the moment either timer hits zero, with a reason
  useEffect(() => {
    if (!timerRunning) return;
    if (timeLeft <= 0) {
      setTimerRunning(false);
      showToast("Time's up — run stopped");
    } else if (checkpointTimeLeft <= 0) {
      setTimerRunning(false);
      showToast("Checkpoint timeout — run stopped");
    }
  }, [timeLeft, checkpointTimeLeft, timerRunning]);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimeout.current);
    toastTimeout.current = setTimeout(() => setToast(""), 2200);
  };

  const toggleCheck = (i) => {
    const newVal = !checks[i];
    setChecks((c) => c.map((v, idx) => (idx === i ? newVal : v)));
    if (newVal) {
      setCheckTimes((t) => t.map((v, idx) => (idx === i ? elapsedRef.current : v)));
      if (!checkpointBonusUsed[i] && timerRunning) {
        setCheckpointTimeLeft(CHECKPOINT_SECONDS);
        setCheckpointBonusUsed((b) => b.map((v, idx) => (idx === i ? true : v)));
      }
    } else {
      setCheckTimes((t) => t.map((v, idx) => (idx === i ? null : v)));
    }
  };

  // Alt+1..4 toggles the matching checkbox without leaving the keyboard
  useEffect(() => {
    const handler = (e) => {
      if (!e.altKey || !timerRunning) return;
      const idx = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(e.code);
      if (idx === -1) return;
      e.preventDefault();
      toggleCheck(idx);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [checks, timerRunning]);

  const computeRunWpm = () => {
    const elapsedSec = elapsedRef.current;
    if (elapsedSec <= 0) return 0;
    const words = note.trim().length / 5;
    return Math.round(words / (elapsedSec / 60));
  };

  const resetRunFields = () => {
    setChecks([false, false, false, false]);
    setCheckTimes([null, null, null, null]);
    setCheckpointBonusUsed([false, false, false, false]);
    setRunStarted(false);
    setNote("");
    setTimeLeft(RUN_SECONDS);
    setCheckpointTimeLeft(CHECKPOINT_SECONDS);
    setTimerRunning(false);
    elapsedRef.current = 0;
    resetPulse();
  };

  const handleSaveRun = () => {
    const runWpm = computeRunWpm();
    const checksCompleted = checks.filter(Boolean).length;
    setSavedRuns((prev) => [...prev, { runNumber: runIndex, wpm: runWpm, checksCompleted, checkTimestamps: [...checkTimes] }]);
    showToast(`Run ${runIndex} saved`);
    if (runIndex < TOTAL_RUNS) setRunIndex((i) => i + 1);
    resetRunFields();
  };

  const handleDiscardRun = () => {
    showToast(`Run ${runIndex} discarded`);
    resetRunFields();
  };

  const lastRun = savedRuns.length ? savedRuns[savedRuns.length - 1] : null;
  const avgWpm = savedRuns.length
    ? Math.round(savedRuns.reduce((a, r) => a + r.wpm, 0) / savedRuns.length)
    : null;
  const progressPct = Math.min(100, ((runIndex - 1) / TOTAL_RUNS) * 100);
  const timerPct = (timeLeft / RUN_SECONDS) * 100;

  return (
    <div
      className="w-full h-full min-h-[560px] flex flex-col items-center justify-center p-6 rounded-3xl"
      style={{ background: "#1A1025" }}
    >
      <style>{`
        @keyframes rainbowSpin { 0% { --hue: 0deg; } 100% { --hue: 360deg; } }
        @property --hue { syntax: '<angle>'; initial-value: 0deg; inherits: false; }
        .rainbow-border {
          animation: rainbowSpin 2.5s linear infinite;
          background: conic-gradient(from var(--hue), #FF5D73, #FFD23F, #C4F42B, #3FE8D0, #B084F5, #FF5D73);
        }
        @keyframes softGlow { 0% { opacity: 0.55; } 50% { opacity: 1; } 100% { opacity: 0.55; } }
        .glow-pulse { animation: softGlow 1.6s ease-in-out infinite; }
        @keyframes toastFade { 0% { opacity: 0; transform: translateY(4px); } 15% { opacity: 1; transform: translateY(0); } 85% { opacity: 1; } 100% { opacity: 0; } }
        .toast-fade { animation: toastFade 2.2s ease-in-out forwards; }
        .notes-area::placeholder { color: #E8DFFF55; }
        @media (prefers-reduced-motion: reduce) {
          .rainbow-border, .glow-pulse, .toast-fade { animation: none !important; }
        }
      `}</style>

      {/* Run progress */}
      <div className="w-full max-w-xl flex items-center justify-between mb-2">
        <span className="text-xs uppercase tracking-[0.25em] font-semibold" style={{ color: "#E8DFFF99", fontFamily: "system-ui" }}>
          run {runIndex} of {TOTAL_RUNS}
        </span>
        <div className="flex items-center gap-3">
          {fidgetOn && (
            <div className="flex items-center gap-2">
              <Icon size={14} color={tier.color} strokeWidth={2.5} />
              <span className="text-xs font-bold" style={{ color: tier.color, fontFamily: "system-ui" }}>
                {wpm} wpm · {tier.label}
              </span>
            </div>
          )}
          <button
            onClick={() => setFidgetOn((v) => !v)}
            className="flex items-center rounded-full transition-colors duration-150"
            style={{ width: 34, height: 18, background: fidgetOn ? "#3FE8D0" : "#241733", border: "1px solid #E8DFFF33", padding: 2 }}
            title={fidgetOn ? "Fidget effects on" : "Fidget effects off (analog)"}
          >
            <span
              className="rounded-full transition-transform duration-150"
              style={{ width: 12, height: 12, background: fidgetOn ? "#1A1025" : "#E8DFFF55", transform: fidgetOn ? "translateX(16px)" : "translateX(0px)" }}
            />
          </button>
        </div>
      </div>
      <div className="w-full max-w-xl h-1 rounded-full mb-4 overflow-hidden" style={{ background: "#241733" }}>
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${progressPct}%`, background: "#B084F5" }} />
      </div>

      {/* Timer */}
      <div className="w-full max-w-xl rounded-xl px-4 py-3 mb-3 flex items-center justify-between" style={{ background: "#241733" }}>
        <span
          className="text-2xl font-bold tabular-nums"
          style={{ color: timerCritical ? "#FF5D73" : "#E8DFFF", fontFamily: "system-ui" }}
        >
          {formatTime(timeLeft)}
        </span>
        <div className="flex gap-2">
          {!timerRunning && !runStarted ? (
            <button
              onClick={() => {
                setTimerRunning(true);
                setRunStarted(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold"
              style={{ background: "#3FE8D0", color: "#1A1025", fontFamily: "system-ui" }}
            >
              <Play size={13} strokeWidth={3} /> Start
            </button>
          ) : timerRunning ? (
            <button
              onClick={() => setTimerRunning(false)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold"
              style={{ background: "#E8DFFF", color: "#1A1025", fontFamily: "system-ui" }}
            >
              <Square size={13} strokeWidth={3} /> Stop
            </button>
          ) : null}
        </div>
      </div>
      <div className="w-full max-w-xl h-1 rounded-full mb-4 overflow-hidden" style={{ background: "#241733" }}>
        <div
          className="h-full rounded-full transition-all duration-1000 linear"
          style={{ width: `${timerPct}%`, background: timerCritical ? "#FF5D73" : "#3FE8D0" }}
        />
      </div>

      {/* Checkpoint watchdog */}
      <div className="w-full max-w-xl flex items-center justify-between mb-1.5">
        <span className="text-[11px]" style={{ color: "#E8DFFF77", fontFamily: "system-ui" }}>
          checkpoint window
        </span>
        <span
          className="text-xs font-bold tabular-nums"
          style={{ color: checkpointCritical ? "#FF5D73" : "#E8DFFF99", fontFamily: "system-ui" }}
        >
          {formatTime(checkpointTimeLeft)}
        </span>
      </div>
      <div className="w-full max-w-xl h-1 rounded-full mb-3 overflow-hidden" style={{ background: "#241733" }}>
        <div
          className="h-full rounded-full transition-all duration-1000 linear"
          style={{ width: `${(checkpointTimeLeft / CHECKPOINT_SECONDS) * 100}%`, background: checkpointCritical ? "#FF5D73" : "#B084F5" }}
        />
      </div>

      {/* Checklist */}
      <div className="w-full max-w-xl grid grid-cols-2 gap-2 mb-1.5">
        {CHECK_LABELS.map((label, i) => (
          <button
            key={label}
            onClick={() => toggleCheck(i)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-150"
            style={{
              background: checks[i] ? "#3FE8D033" : "#241733",
              color: checks[i] ? "#3FE8D0" : "#E8DFFF99",
              border: `1px solid ${checks[i] ? "#3FE8D0" : "#E8DFFF22"}`,
              fontFamily: "system-ui",
            }}
          >
            <span
              className="flex items-center justify-center rounded"
              style={{ width: 16, height: 16, background: checks[i] ? "#3FE8D0" : "transparent", border: checks[i] ? "none" : "1px solid #E8DFFF55" }}
            >
              {checks[i] && <Check size={12} color="#1A1025" strokeWidth={3} />}
            </span>
            {label}
            {checks[i] && checkTimes[i] !== null && (
              <span className="ml-auto text-[10px] tabular-nums" style={{ color: "#3FE8D0AA" }}>
                {formatTime(checkTimes[i])}
              </span>
            )}
          </button>
        ))}
      </div>
      <p className="w-full max-w-xl text-[10px] mb-3" style={{ color: "#E8DFFF44", fontFamily: "system-ui" }}>
        Alt+1–4 toggles checkpoints without leaving the keyboard
      </p>

      {/* Notes */}
      <div
        className={`w-full max-w-xl rounded-2xl p-[2.5px] transition-all duration-150 ${fidgetOn && rainbow ? "rainbow-border" : ""} ${fidgetOn && pulse ? "glow-pulse" : ""}`}
        style={
          fidgetOn
            ? rainbow
              ? { boxShadow: `0 0 24px #FF5D7355` }
              : { background: tier.color, boxShadow: pulse ? `0 0 20px ${tier.color}88` : `0 0 8px ${tier.color}33` }
            : { background: "#E8DFFF22" }
        }
      >
        <textarea
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            onNoteChange(e.target.value);
          }}
          placeholder="Add observations, flags, or annotations while collecting or evaluating..."
          className="notes-area w-full min-h-[140px] rounded-2xl p-4 text-sm outline-none resize-none block"
          style={{ background: "#241733", color: "#E8DFFF", fontFamily: "system-ui" }}
        />
      </div>

      {/* Save / Discard */}
      <div className="w-full max-w-xl flex gap-2 mt-3">
        <button
          onClick={handleDiscardRun}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold"
          style={{ background: "#241733", color: "#E8DFFF99", border: "1px solid #E8DFFF22", fontFamily: "system-ui" }}
        >
          <RotateCcw size={13} strokeWidth={2.5} /> Discard
        </button>
        <button
          onClick={handleSaveRun}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold"
          style={{ background: "#C4F42B", color: "#1A1025", fontFamily: "system-ui" }}
        >
          <Save size={13} strokeWidth={3} /> Save Run
        </button>
      </div>

      {/* Stats strip */}
      {fidgetOn && (
        <div className="w-full max-w-xl mt-3 rounded-xl px-4 py-3" style={{ background: "#241733" }}>
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: "#E8DFFF99", fontFamily: "system-ui" }}>last run wpm</span>
            <span className="text-sm font-bold" style={{ color: "#E8DFFF", fontFamily: "system-ui" }}>
              {lastRun ? lastRun.wpm : "—"}
            </span>
          </div>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-[11px]" style={{ color: "#E8DFFF55", fontFamily: "system-ui" }}>running average ({savedRuns.length} saved)</span>
            <span className="text-[11px] font-bold" style={{ color: "#E8DFFF77", fontFamily: "system-ui" }}>
              {avgWpm !== null ? avgWpm : "—"}
            </span>
          </div>
        </div>
      )}

      <div className="h-5 mt-2">
        {toast && (
          <p key={toast + Date.now()} className="toast-fade text-[11px] text-center" style={{ color: "#E8DFFF77", fontFamily: "system-ui" }}>
            {toast}
          </p>
        )}
      </div>
    </div>
  );
}