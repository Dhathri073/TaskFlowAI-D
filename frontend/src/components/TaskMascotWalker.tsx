/**
 * TaskMascotWalker
 *
 * Retro pixel-art desktop-monitor mascot that patrols the bottom of the
 * viewport.
 *
 * Interactions:
 *   - pointer-events: none on the outer container → never blocks UI
 *   - double-click the mascot → pauses / resumes walking
 *   - paused state: mascot sits still, mouth becomes a flat line, bubble
 *     shows "Taking a break... 😴"
 *   - prefers-reduced-motion → permanently calm (no walking)
 */

import { useCallback, useEffect, useRef, useState } from "react";

const MESSAGES = [
  "One task at a time!",
  "You're doing great! 🎉",
  "Stay focused, stay sharp.",
  "Small steps, big progress.",
  "Keep it up! 💪",
  "Plan it. Do it. Done! ✅",
  "You've got this!",
  "Break it down, build it up.",
  "Deep work = real progress.",
  "Rest counts too 😴",
];

const WALK_DURATION_MS = 18000;
const MSG_INTERVAL_MS  = 4500;
const FOOT_CYCLE_MS    = 300;

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function TaskMascotWalker() {
  const reduced = prefersReducedMotion();

  const [paused,     setPaused]     = useState(false);
  const [pos,        setPos]        = useState(0);
  const [facingLeft, setFacingLeft] = useState(false);
  const [msgIdx,     setMsgIdx]     = useState(0);
  const [foot,       setFoot]       = useState(0);
  const [bounce,     setBounce]     = useState(0);
  const [blink,      setBlink]      = useState(false);
  const [showBubble, setShowBubble] = useState(true);

  /* Store the elapsed ms so we can resume from the same position */
  const startRef   = useRef<number | null>(null);
  const pausedAtMs = useRef<number>(0);   // how many ms of walk-time accrued when paused
  const rafRef     = useRef<number>(0);

  /* ── Walk RAF loop ── */
  useEffect(() => {
    if (reduced || paused) return;

    const step = (ts: number) => {
      if (startRef.current === null) {
        /* resume: shift the origin so position is continuous */
        startRef.current = ts - pausedAtMs.current;
      }
      const elapsed = ts - startRef.current;
      const cycle      = Math.floor(elapsed / WALK_DURATION_MS);
      const frac       = (elapsed % WALK_DURATION_MS) / WALK_DURATION_MS;
      const goingRight = cycle % 2 === 0;

      setPos(goingRight ? frac : 1 - frac);
      setFacingLeft(!goingRight);

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafRef.current);
      /* Record how far we got so resume is smooth */
      if (startRef.current !== null) {
        pausedAtMs.current = performance.now() - startRef.current;
      }
      startRef.current = null;
    };
  }, [reduced, paused]);

  /* ── Foot + bounce ── */
  useEffect(() => {
    if (reduced || paused) return;
    const id = setInterval(() => {
      setFoot((f) => (f === 0 ? 1 : 0));
      setBounce((b) => (b === 0 ? 1 : 0));
    }, FOOT_CYCLE_MS);
    return () => clearInterval(id);
  }, [reduced, paused]);

  /* ── Blink ── */
  useEffect(() => {
    if (reduced || paused) return;
    const doBlink = () => { setBlink(true); setTimeout(() => setBlink(false), 120); };
    const id = setInterval(doBlink, 3200 + Math.random() * 2000);
    return () => clearInterval(id);
  }, [reduced, paused]);

  /* ── Message cycling ── */
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setShowBubble(false);
      setTimeout(() => {
        setMsgIdx((i) => (i + 1) % MESSAGES.length);
        setShowBubble(true);
      }, 300);
    }, MSG_INTERVAL_MS);
    return () => clearInterval(id);
  }, [paused]);

  /* ── Double-click handler ── */
  const handleDoubleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setPaused((p) => !p);
    setShowBubble(true);
  }, []);

  /* ── Geometry ── */
  const MASCOT_W = 56;
  const leftStyle = reduced
    ? "16px"
    : `calc(${pos * 100}% - ${pos * MASCOT_W}px)`;
  const bodyBob = (reduced || paused) ? 0 : bounce * 2;

  /* ── Colors ── */
  const SCREEN_BG   = "#1a0f06";
  const BEZEL_OUTER = "#3d2010";
  const BEZEL_MID   = "#5c3214";
  const STAND_COLOR = "#3d2010";
  const isAsleep    = paused || reduced;
  const EYE_COLOR   = blink && !isAsleep ? SCREEN_BG : "#f97316";
  const FOOT_L_Y    = (!isAsleep && foot === 0) ? 2 : 0;
  const FOOT_R_Y    = (!isAsleep && foot === 1) ? 2 : 0;

  const bubbleText = isAsleep ? "Taking a break... 😴" : MESSAGES[msgIdx];

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        height: "140px",
        /* outer container is non-interactive so it never blocks UI */
        pointerEvents: "none",
        zIndex: 40,
        overflow: "visible",
      }}
    >
      {/* Inner mascot group — pointer-events re-enabled only here for double-click */}
      <div
        onDoubleClick={handleDoubleClick}
        title={isAsleep ? "Double-click to resume" : "Double-click to pause"}
        style={{
          position: "absolute",
          bottom: "6px",
          left: leftStyle,
          transform: `${facingLeft && !isAsleep ? "scaleX(-1)" : ""} translateY(${-bodyBob}px)`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: `${MASCOT_W}px`,
          cursor: "pointer",
          pointerEvents: "auto",   /* re-enable so double-click works */
          userSelect: "none",
        }}
      >
        {/* Speech bubble */}
        <div
          style={{
            opacity: showBubble ? 1 : 0,
            transition: "opacity 0.25s ease",
            transform: (facingLeft && !isAsleep) ? "scaleX(-1)" : "none",
            marginBottom: "6px",
            background: isAsleep
              ? "rgba(100,80,60,0.95)"
              : "rgba(253,237,208,0.97)",
            color: isAsleep ? "#e8d5b0" : "#3d1500",
            fontSize: "10px",
            fontWeight: 600,
            fontFamily: "'Inter', system-ui, sans-serif",
            lineHeight: 1.4,
            padding: "5px 10px",
            borderRadius: "10px",
            whiteSpace: "normal",
            wordBreak: "keep-all",
            maxWidth: "130px",
            textAlign: "center",
            boxShadow: "0 2px 10px rgba(0,0,0,0.45)",
            position: "relative",
            flexShrink: 0,
          }}
        >
          {bubbleText}
          <span
            style={{
              position: "absolute",
              bottom: "-6px",
              left: "50%",
              transform: "translateX(-50%)",
              width: 0,
              height: 0,
              borderLeft: "5px solid transparent",
              borderRight: "5px solid transparent",
              borderTop: `6px solid ${isAsleep ? "rgba(100,80,60,0.95)" : "rgba(253,237,208,0.97)"}`,
            }}
          />
        </div>

        {/* SVG mascot */}
        <svg
          width={MASCOT_W}
          height="58"
          viewBox="0 0 56 58"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ opacity: isAsleep ? 0.75 : 1, transition: "opacity 0.3s" }}
        >
          <rect x="4" y="2" width="48" height="36" rx="5" fill={BEZEL_OUTER} />
          <rect x="6" y="4" width="44" height="32" rx="4" fill={BEZEL_MID} />
          <rect x="9" y="7" width="38" height="24" rx="2" fill={SCREEN_BG} />
          {[0,1,2,3,4,5].map((i) => (
            <rect key={i} x="9" y={7 + i * 4} width="38" height="1" fill="rgba(255,255,255,0.03)" />
          ))}

          {/* Eyes — closed/sleepy when paused */}
          {isAsleep ? (
            <>
              <line x1="16" y1="16" x2="22" y2="16" stroke="#f97316" strokeWidth="2" strokeLinecap="round" />
              <line x1="34" y1="16" x2="40" y2="16" stroke="#f97316" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <rect x="16" y="13" width="6" height="5" rx="1" fill={EYE_COLOR} />
              <rect x="34" y="13" width="6" height="5" rx="1" fill={EYE_COLOR} />
              {!blink && <>
                <rect x="17" y="14" width="2" height="2" rx="0.5" fill="rgba(255,255,255,0.7)" />
                <rect x="35" y="14" width="2" height="2" rx="0.5" fill="rgba(255,255,255,0.7)" />
              </>}
            </>
          )}

          {/* Mouth — flat when paused, grin when active */}
          {isAsleep
            ? <line x1="21" y1="25" x2="35" y2="25" stroke="#f97316" strokeWidth="1.8" strokeLinecap="round" />
            : <path d="M18 23 Q28 29 38 23" stroke={EYE_COLOR} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          }

          <ellipse cx="14" cy="22" rx="3" ry="2" fill="rgba(249,115,22,0.3)" />
          <ellipse cx="42" cy="22" rx="3" ry="2" fill="rgba(249,115,22,0.3)" />
          <circle cx="48" cy="34" r="1.5" fill={EYE_COLOR} opacity="0.9" />

          <rect x="24" y="38" width="8" height="5" rx="1" fill={STAND_COLOR} />
          <rect x="18" y="43" width="20" height="4" rx="2" fill={STAND_COLOR} />

          {/* Feet — still when paused */}
          <rect x="19" y={43 + FOOT_L_Y} width="6" height="8" rx="2" fill="#c2410c" />
          <ellipse cx="22" cy={51 + FOOT_L_Y} rx="5" ry="3" fill="#f97316" />
          <rect x="31" y={43 + FOOT_R_Y} width="6" height="8" rx="2" fill="#c2410c" />
          <ellipse cx="34" cy={51 + FOOT_R_Y} rx="5" ry="3" fill="#f97316" />
        </svg>
      </div>
    </div>
  );
}
