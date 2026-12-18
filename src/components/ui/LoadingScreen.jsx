"use client";
import React, { useState, useEffect, memo } from "react";
import PixelSprite from "../sprites/PixelSprite";
import { rpgFrameStyle } from "./DialogueBox";

/**
 * Handcrafted retro Zelda-inspired loading card using sprite-sheet adventurer walk cycle
 * and authentic 9-slice RPG UI framing.
 */
export default function LoadingScreenWrapper({ ready, onDone }) {
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    if (ready && !fadeOut) {
      const t = setTimeout(() => setFadeOut(true), 300);
      return () => clearTimeout(t);
    }
  }, [ready, fadeOut]);

  useEffect(() => {
    if (fadeOut) {
      const t = setTimeout(() => onDone?.(), 450);
      return () => clearTimeout(t);
    }
  }, [fadeOut, onDone]);

  return <LoadingScreen fadeOut={fadeOut} />;
}

const LoadingScreen = memo(function LoadingScreen({ fadeOut }) {
  const [dots, setDots] = useState(0);
  const [walkStep, setWalkStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setDots((d) => (d + 1) % 4);
      setWalkStep((s) => (s + 1) % 4);
    }, 220);
    return () => clearInterval(id);
  }, []);

  const walkCol = [0, 1, 2, 3][walkStep];

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "#121a12",
        fontFamily: "'Micro 5', monospace",
        opacity: fadeOut ? 0 : 1,
        transition: "opacity 0.35s steps(4)",
        pointerEvents: fadeOut ? "none" : "auto",
        imageRendering: "pixelated",
      }}
    >
      <div
        style={{
          ...rpgFrameStyle("/assets/ui/nine_path_panel.png", 6, 12),
          width: 310,
          maxWidth: "88vw",
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
          boxShadow: "0 8px 0 rgba(0,0,0,0.65)",
        }}
      >
        {/* Walking hero & companion sprite showcase */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            padding: "8px 18px",
            background: "#2d4c24",
            border: "2px solid #1a2c14",
            boxShadow: "inset 0 2px 0 #487038",
          }}
        >
          <PixelSprite sheet="archerGreen" sx={walkCol * 32} sy={2 * 32} sw={32} sh={32} width={48} height={48} />
          <PixelSprite sheet="heroZelda" sx={walkCol * 16} sy={32 + 4} sw={16} sh={24} scale={1.75} />
          <PixelSprite name="crystalCyan" scale={1.25} />
        </div>

        <div
          style={{
            fontSize: 22,
            color: "#3a2210",
            letterSpacing: "1px",
            textShadow: "1px 1px 0 #f8e4a8",
            textAlign: "center",
          }}
        >
          NOMAD&apos;S LAND
        </div>

        <div
          style={{
            fontSize: 13,
            color: "#4a2c14",
            letterSpacing: "0.5px",
            textAlign: "center",
          }}
        >
          SAAD IBRA&apos;S PIXEL ARCHIPELAGO
        </div>

        <div
          style={{
            ...rpgFrameStyle("/assets/ui/dialog_wood.png", 8, 6),
            padding: "4px 14px",
            fontSize: 12,
            color: "#ffe8a0",
            letterSpacing: "1px",
            minWidth: 164,
            textAlign: "center",
          }}
        >
          LOADING WORLD{".".repeat(dots)}
        </div>
      </div>
    </div>
  );
});
