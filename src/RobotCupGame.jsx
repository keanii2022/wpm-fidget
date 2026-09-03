import React, { useState, useEffect } from "react";

const BG = "#1A1A1A";
const PANEL = "#242424";
const TEXT = "#E5E5E5";
const GREEN = "#39D98A";

const CUPS = [
  { key: "orange", color: "#FF9F45", x: 60 },
  { key: "black", color: "#1A1A1A", border: "#666", x: 200 },
  { key: "red", color: "#FF5C5C", x: 340 },
];

const BTN_FX = "transition-all duration-150 hover:brightness-110 hover:-translate-y-0.5 active:scale-95 active:translate-y-0";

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

function RobotFace({ steps }) {
  const droop = steps <= 1;
  const glee = steps === 4;
  const eyeY = droop ? 58 : 50;

  const mouth =
    steps === 0 ? "M 90 130 Q 110 108 130 130" :
    steps === 1 ? "M 90 125 Q 110 114 130 125" :
    steps === 2 ? "M 90 120 L 130 120" :
    steps === 3 ? "M 90 115 Q 110 126 130 115" :
    "M 86 110 Q 110 138 134 110";

  return (
    <>
      {glee ? (
        <>
          <path d="M 86 52 Q 94 42 102 52" stroke={TEXT} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M 118 52 Q 126 42 134 52" stroke={TEXT} strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="94" cy={eyeY} r="5" fill={TEXT} />
          <circle cx="126" cy={eyeY} r="5" fill={TEXT} />
        </>
      )}

      <path d={mouth} stroke={TEXT} strokeWidth="3" fill="none" strokeLinecap="round" />

      {steps === 0 && (
        <>
          <ellipse className="tear-drop" cx="94" cy="68" rx="3" ry="5" fill="#5EC8FF" />
          <ellipse className="tear-drop" cx="126" cy="68" rx="3" ry="5" fill="#5EC8FF" style={{ animationDelay: "0.4s" }} />
        </>
      )}
      {steps === 1 && (
        <ellipse className="tear-drop" cx="126" cy="66" rx="3" ry="5" fill="#5EC8FF" />
      )}

      {glee && (
        <>
          <text x="62" y="40" fontSize="14" className="heart-float">💚</text>
          <text x="150" y="35" fontSize="12" className="heart-float" style={{ animationDelay: "0.3s" }}>💚</text>
          <text x="100" y="18" fontSize="16" className="heart-float" style={{ animationDelay: "0.6s" }}>💚</text>
        </>
      )}

      {glee && (
        <>
          <circle cx="82" cy="66" r="6" fill="#FF9F45" opacity="0.35" />
          <circle cx="138" cy="66" r="6" fill="#FF9F45" opacity="0.35" />
        </>
      )}
    </>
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

  const resetGame = () => {
    setHeld(null);
    setPile([]);
    setConsumed(false);
    setFirstGrabDone(false);
    setBellyFlash(false);
  };

  useEffect(() => {
    const handler = (e) => {
      if (!e.altKey) return;
      if (e.code === "Digit1") { e.preventDefault(); handleCupClick("orange"); }
      else if (e.code === "Digit2") { e.preventDefault(); handleCupClick("black"); }
      else if (e.code === "Digit3") { e.preventDefault(); handleCupClick("red"); }
      else if (e.code === "Digit0") { e.preventDefault(); handleBellyClick(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [held, pile, consumed]);

  return (
    <div className="w-full max-w-xl flex flex-col items-center p-6 rounded-lg" style={{ background: BG }}>
      <style>{`
        @keyframes tearFall { 0% { opacity: 0; transform: translateY(0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(14px); } }
        .tear-drop { animation: tearFall 1.4s ease-in infinite; }
        @keyframes heartFloat { 0%, 100% { transform: translateY(0); opacity: 0.85; } 50% { transform: translateY(-6px); opacity: 1; } }
        .heart-float { animation: heartFloat 1.6s ease-in-out infinite; }
      `}</style>

      <div className="w-full flex items-center justify-between mb-1">
        <span className="text-[10px]" style={{ color: `${TEXT}55`, fontFamily: "system-ui" }}>
          {stepsCompleted}/4 · Alt+1–3 cups, Alt+0 belly
        </span>
        <button
          onClick={resetGame}
          className={`px-2.5 py-1 rounded-md text-[10px] font-bold ${BTN_FX}`}
          style={{ background: PANEL, color: `${TEXT}99`, border: "1px solid #FFFFFF1A", fontFamily: "system-ui" }}
        >
          Reset
        </button>
      </div>

      <div className="relative" style={{ width: 400, height: 260 }}>
        <svg width="220" height="180" viewBox="0 0 220 180" style={{ position: "absolute", left: 90, top: 20 }}>
          <rect x="60" y="90" width="100" height="80" rx="14" fill={PANEL} stroke="#FFFFFF22" strokeWidth="2" />
          <rect
            x="85" y="115" width="50" height="38" rx="8"
            fill={bellyFlash ? GREEN : "#141414"}
            stroke={GREEN} strokeWidth="2"
            onClick={handleBellyClick}
            style={{ cursor: pile.length === 3 && !held && !consumed ? "pointer" : "default" }}
          />
          <circle cx="110" cy="55" r="42" fill={PANEL} stroke="#FFFFFF22" strokeWidth="2" />
          <RobotFace steps={stepsCompleted} />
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
    </div>
  );
}