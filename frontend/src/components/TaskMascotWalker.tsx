/**
 * TaskMascotWalker
 *
 * A retro pixel-art desktop-monitor mascot that walks back and forth along
 * the bottom of the viewport.  It is purely decorative:
 *   - pointer-events: none on the outer container so it never blocks UI
 *   - prefers-reduced-motion → mascot sits still, speech bubble stays visible
 *   - speech bubble cycles through short encouraging lines every few seconds
 *   - no navigation / no onClick side-effects
 */

import { useEffect, useRef, useState } from "react";

/* ── Messages ─────────────────────────────────────────────────────────── */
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

/* ── Timing constants ─────────────────────────────────────────────────── */
const WALK_DURATION_MS = 18000;   // full left→right crossing
const MSG_INTERVAL_MS  = 4500;    // new message every N ms
const FOOT_CYCLE_MS    = 300;     // foot animation frame length

/* ── Reduced-motion check ─────────────────────────────────────────────── */
function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function TaskMascotWalker() {
  const reduced = prefersReducedMotion();

  /* position: 0 = left edge, 1 = right edge */
  const [pos, setPos]         = useState(0);
  const [facingLeft, setFacingLeft] = useState(false);
  const [msgIdx, setMsgIdx]   = useState(0);
  const [foot, setFoot]       = useState(0);       // 0 or 1 — left/right foot
  const [bounce, setBounce]   = useState(0);       // 0 or 1 — body bob
  const [blink, setBlink]     = useState(false);   // eye blink
  const [showBubble, setShowBubble] = useState(true);

  /* Walk animation */
  const dirRef  = useRef<1 | -1>(1);       // 1 = right, -1 = left
  const startRef = useRef<number | null>(null);
  const rafRef   = useRef<number>(0);

  useEffect(() => {
    if (reduced) return;

    let framePos = 0;

    const step = (ts: number) => {
      if (startRef.current === null) startRef.current = ts;
      const elapsed = ts - startRef.current;
      const frac = (elapsed % WALK_DURATION_MS) / WALK_DURATION_MS;

      /* Patrol: go right then flip and go left, repeat */
      const cycle = Math.floor(elapsed / WALK_DURATION_MS);
      const goingRight = cycle % 2 === 0;
      dirRef.current  = goingRight ? 1 : -1;

      framePos = goingRight ? frac : 1 - frac;
      setPos(framePos);
      setFacingLeft(!goingRight);

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [reduced]);

  /* Foot + bounce cycle */
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => {
      setFoot((f) => (f === 0 ? 1 : 0));
      setBounce((b) => (b === 0 ? 1 : 0));
    }, FOOT_CYCLE_MS);
    return () => clearInterval(id);
  }, [reduced]);

  /* Blink */
  useEffect(() => {
    if (reduced) return;
    const blink = () => {
      setBlink(true);
      setTimeout(() => setBlink(false), 120);
    };
    const id = setInterval(blink, 3200 + Math.random() * 2000);
    return () => clearInterval(id);
  }, [reduced]);

  /* Message cycling */
  useEffect(() => {
    const id = setInterval(() => {
      setShowBubble(false);
      setTimeout(() => {
        setMsgIdx((i) => (i + 1) % MESSAGES.length);
        setShowBubble(true);
      }, 300);
    }, MSG_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  /* ── Derived geometry ─────────────────────────────────────────────── */
  const MASCOT_W = 56;   // px
  const PADDING  = 16;   // px from viewport edges

  /* clamp so the mascot never clips off-screen */
  const leftPercent = `calc(${pos * 100}% - ${pos * MASCOT_W}px)`;
  /* On reduced motion just sit quietly near the left */
  const leftStyle = reduced ? `${PADDING}px` : leftPercent;

  const bodyBob = reduced ? 0 : bounce * 2;  // pixels up/down

  /* ── Colors ─────────────────────────────────────────────────────── */
  const SCREEN_BG   = "#1a0f06";
  const BEZEL_OUTER = "#3d2010";
  const BEZEL_MID   = "#5c3214";
  const STAND_COLOR = "#3d2010";
  const EYE_COLOR   = blink ? SCREEN_BG : "#f97316";
  const FOOT_L_Y    = foot === 0 ? 2 : 0;
  const FOOT_R_Y    = foot === 1 ? 2 : 0;

  return (
    /* pointer-events:none so this overlay never blocks UI */
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        height: "80px",
        pointerEvents: "none",
        zIndex: 40,
        overflow: "hidden",
      }}
    >
      {/* Walking mascot group */}
      <div
        style={{
          position: "absolute",
          bottom: "6px",
          left: leftStyle,
          transform: `${facingLeft ? "scaleX(-1)" : ""} translateY(${-bodyBob}px)`,
          transition: reduced ? "none" : undefined,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: `${MASCOT_W}px`,
        }}
      >
        {/* Speech bubble */}
        <div
          style={{
            opacity: showBubble ? 1 : 0,
            transition: "opacity 0.25s ease",
            /* Flip text back when mascot faces left so it stays readable */
            transform: facingLeft ? "scaleX(-1)" : "none",
            marginBottom: "4px",
            background: "rgba(253,237,208,0.97)",
            color: "#3d1500",
            fontSize: "9px",
            fontWeight: 600,
            fontFamily: "'Inter', system-ui, sans-serif",
            lineHeight: 1.3,
            padding: "4px 8px",
            borderRadius: "8px",
            whiteSpace: "nowrap",
            boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
            /* tail */
            position: "relative",
          }}
        >
          {MESSAGES[msgIdx]}
          {/* Bubble tail */}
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
              borderTop: "6px solid rgba(253,237,208,0.97)",
            }}
          />
        </div>

        {/* SVG mascot — retro monitor */}
        <svg
          width={MASCOT_W}
          height="58"
          viewBox="0 0 56 58"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* ── Monitor outer bezel ── */}
          <rect x="4" y="2" width="48" height="36" rx="5" fill={BEZEL_OUTER} />
          <rect x="6" y="4" width="44" height="32" rx="4" fill={BEZEL_MID} />

          {/* ── Screen ── */}
          <rect x="9" y="7" width="38" height="24" rx="2" fill={SCREEN_BG} />

          {/* Screen scanline shimmer */}
          {[0,1,2,3,4,5].map((i) => (
            <rect key={i} x="9" y={7 + i * 4} width="38" height="1"
                  fill="rgba(255,255,255,0.03)" />
          ))}

          {/* ── Face ── */}
          {/* Eyes */}
          <rect x="16" y="13" width="6" height="5" rx="1" fill={EYE_COLOR} />
          <rect x="34" y="13" width="6" height="5" rx="1" fill={EYE_COLOR} />
          {/* Eye shine */}
          {!blink && <>
            <rect x="17" y="14" width="2" height="2" rx="0.5" fill="rgba(255,255,255,0.7)" />
            <rect x="35" y="14" width="2" height="2" rx="0.5" fill="rgba(255,255,255,0.7)" />
          </>}
          {/* Mouth — wide happy grin */}
          <path d="M18 23 Q28 29 38 23" stroke={EYE_COLOR} strokeWidth="1.8"
                strokeLinecap="round" fill="none" />
          {/* Rosy cheeks */}
          <ellipse cx="14" cy="22" rx="3" ry="2" fill="rgba(249,115,22,0.3)" />
          <ellipse cx="42" cy="22" rx="3" ry="2" fill="rgba(249,115,22,0.3)" />

          {/* ── Power LED ── */}
          <circle cx="48" cy="34" r="1.5" fill={EYE_COLOR} opacity="0.9" />

          {/* ── Neck / stand ── */}
          <rect x="24" y="38" width="8" height="5" rx="1" fill={STAND_COLOR} />
          <rect x="18" y="43" width="20" height="4" rx="2" fill={STAND_COLOR} />

          {/* ── Feet / legs ── */}
          {/* Left leg + foot */}
          <rect
            x="19" y={43 + FOOT_L_Y}
            width="6" height="8" rx="2"
            fill="#c2410c"
          />
          <ellipse cx="22" cy={51 + FOOT_L_Y} rx="5" ry="3" fill="#f97316" />

          {/* Right leg + foot */}
          <rect
            x="31" y={43 + FOOT_R_Y}
            width="6" height="8" rx="2"
            fill="#c2410c"
          />
          <ellipse cx="34" cy={51 + FOOT_R_Y} rx="5" ry="3" fill="#f97316" />
        </svg>
      </div>
    </div>
  );
}
