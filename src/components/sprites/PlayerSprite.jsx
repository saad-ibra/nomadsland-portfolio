import React, { useState, useEffect } from "react";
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

/**
 * Handcrafted 16x28 player sprite rendered at integer 2x scale (32x56px) matching
 * SaadSprite proportions 1:1, with visible boots and baked stepped pixel shadow.
 */
export default function PlayerSprite({ direction = "down", stepping = false, costume = "casual" }) {
  const [whistling, setWhistling] = useState(false);
  const [whistleBlink, setWhistleBlink] = useState(false);
  const [stepFrame, setStepFrame] = useState(0);

  useEffect(() => {
    if (stepping) {
      setStepFrame((f) => (f === 1 ? 3 : 1));
    }
  }, [stepping]);

  useEffect(() => {
    if (stepping) {
      setWhistling(false);
      setWhistleBlink(false);
      return;
    }
    const timer = setTimeout(() => {
      setWhistling(true);
      playWhistle();
    }, 3000);
    return () => clearTimeout(timer);
  }, [stepping, direction]);

  useEffect(() => {
    if (!whistling) {
      setWhistleBlink(false);
      return;
    }
    setWhistleBlink(true);
    const id = setInterval(() => setWhistleBlink((b) => !b), 420);
    return () => clearInterval(id);
  }, [whistling]);

  const sheet = COSTUME_SHEET[costume] || "heroPlayer";
  const row = DIR_ROW[direction] ?? 0;
  // Use serene closed-eye frame (col 6) while whistling softly instead of arms-overhead cheering (col 7)
  const col = stepping ? (stepFrame === 1 ? 1 : 3) : (whistling && whistleBlink ? 6 : 0);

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
      <PixelSprite
        sheet={sheet}
        sx={col * 16}
        sy={row * 32 + 2}
        sw={16}
        sh={28}
        scale={2}
        style={{
          marginBottom: -4,
          position: "relative",
          zIndex: 1,
        }}
      />
      {whistling && (
        <span
          style={{
            position: "absolute",
            top: -10,
            right: -5,
            fontSize: 10,
            color: costume === "labcoat" ? "#60ffc0" : "#ffd866",
            textShadow: "1px 1px 0 #000",
            animation: "bounceNote 0.6s ease-in-out infinite alternate",
            pointerEvents: "none",
            zIndex: 2,
          }}
        >
          ♪
        </span>
      )}
    </div>
  );
}
