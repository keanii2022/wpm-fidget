import React, { useState, useRef, useEffect, useCallback } from "react";
import { Zap, Flame, Wind, Coffee } from "lucide-react";

const TIERS = [
  { max: 20, label: "warming up", color: "#3FE8D0", icon: Coffee },
  { max: 45, label: "cruising", color: "#C4F42B", icon: Wind },
  { max: 75, label: "on fire", color: "#FFD23F", icon: Flame },
  { max: Infinity, label: "blazing", color: "#FF5D73", icon: Zap },
];

function getTier(wpm) {
  return TIERS.find((t) => wpm <= t.max) || TIERS[TIERS.length - 1];
}

// ---- Reusable piece: attach to ANY existing textarea via onChange. ----
// Placeholder "entry" logic for now: a burst of typing that goes idle for
// 1.5s gets logged as one entry (its average wpm). Real rules for what
// counts as an entry are still TBD — swap this out later.
function useWpmPulse() {
  const [wpm, setWpm] = useState(0);
  const [best, setBest] = useState(0);
  const [pulse, setPulse] = useState(false);
  const [entries, setEntries] = useState([]);
  const charTimes = useRef([]);
  const burstSamples = useRef([]);
  const lastActivity = useRef(Date.now());
  const prevValue = useRef("");
  const burstOpen = useRef(false);

  const onNoteChange = useCallback((value) => {
    const now = Date.now();
    const grew = value.length > prevValue.current.length;
    prevValue.current = value;
    if (!grew) return;

    lastActivity.current = now;
    burstOpen.current = true;

    charTimes.current.push(now);
    charTimes.current = charTimes.current.filter((t) => now - t <= 4000);

    const words = charTimes.current.length / 5;
    const currentWpm = Math.round(words / (4 / 60));
    setWpm(currentWpm);
    setBest((b) => Math.max(b, currentWpm));
    if (currentWpm > 0) burstSamples.current.push(currentWpm);

    setPulse(true);
    setTimeout(() => setPulse(false), 120);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      charTimes.current = charTimes.current.filter((t) => now - t <= 4000);
      if (charTimes.current.length === 0) setWpm(0);

      // Close out the burst once idle for 1.5s and log it as an entry
      if (burstOpen.current && now - lastActivity.current > 1500) {
        burstOpen.current = false;
        if (burstSamples.current.length > 0) {
          const avg = Math.round(
            burstSamples.current.reduce((a, b) => a + b, 0) / burstSamples.current.length
          );
          setEntries((e) => [...e, avg].slice(-2));
        }
        burstSamples.current = [];
      }
    }, 200);
    return () => clearInterval(interval);
  }, []);

  const avgLastTwo =
    entries.length > 0
      ? Math.round(entries.reduce((a, b) => a + b, 0) / entries.length)
      : null;

  return { wpm, best, pulse, onNoteChange, entries, avgLastTwo };
}

// ---- Demo shell ----

export default function WpmFidgetToy() {
  const { wpm, best, pulse, onNoteChange, entries, avgLastTwo } = useWpmPulse();
  const [note, setNote] = useState("");
  const tier = getTier(wpm);
  const Icon = tier.icon;
  const rainbow = wpm >= 75;

  return (
    <div
      className="w-full h-full min-h-[520px] flex flex-col items-center justify-center p-6 rounded-3xl"
      style={{ background: "#1A1025" }}
    >
      <style>{`
        @keyframes rainbowSpin {
          0% { --hue: 0deg; }
          100% { --hue: 360deg; }
        }
        @property --hue {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }
        .rainbow-border {
          animation: rainbowSpin 2.5s linear infinite;
          background: conic-gradient(from var(--hue),
            #FF5D73, #FFD23F, #C4F42B, #3FE8D0, #B084F5, #FF5D73);
        }
        @keyframes softGlow {
          0% { opacity: 0.55; }
          50% { opacity: 1; }
          100% { opacity: 0.55; }
        }
        .glow-pulse { animation: softGlow 1.6s ease-in-out infinite; }
        .notes-area::placeholder { color: #E8DFFF55; }
        @media (prefers-reduced-motion: reduce) {
          .rainbow-border, .glow-pulse { animation: none !important; }
        }
      `}</style>

      <div className="w-full max-w-xl flex items-center justify-between mb-2">
        <span
          className="text-xs uppercase tracking-[0.25em] font-semibold"
          style={{ color: "#E8DFFF99", fontFamily: "system-ui" }}
        >
          session notes
        </span>
        <div className="flex items-center gap-2">
          <Icon size={14} color={tier.color} strokeWidth={2.5} />
          <span
            className="text-xs font-bold"
            style={{ color: tier.color, fontFamily: "system-ui" }}
          >
            {wpm} wpm · {tier.label}
          </span>
        </div>
      </div>

      <div
        className={`w-full max-w-xl rounded-2xl p-[2.5px] transition-all duration-150 ${
          rainbow ? "rainbow-border" : ""
        } ${pulse ? "glow-pulse" : ""}`}
        style={
          rainbow
            ? { boxShadow: `0 0 24px #FF5D7355` }
            : {
                background: tier.color,
                boxShadow: pulse ? `0 0 20px ${tier.color}88` : `0 0 8px ${tier.color}33`,
              }
        }
      >
        <textarea
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            onNoteChange(e.target.value);
          }}
          placeholder="Add observations, flags, or annotations while collecting or evaluating..."
          className="notes-area w-full min-h-[220px] rounded-2xl p-4 text-sm outline-none resize-none block"
          style={{ background: "#241733", color: "#E8DFFF", fontFamily: "system-ui" }}
        />
      </div>

      {/* Logistics / history strip */}
      <div className="w-full max-w-xl mt-3 rounded-xl px-4 py-3" style={{ background: "#241733" }}>
        <div className="flex items-center justify-between">
          <span className="text-xs" style={{ color: "#E8DFFF99", fontFamily: "system-ui" }}>
            Average WPM (last {entries.length < 2 ? entries.length : 2} {entries.length === 1 ? "entry" : "entries"})
          </span>
          <span className="text-sm font-bold" style={{ color: "#E8DFFF", fontFamily: "system-ui" }}>
            {avgLastTwo !== null ? avgLastTwo : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <span className="text-[11px]" style={{ color: "#E8DFFF55", fontFamily: "system-ui" }}>
            best this session
          </span>
          <span className="text-[11px] font-bold" style={{ color: "#E8DFFF77", fontFamily: "system-ui" }}>
            {best}
          </span>
        </div>
      </div>

      <p className="text-[11px] mt-3 max-w-xl text-center" style={{ color: "#E8DFFF44", fontFamily: "system-ui" }}>
        placeholder logic: an "entry" logs when you pause 1.5s after typing — real rules TBD
      </p>
    </div>
  );
}
