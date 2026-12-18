import React, { useState, useEffect } from "react";
import { playWhistle } from "../../engine/sfx";
import PixelSprite from "./PixelSprite";

const DIR_ROW_PUNY = {
  down: 0,
  right: 2,
  up: 4,
  left: 6,
};

const DIR_SY_LAB = {
  down: 16,
  right: 64,
  left: 112,
  up: 160,
};

const COSTUME_SHEET = {
  casual: "archerGreen",
  village: "archerGreen",
  newsroom: "warriorRed",
  library: "mageCyan",
};

/**
 * Handcrafted pixel-art player sprite using real sprite sheets:
 * - archer_green.png (classic green tunic adventurer)
 * - warrior_red.png (newsroom press vest adventurer)
 * - lab_npcs.png (scientist labcoat)
 * Zero SVG paths or CSS shapes.
 */
export default function PlayerSprite({ direction = "down", stepping = false, costume = "casual" }) {
  const [whistling, setWhistling] = useState(false);
  const [stepFrame, setStepFrame] = useState(0);

  // Alternate walk leg frames cleanly on step ticks
  useEffect(() => {
    if (stepping) {
      setStepFrame((f) => (f === 1 ? 3 : 1));
    }
  }, [stepping]);

  // Idle whistle / wave animation after 3s standing still
  useEffect(() => {
    if (stepping) {
      setWhistling(false);
      return;
    }
    const timer = setTimeout(() => {
      setWhistling(true);
      playWhistle();
    }, 3000);
    return () => clearTimeout(timer);
  }, [stepping, direction]);

  if (costume === "labcoat") {
    const colX = stepping ? (stepFrame === 1 ? 48 : 80) : 16;
    const rowY = DIR_SY_LAB[direction] ?? 16;
    return (
      <div style={{
        position: "relative",
        width: 32,
        height: 32,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        pointerEvents: "none",
        overflow: "visible",
      }}>
        <PixelSprite
          sheet="labNpcs"
          sx={colX}
          sy={rowY}
          sw={16}
          sh={32}
          width={24}
          height={48}
          style={{ filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.45))" }}
        />
        {whistling && (
          <span style={{
            position: "absolute",
            top: -16,
            right: -2,
            fontSize: 11,
            color: "#60ffc0",
            fontFamily: "'Micro 5', monospace",
            textShadow: "1px 1px 0 #000",
            animation: "dialogBlink 0.7s step-end infinite",
          }}>♪</span>
        )}
      </div>
    );
  }

  const sheet = COSTUME_SHEET[costume] || "archerGreen";
  const row = DIR_ROW_PUNY[direction] ?? 0;
  const col = stepping ? (stepFrame === 1 ? 1 : 3) : (whistling ? 16 : 0);

  return (
    <div style={{
      position: "relative",
      width: 32,
      height: 32,
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "center",
      pointerEvents: "none",
      overflow: "visible",
    }}>
      <PixelSprite
        sheet={sheet}
        sx={col * 32}
        sy={row * 32}
        sw={32}
        sh={32}
        width={48}
        height={48}
        style={{
          marginBottom: -4,
          filter: "drop-shadow(0 2px 2px rgba(0,0,0,0.45))",
        }}
      />
      {whistling && (
        <span style={{
          position: "absolute",
          top: -14,
          right: -2,
          fontSize: 11,
          color: "#f8d878",
          fontFamily: "'Micro 5', monospace",
          textShadow: "1px 1px 0 #000",
          animation: "dialogBlink 0.7s step-end infinite",
        }}>♪</span>
      )}
    </div>
  );
}
