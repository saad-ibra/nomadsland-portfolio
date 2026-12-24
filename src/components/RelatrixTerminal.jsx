import React from 'react';
import { TILE } from '../engine/constants';

/**
 * RelatrixTerminal — Chunky 2x pixel-art oak pedestal & crystal shrine
 * (18x20 pixel grid rendered at 36x40 world px to match player/NPC/tree pixel density).
 */
export default function RelatrixTerminal({ station, isNear }) {
  const active = isNear;
  const zIdx = station.row * 10;

  return (
    <div
      style={{
        position: "absolute",
        left: station.col * TILE - 3,
        top: station.row * TILE - 18,
        width: 38,
        height: 50,
        zIndex: zIdx,
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
        filter: active
          ? "brightness(1.14) drop-shadow(0 0 8px rgba(240, 154, 198, 0.75))"
          : "drop-shadow(0 3px 0 rgba(0,0,0,0.45))",
      }}
    >
      <div
        style={{
          fontSize: 8,
          fontFamily: "'Micro 5', monospace",
          color: "#f6d4e8",
          background: "#261816",
          border: `1px solid ${active ? "#f09ac6" : "#6e4736"}`,
          padding: "0 3px",
          marginBottom: 1,
          whiteSpace: "nowrap",
        }}
      >
        RELATRIX
      </div>
      <svg
        width="36"
        height="40"
        viewBox="0 0 18 20"
        shapeRendering="crispEdges"
        style={{ display: "block", imageRendering: "pixelated" }}
        aria-hidden="true"
      >
        {/* Chunky pixel prism crystal */}
        <rect x="7" y="1" width="4" height="7" fill="#180e16" />
        <rect x="6" y="2" width="6" height="5" fill="#180e16" />
        <rect x="8" y="2" width="2" height="5" fill="#e87cb8" />
        <rect x="7" y="3" width="4" height="3" fill="#d45fa0" />
        <rect x="7" y="3" width="1" height="2" fill="#ffd9ec" />
        <rect x="9" y="4" width="1" height="2" fill="#9c3f74" />

        {/* Brass cradle */}
        <rect x="5" y="8" width="8" height="2" fill="#180e08" />
        <rect x="6" y="8" width="6" height="1" fill="#e6be62" />

        {/* Chunky oak pedestal */}
        <rect x="3" y="10" width="12" height="9" fill="#180e08" />
        <rect x="4" y="10" width="10" height="2" fill="#9e663b" />
        <rect x="4" y="10" width="10" height="1" fill="#cc925c" />
        <rect x="4" y="12" width="10" height="5" fill="#59351c" />
        <rect x="5" y="13" width="8" height="3" fill="#2e1b10" />
        {/* 3-node pixel graph emblem */}
        <rect x="6" y="13" width="1" height="1" fill="#ffe078" />
        <rect x="11" y="13" width="1" height="1" fill="#ea88be" />
        <rect x="8" y="15" width="2" height="1" fill="#7ff2d0" />

        {/* Base plinth */}
        <rect x="2" y="17" width="14" height="3" fill="#180e08" />
        <rect x="3" y="18" width="12" height="1" fill="#7a4c2a" />
      </svg>
    </div>
  );
}
