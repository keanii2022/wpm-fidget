import React, { useState, useEffect, useEffectEvent, useRef } from "react";
import {
  SWEEP_TRIGGER_DELAY_MS,
  BELLY_FLASH_MS,
  SWEEP_RESET_DELAY_MS,
  computeSteps,
} from "./config/robotConfig";

const BG = "#1A1A1A";
const PANEL = "#242424";
const TEXT = "#E5E5E5";
const GREEN = "#39D98A";

// Alt+7/8/9 rather than 1/2/3 so they don't collide with the WPM tool's Alt+1–4 checkpoint keys
const CUPS = [
  { key: "orange", color: "#FF9F45", x: 50, code: "Digit7" },
  { key: "black", color: "#1A1A1A", border: "#666", x: 200, code: "Digit8" },
  { key: "red", color: "#FF5C5C", x: 350, code: "Digit9" },
];

// Where the raised right hand holds a cup, and where swept cups get collected (belly center)
const HAND_POS = { left: 262, top: 66 };
const BELLY_POS = { left: 188, top: 129 };

const HATS = [null, "🎩", "👑", "🧢", "🎓"];
const LEG_STYLES = ["stubby", "wheels", "long", "spring", "float"];

const BTN_FX = "transition-all duration-150 hover:brightness-110 active:scale-95";

function Cup({ name, pos, color, border, held, faded, onClick }) {
  return (
    <button
      type="button"
      aria-label={`${name} cup${held ? " (held)" : ""}`}
      onClick={onClick}
      className="absolute cursor-pointer transition-all duration-300"
      style={{
        left: pos.left,
        top: pos.top,
        width: 44,
        height: 54,
        borderRadius: "8px 8px 12px 12px",
        background: color,
        border: border ? `2px solid ${border}` : "2px solid transparent",
        boxShadow: held ? `0 0 16px ${color}AA` : "none",
        transform: held ? "scale(1.1)" : faded ? "scale(0.2)" : "scale(1)",
        opacity: faded ? 0 : 1,
        zIndex: held ? 20 : 5,
      }}
    />
  );
}

function Arms({ holding }) {
  const arm = (x1, x2) => (
    <>
      <line x1={x1} y1="108" x2={x2} y2="136" stroke="#FFFFFF22" strokeWidth="10" strokeLinecap="round" />
      <line x1={x1} y1="108" x2={x2} y2="136" stroke={PANEL} strokeWidth="7" strokeLinecap="round" />
    </>
  );
  return (
    <>
      {arm(60, 46)}
      <g style={{ transform: holding ? "rotate(-107deg)" : "rotate(0deg)", transformOrigin: "160px 108px", transition: "transform 300ms ease" }}>
        {arm(160, 174)}
      </g>
    </>
  );
}

function Legs({ style }) {
  if (style === "wheels") return <><circle cx="85" cy="182" r="10" fill="#141414" stroke="#666" strokeWidth="2" /><circle cx="135" cy="182" r="10" fill="#141414" stroke="#666" strokeWidth="2" /></>;
  if (style === "long") return <><rect x="82" y="168" width="7" height="34" rx="3" fill={PANEL} stroke="#FFFFFF33" /><rect x="131" y="168" width="7" height="34" rx="3" fill={PANEL} stroke="#FFFFFF33" /></>;
  if (style === "spring") return <><path d="M85 168 q-8 6 0 12 t0 12 t0 12" stroke="#FF9F45" strokeWidth="3" fill="none" /><path d="M135 168 q-8 6 0 12 t0 12 t0 12" stroke="#FF9F45" strokeWidth="3" fill="none" /></>;
  if (style === "float") return <ellipse cx="110" cy="195" rx="30" ry="5" fill="#000" opacity="0.2" />;
  return <><rect x="85" y="168" width="10" height="12" rx="3" fill={PANEL} stroke="#FFFFFF33" /><rect x="125" y="168" width="10" height="12" rx="3" fill={PANEL} stroke="#FFFFFF33" /></>;
}

function RobotFace({ steps }) {
  const droop = steps <= 1;
  const glee = steps >= 3;
  const eyeY = droop ? 58 : 50;
  const mouth =
    steps === 0 ? "M 90 130 Q 110 108 130 130" :
    steps === 1 ? "M 90 125 Q 110 114 130 125" :
    steps === 2 ? "M 90 120 L 130 120" :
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
      {steps === 1 && <ellipse className="tear-drop" cx="126" cy="66" rx="3" ry="5" fill="#5EC8FF" />}
      {glee && (
        <>
          <text x="60" y="38" fontSize="14" className="heart-float">💚</text>
          <text x="150" y="34" fontSize="12" className="heart-float" style={{ animationDelay: "0.3s" }}>💚</text>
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
  const [firstGrabDone, setFirstGrabDone] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [bellyFlash, setBellyFlash] = useState(false);
  const [hatIdx, setHatIdx] = useState(0);
  const [legIdx, setLegIdx] = useState(0);
  const sweepTimeouts = useRef([]);

  const fullyStacked = pile.length === 3;
  const stepsCompleted = computeSteps({ pileLength: pile.length, firstGrabDone, fullyStacked });

  const sweepAndReset = () => {
    if (sweeping) return;
    setSweeping(true);
    setBellyFlash(true);
    sweepTimeouts.current = [
      setTimeout(() => setBellyFlash(false), BELLY_FLASH_MS),
      setTimeout(() => {
        setHeld(null);
        setPile([]);
        setFirstGrabDone(false);
        setSweeping(false);
        setHatIdx(Math.floor(Math.random() * HATS.length));
        setLegIdx(Math.floor(Math.random() * LEG_STYLES.length));
      }, SWEEP_RESET_DELAY_MS),
    ];
  };

  useEffect(() => () => sweepTimeouts.current.forEach(clearTimeout), []);

  const onAutoSweep = useEffectEvent(() => sweepAndReset());

  useEffect(() => {
    if (fullyStacked && held === null && !sweeping) {
      const t = setTimeout(() => onAutoSweep(), SWEEP_TRIGGER_DELAY_MS);
      return () => clearTimeout(t);
    }
  }, [fullyStacked, held, sweeping]);

  const cupPos = (key) => {
    if (sweeping) return BELLY_POS;
    if (held === key) return HAND_POS;
    const pileIdx = pile.indexOf(key);
    if (pileIdx !== -1) {
      const baseX = CUPS.find((c) => c.key === pile[0]).x;
      return { left: baseX, top: 205 - pileIdx * 36 };
    }
    const cup = CUPS.find((c) => c.key === key);
    return { left: cup.x, top: 225 };
  };

  const handleCupClick = (key) => {
    if (sweeping) return;
    if (held === key) { setHeld(null); return; }
    if (held === null) {
      if (pile.includes(key)) return;
      setHeld(key);
      if (!firstGrabDone) setFirstGrabDone(true);
      return;
    }
    if (pile.length === 0) {
      setPile([key, held]);
    } else if (pile[pile.length - 1] === key) {
      setPile((p) => [...p, held]);
    } else {
      return;
    }
    setHeld(null);
  };

  const onShortcut = useEffectEvent((e) => {
    if (!e.altKey || e.repeat) return;
    const cup = CUPS.find((c) => c.code === e.code);
    if (cup) { e.preventDefault(); handleCupClick(cup.key); }
    else if (e.code === "Digit0") { e.preventDefault(); sweepAndReset(); }
  });

  useEffect(() => {
    const handler = (e) => onShortcut(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="w-full max-w-xl flex flex-col items-center p-6 rounded-lg" style={{ background: BG }}>
      <style>{`
        @keyframes tearFall { 0% { opacity: 0; transform: translateY(0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translateY(14px); } }
        .tear-drop { animation: tearFall 1.4s ease-in infinite; }
        @keyframes heartFloat { 0%, 100% { transform: translateY(0); opacity: 0.85; } 50% { transform: translateY(-6px); opacity: 1; } }
        .heart-float { animation: heartFloat 1.6s ease-in-out infinite; }
      `}</style>

      <div className="w-full flex items-center justify-between mb-1 gap-2">
        <span className="text-[10px]" style={{ color: `${TEXT}55`, fontFamily: "system-ui" }}>
          {stepsCompleted}/4 · tap cups to stack, tap belly to reset · Alt+7/8/9, Alt+0
        </span>
        <div className="flex gap-1.5">
          <button onClick={() => setHatIdx((i) => (i + 1) % HATS.length)} className={`px-3 py-2 rounded-md text-xs font-bold ${BTN_FX}`} style={{ background: PANEL, color: `${TEXT}99`, border: "1px solid #FFFFFF1A" }}>Hat</button>
          <button onClick={() => setLegIdx((i) => (i + 1) % LEG_STYLES.length)} className={`px-3 py-2 rounded-md text-xs font-bold ${BTN_FX}`} style={{ background: PANEL, color: `${TEXT}99`, border: "1px solid #FFFFFF1A" }}>Legs</button>
          <button onClick={sweepAndReset} className={`px-3 py-2 rounded-md text-xs font-bold ${BTN_FX}`} style={{ background: PANEL, color: `${TEXT}99`, border: "1px solid #FFFFFF1A" }}>Reset</button>
        </div>
      </div>

      <div className="relative" style={{ width: 420, height: 270 }}>
        <svg width="220" height="200" viewBox="0 0 220 200" style={{ position: "absolute", left: 100, top: 20 }}>
          {HATS[hatIdx] && <text x="110" y="14" fontSize="26" textAnchor="middle">{HATS[hatIdx]}</text>}
          <Arms holding={held !== null && !sweeping} />
          <rect x="60" y="90" width="100" height="80" rx="14" fill={PANEL} stroke="#FFFFFF22" strokeWidth="2" />
          <rect
            x="80" y="115" width="60" height="42" rx="10"
            fill={bellyFlash ? GREEN : "#141414"}
            stroke={GREEN} strokeWidth="2"
            onClick={sweepAndReset}
            style={{ cursor: "pointer" }}
          />
          <Legs style={LEG_STYLES[legIdx]} />
          <circle cx="110" cy="55" r="42" fill={PANEL} stroke="#FFFFFF22" strokeWidth="2" />
          <RobotFace steps={stepsCompleted} />
        </svg>

        {CUPS.map((cup) => (
          <Cup
            key={cup.key}
            name={cup.key}
            pos={cupPos(cup.key)}
            color={cup.color}
            border={cup.border}
            held={held === cup.key}
            faded={sweeping}
            onClick={() => handleCupClick(cup.key)}
          />
        ))}
      </div>
    </div>
  );
}