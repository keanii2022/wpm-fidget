import React, { useState } from "react";

const BG = "#1A1A1A";
const PANEL = "#242424";
const TEXT = "#E5E5E5";
const GREEN = "#39D98A";

const CUPS = [
  { key: "orange", color: "#FF9F45", x: 60 },
  { key: "black", color: "#1A1A1A", border: "#666", x: 200 },
  { key: "red", color: "#FF5C5C", x: 340 },
];

function moodFromSteps(steps) {
  if (steps === 0) return { mouth: "M 90 130 Q 110 110 130 130", label: "severely depressed", eyeDroop: true };
  if (steps === 1) return { mouth: "M 90 125 Q 110 115 130 125", label: "sad", eyeDroop: true };
  if (steps === 2) return { mouth: "M 90 120 L 130 120", label: "neutral", eyeDroop: false };
  if (steps === 3) return { mouth: "M 90 115 Q 110 125 130 115", label: "determined", eyeDroop: false };
  return { mouth: "M 88 112 Q 110 135 132 112", label: "happy", eyeDroop: false };
}

function Cup({ cup, state, style }) {
  return (
    <div
      onClick={style.onClick}
      className="absolute cursor-pointer transition-all duration-300"
      style={{
        left: style.left,
        top: style.top,
        width: 36,
        height: 44,
        borderRadius: "6px 6px 10px 10px",
        background: cup.color,
        border: cup.border ? `2px solid ${cup.border}` : "2px solid transparent",
        boxShadow: state === "held" ? `0 0 14px ${cup.color}AA` : "none",
        transform: state === "held" ? "scale(1.08)" : "scale(1)",
        zIndex: state === "held" ? 20 : 5,
      }}
      title={cup.key}
    />
  );
}

export default function RobotCupGame() {
  const [held, setHeld] = useState(null);
  const [pile, setPile] = useState([]);
  const [consumed, setConsumed] = useState(false);
  const [firstGrabDone, setFirstGrabDone] = useState(false);
  const [bellyFlash, setBellyFlash] = useState(false);

  const merges = pile.length > 0 ? pile.length - 1 : 0;
  const stepsCompleted =
    (firstGrabDone ? 1 : 0) + Math.min(merges, 2) + (consumed ? 1 : 0);

  const mood = moodFromSteps(stepsCompleted);

  const cupLocation = (key) => {
    if (held === key) return { left: 158, top: 30 };
    const pileIdx = pile.indexOf(key);
    if (pileIdx !== -1) {
      const baseX = CUPS.find((c) => c.key === pile[0]).x;
      return { left: baseX, top: 200 - pileIdx * 34 };
    }
    if (consumed) return { left: 158, top: 90, opacity: 0 };
    const cup = CUPS.find((c) => c.key === key);
    return { left: cup.x, top: 220 };
  };

  const handleCupClick = (key) => {
    if (consumed) return;

    if (held === key) {
      setHeld(null);
      return;
    }

    if (held === null) {
      if (pile.includes(key)) return;
      setHeld(key);
      if (!firstGrabDone) setFirstGrabDone(true);
      return;
    }

    if (pile.length === 0) {
      if (pile.includes(key)) return;
      setPile([key, held]);
    } else if (pile[pile.length - 1] === key) {
      setPile((p) => [...p, held]);
    } else {
      return;
    }
    setHeld(null);
  };

  const handleBellyClick = () => {
    if (pile.length !== 3 || held !== null || consumed) return;
    setBellyFlash(true);
    setTimeout(() => setBellyFlash(false), 400);
    setTimeout(() => setConsumed(true), 200);
  };

  return (
    <div className="w-full max-w-xl flex flex-col items-center p-6 rounded-lg" style={{ background: BG }}>
      <p className="text-xs mb-2" style={{ color: `${TEXT}88`, fontFamily: "system-ui" }}>
        mood: {mood.label} · steps {stepsCompleted}/4
      </p>

      <div className="relative" style={{ width: 400, height: 260 }}>
        <svg width="220" height="180" viewBox="0 0 220 180" style={{ position: "absolute", left: 90, top: 20 }}>
          <rect x="60" y="90" width="100" height="80" rx="14" fill={PANEL} stroke="#FFFFFF22" strokeWidth="2" />
          <rect
            x="85"
            y="115"
            width="50"
            height="38"
            rx="8"
            fill={bellyFlash ? GREEN : "#141414"}
            stroke={GREEN}
            strokeWidth="2"
            onClick={handleBellyClick}
            style={{ cursor: pile.length === 3 && !held && !consumed ? "pointer" : "default" }}
          />
          <circle cx="110" cy="55" r="42" fill={PANEL} stroke="#FFFFFF22" strokeWidth="2" />
          <circle cx="94" cy={mood.eyeDroop ? 58 : 50} r="5" fill={TEXT} />
          <circle cx="126" cy={mood.eyeDroop ? 58 : 50} r="5" fill={TEXT} />
          <path d={mood.mouth} stroke={TEXT} strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>

        {CUPS.map((cup) => {
          const loc = cupLocation(cup.key);
          const state = held === cup.key ? "held" : pile.includes(cup.key) ? pile.indexOf(cup.key) : "table";
          return (
            <Cup
              key={cup.key}
              cup={cup}
              state={state}
              style={{ left: loc.left, top: loc.top, onClick: () => handleCupClick(cup.key) }}
            />
          );
        })}
      </div>

      {consumed && (
        <p className="text-xs mt-2" style={{ color: GREEN, fontFamily: "system-ui" }}>
          Stack complete — logged.
        </p>
      )}
    </div>
  );
}