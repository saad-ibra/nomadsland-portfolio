import React, { useState, useEffect, useRef } from "react";
import { playWhistle } from "../../engine/sfx";
import PixelSprite from "./PixelSprite";

const DIR_ROW = {
  down: 0,
  right: 1,
  up: 2,
  left: 3,
};

const COSTUME_SHEET = {
  casual: "heroPlayer",
  village: "heroPlayer",
  library: "heroPlayer",
  newsroom: "heroNews",
  labcoat: "heroLab",
};

// Original ~13.5s bored idle loop (500ms/frame) triggered after 3s standing still:
// settle -> glance left -> recenter -> look around -> tap foot 3x -> whistle rising ♪ -> repeat.
const IDLE_SEQ = [
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: -1, foot: false, wh: -1 },
  { eye: -1, foot: false, wh: -1 },
  { eye: -1, foot: false, wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 2,  foot: false, wh: -1 },
  { eye: 2,  foot: false, wh: -1 },
  { eye: 2,  foot: false, wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: true,  wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: true,  wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: true,  wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: false, wh: 0 },
  { eye: 0,  foot: false, wh: 1 },
  { eye: 0,  foot: false, wh: 2 },
  { eye: 0,  foot: false, wh: 3 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
  { eye: 0,  foot: false, wh: -1 },
];

const IDLE_DELAY_MS = 3000;
const IDLE_TICK_MS = 500;
const WHISTLE_RISE = [0, 3, 6, 9];
const WHISTLE_ALPHA = [0.9, 1, 0.8, 0.35];

/**
 * Handcrafted 16x28 Zelda-proportioned player sprite at 2x scale (32x56px)
 * matching SaadSprite 1:1, with the full looped bored/tap/whistle idle sequence.
 */
export default function PlayerSprite({ direction = "down", stepping = false, costume = "casual", disableIdle = false }) {
  const [stepFrame, setStepFrame] = useState(0);
  const [isIdle, setIsIdle] = useState(false);
  const [idleFrame, setIdleFrame] = useState(0);
  const idleTimerRef = useRef(null);
  const idleTickRef = useRef(null);
  const prevWhistleRef = useRef(-1);

  useEffect(() => {
    if (stepping) {
      setStepFrame((f) => (f === 1 ? 3 : 1));
    }
  }, [stepping]);

  useEffect(() => {
    if (stepping || disableIdle) {
      setIsIdle(false);
      setIdleFrame(0);
      if (idleTimerRef.current) { clearTimeout(idleTimerRef.current); idleTimerRef.current = null; }
      if (idleTickRef.current) { clearInterval(idleTickRef.current); idleTickRef.current = null; }
      return;
    }
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      setIsIdle(true);
      setIdleFrame(0);
    }, IDLE_DELAY_MS);
    return () => { if (idleTimerRef.current) clearTimeout(idleTimerRef.current); };
  }, [stepping, direction, disableIdle]);

  useEffect(() => {
    if (!isIdle) {
      if (idleTickRef.current) { clearInterval(idleTickRef.current); idleTickRef.current = null; }
      return;
    }
    idleTickRef.current = setInterval(() => setIdleFrame((f) => f + 1), IDLE_TICK_MS);
    return () => { if (idleTickRef.current) clearInterval(idleTickRef.current); };
  }, [isIdle]);

  const seq = isIdle ? IDLE_SEQ[idleFrame % IDLE_SEQ.length] : null;
  const eyeShift = seq ? seq.eye : 0;
  const footUp = seq ? seq.foot : false;
  const whistleP = seq ? seq.wh : -1;

  useEffect(() => {
    if (whistleP === 0 && prevWhistleRef.current !== 0) {
      playWhistle();
    }
    prevWhistleRef.current = whistleP;
  }, [whistleP]);

  // Glance left / look around when bored
  let displayDir = direction;
  if (!stepping && eyeShift === -1) {
    displayDir = direction === "left" ? "down" : "left";
  } else if (!stepping && eyeShift === 2) {
    displayDir = direction === "up" ? "right" : (direction === "down" ? "right" : "up");
  }

  const sheet = COSTUME_SHEET[costume] || "heroPlayer";
  const row = DIR_ROW[displayDir] ?? 0;
  const col = stepping ? (stepFrame === 1 ? 1 : 3) : (whistleP >= 0 ? 6 : (footUp ? 1 : 0));

  return (
    <div
      style={{
        position: "relative",
        width: 32,
        height: 32,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        pointerEvents: "none",
        overflow: "visible",
      }}
    >
      <div
        style={{
          marginBottom: -4,
          position: "relative",
          zIndex: 1,
        }}
      >
        <PixelSprite
          sheet={sheet}
          sx={col * 16}
          sy={row * 32 + 2}
          sw={16}
          sh={28}
          scale={2}
        />
      </div>
      {whistleP >= 0 && (
        <svg
          width="8"
          height="10"
          viewBox="0 0 4 5"
          shapeRendering="crispEdges"
          style={{
            position: "absolute",
            top: -8 - WHISTLE_RISE[whistleP],
            right: -6,
            opacity: WHISTLE_ALPHA[whistleP],
            pointerEvents: "none",
            zIndex: 2,
          }}
        >
          <rect x="0" y="3" width="2" height="2" fill="#181818" />
          <rect x="1" y="0" width="1" height="4" fill="#181818" />
          <rect x="2" y="0" width="1" height="1" fill="#181818" />
          <rect x="2" y="1" width="1" height="1" fill="#181818" />
        </svg>
      )}
    </div>
  );
}
