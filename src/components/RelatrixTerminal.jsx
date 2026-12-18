import React from 'react';
import { TILE } from '../engine/constants';
import PixelSprite from './sprites/PixelSprite';

/**
 * RelatrixTerminal — Handcrafted bio-containment pod & crystal shrine in The Lab.
 */
export default function RelatrixTerminal({ station, isNear }) {
  const active = isNear;
  const zIdx = station.row * 10;

  return (
    <div
      style={{
        position: "absolute",
        left: station.col * TILE - 4,
        top: (station.row - 1) * TILE + 6,
        width: 40,
        height: 58,
        zIndex: zIdx,
        cursor: "pointer",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        filter: active
          ? "brightness(1.15) drop-shadow(0 0 6px #f06292)"
          : "drop-shadow(0 3px 0 rgba(0,0,0,0.45))",
      }}
    >
      <PixelSprite name="labBioPod" scale={1.2} />
      <div style={{ position: "absolute", right: -4, bottom: 0 }}>
        <PixelSprite name="crystalPurple" scale={0.75} />
      </div>
    </div>
  );
}
