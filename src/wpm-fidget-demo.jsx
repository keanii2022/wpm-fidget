import React, { useState, useRef, useEffect, useCallback } from "react";
import { Zap, Flame, Wind, Coffee, Play, Square, Save, RotateCcw, Check } from "lucide-react";

const TIERS = [
  { max: 20, label: "warming up", color: "#4ADE80", icon: Coffee },
  { max: 45, label: "cruising", color: "#39D98A", icon: Wind },
  { max: 75, label: "on fire", color: "#FF9F45", icon: Flame },
  { max: Infinity, label: "blazing", color: "#FF5C5C", icon: Zap },
];

const TOTAL_RUNS = 30;
const RUN_SECONDS = 90;
const CHECKPOINT_SECONDS = 45;
const CHECK_LABELS = ["Step 1", "Step 2", "Step 3", "Step 4"];

const BG = "#1A1A1A";
const PANEL = "#242424";
const TEXT = "#E5E5E5";
const LABEL = "#FF9F45";
const GREEN = "#39D98A";

function getTier(wpm) {
  return TIERS.find((t) => wpm <= t.max) || TIERS[TIERS.length - 1];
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
    charTimes.current = charTimes.current.filter((t) => now - t <= 4000);

    const words = charTimes.current.length / 5;
    const currentWpm = Math.round(words / (4 / 60));
    setWpm(currentWpm);

    setPulse(true);
    setTimeout(() => setPulse(false), 160);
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

const BTN_FX = "transition-all duration-150 hover:brightness-110 hover:-translate-y-0.5 active:scale-95 active:translate-y-0";

export default function WpmFidgetToy() {
  const { wpm, pulse, onNoteChange, reset: resetPulse } = useWpmPulse();

  const [runIndex, setRunIndex] = useState(1);
  const [savedRuns, setSavedRuns] = useState([]);
  const [checks, setChecks] = useState([false, false, false, false]);
  const [checkTimes, setCheckTimes] = useState([null, null, null, null]);
  const [checkpointBonusUsed, setCheckpointBonusUsed] = useState([false, false, false, false]);
  const [poofing, setPoofing] = useState([false, false, false, false]);
  const [runStarted, setRunStarted] = useState(false);
  const [fidgetOn, setFidgetOn] = useState(true);
  const [note, setNote] = useState("");
  const [timeLeft, setTimeLeft] = useState(RUN_SECONDS);
  const [checkpointTimeLeft, setCheckpointTimeLeft] = useState(CHECKPOINT_SECONDS);
  const [timerRunning, setTimerRunning] = useState(false);
  const [toast, setToast] = useState("");
  const elapsedRef = useRef(0);
  const toastTimeout = useRef(null);
  const poofTimeouts = useRef([null, null, null, null]);

  const tier = getTier(wpm);
  const Icon = tier.icon;
  const timerCritical = timerRunning && timeLeft <= 10;
  const checkpointCritical = timerRunning && checkpointTimeLeft <= 10;

  useEffect(() => {
    if (!timerRunning) return;
    const id = setTimeout(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
      setCheckpointTimeLeft((t) => Math.max(0, t - 1));
      elapsedRef.current += 1;
    }, 1000);
    return () => clearTimeout(id);
  }, [timerRunning, timeLeft, checkpointTimeLeft]);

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
      setPoofing((p) => p.map((v, idx) => (idx === i ? true : v)));
      clearTimeout(poofTimeouts.current[i]);
      poofTimeouts.current[i] = setTimeout(() => {
        setPoofing((p) => p.map((v, idx) => (idx === i ? false : v)));
      }, 450);
    }
  };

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
    setPoofing([false, false, false, false]);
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
    <div className="w-full h-full min-h-[560px] flex flex-col items-center justify-center p-6 rounded-lg" style={{ background: BG }}>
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
      `}</style>

      <div className="w-full max-w-xl flex items-center justify-between mb-2">
        <span className="text-xs uppercase tracking-[0.2em] font-semibold" style={{ color: LABEL, fontFamily: "system-ui" }}>
          run {runIndex} of {TOTAL_RUNS}
        </span>
        <button
          onClick={() => setFidgetOn((v) => !v)}
          className={`flex items-center rounded-full ${BTN_FX}`}
          style={{ width: 34, height: 18, background: fidgetOn ? GREEN : PANEL, border: "1px solid #FFFFFF22", padding: 2 }}
          title={fidgetOn ? "Fidget effects on" : "Fidget effects off (analog)"}
        >
          <span
            className="rounded-full transition-transform duration-150"
            style={{ width: 12, height: 12, background: fidgetOn ? "#141414" : "#FFFFFF55", transform: fidgetOn ? "translateX(16px)" : "translateX(0px)" }}
          />
        </button>
      </div>
      <div className="w-full max-w-xl h-1 rounded-sm mb-4 overflow-hidden" style={{ background: PANEL }}>
        <div className="h-full rounded-sm transition-all duration-300" style={{ width: `${progressPct}%`, background: GREEN }} />
      </div>

      <div className="w-full max-w-xl rounded-md px-4 py-3 mb-3 flex items-center justify-between" style={{ background: PANEL }}>
        <span className="text-2xl font-bold tabular-nums" style={{ color: timerCritical ? "#FF5C5C" : TEXT, fontFamily: "system-ui" }}>
          {formatTime(timeLeft)}
        </span>
        <div className="flex gap-2">
          {!timerRunning && !runStarted ? (
            <button
              onClick={() => { setTimerRunning(true); setRunStarted(true); }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-bold ${BTN_FX}`}
              style={{ background: GREEN, color: "#141414", fontFamily: "system-ui" }}
            >
              <Play size={13} strokeWidth={3} /> Start
            </button>
          ) : timerRunning ? (
            <button
              onClick={() => setTimerRunning(false)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-bold ${BTN_FX}`}
              style={{ background: LABEL, color: "#141414", fontFamily: "system-ui" }}
            >
              <Square size={13} strokeWidth={3} /> Stop
            </button>
          ) : null}
        </div>
      </div>
      <div className="w-full max-w-xl h-1 rounded-sm mb-4 overflow-hidden" style={{ background: PANEL }}>
        <div className="h-full rounded-sm transition-all duration-1000 linear" style={{ width: `${timerPct}%`, background: timerCritical ? "#FF5C5C" : GREEN }} />
      </div>

      <div className="w-full max-w-xl flex items-center justify-between mb-1.5">
        <span className="text-[11px]" style={{ color: `${LABEL}AA`, fontFamily: "system-ui" }}>checkpoint window</span>
        <span className="text-xs font-bold tabular-nums" style={{ color: checkpointCritical ? "#FF5C5C" : `${LABEL}CC`, fontFamily: "system-ui" }}>
          {formatTime(checkpointTimeLeft)}
        </span>
      </div>
      <div className="w-full max-w-xl h-1 rounded-sm mb-3 overflow-hidden" style={{ background: PANEL }}>
        <div className="h-full rounded-sm transition-all duration-1000 linear" style={{ width: `${(checkpointTimeLeft / CHECKPOINT_SECONDS) * 100}%`, background: checkpointCritical ? "#FF5C5C" : LABEL }} />
      </div>

      <div className="w-full max-w-xl grid grid-cols-2 gap-2 mb-1.5">
        {CHECK_LABELS.map((label, i) => (
          <div key={label} className="relative">
            <button
              onClick={() => toggleCheck(i)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-semibold ${BTN_FX}`}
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
        Alt+1–4 toggles checkpoints without leaving the keyboard
      </p>

      {fidgetOn && (
        <div className="w-full max-w-xl flex items-center gap-2 mb-1.5">
          <Icon size={14} color={tier.color} strokeWidth={2.5} />
          <span className="text-xs font-bold" style={{ color: tier.color, fontFamily: "system-ui" }}>
            {wpm} wpm · {tier.label}
          </span>
        </div>
      )}

      <div
        className="pulse-border w-full max-w-xl rounded-md"
        style={{
          padding: fidgetOn && pulse ? 4 : 2,
          background: fidgetOn ? tier.color : "#FFFFFF22",
          boxShadow: fidgetOn && pulse ? `0 0 26px ${tier.color}CC, 0 0 8px ${tier.color}` : fidgetOn ? `0 0 6px ${tier.color}44` : "none",
        }}
      >
        <textarea
          value={note}
          onChange={(e) => { setNote(e.target.value); onNoteChange(e.target.value); }}
          placeholder="Add observations, flags, or annotations while collecting or evaluating..."
          className="notes-area w-full min-h-[140px] rounded-md p-4 text-sm outline-none resize-none block"
          style={{ background: PANEL, color: TEXT, fontFamily: "system-ui" }}
        />
      </div>

      <div className="w-full max-w-xl flex gap-2 mt-3">
        <button
          onClick={handleDiscardRun}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md text-xs font-bold ${BTN_FX}`}
          style={{ background: PANEL, color: `${TEXT}99`, border: "1px solid #FFFFFF1A", fontFamily: "system-ui" }}
        >
          <RotateCcw size={13} strokeWidth={2.5} /> Discard
        </button>
        <button
          onClick={handleSaveRun}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md text-xs font-bold ${BTN_FX}`}
          style={{ background: GREEN, color: "#141414", fontFamily: "system-ui" }}
        >
          <Save size={13} strokeWidth={3} /> Save Run
        </button>
      </div>

      {fidgetOn && (
        <div className="w-full max-w-xl mt-3 rounded-md px-4 py-3" style={{ background: PANEL }}>
          <div className="flex items-center justify-between">
            <span className="text-xs" style={{ color: `${LABEL}CC`, fontFamily: "system-ui" }}>last run wpm</span>
            <span className="text-sm font-bold" style={{ color: TEXT, fontFamily: "system-ui" }}>{lastRun ? lastRun.wpm : "—"}</span>
          </div>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-[11px]" style={{ color: `${LABEL}99`, fontFamily: "system-ui" }}>running average ({savedRuns.length} saved)</span>
            <span className="text-[11px] font-bold" style={{ color: `${TEXT}AA`, fontFamily: "system-ui" }}>{avgWpm !== null ? avgWpm : "—"}</span>
          </div>
        </div>
      )}

      <div className="h-5 mt-2">
        {toast && (
          <p key={toast + Date.now()} className="toast-fade text-[11px] text-center" style={{ color: `${LABEL}AA`, fontFamily: "system-ui" }}>
            {toast}
          </p>
        )}
      </div>
    </div>
  );
}