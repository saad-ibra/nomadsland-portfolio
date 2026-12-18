import React from "react";
import PixelSprite from "./PixelSprite";

const ZELDA_DIR_ROW = {
  down: 0,
  right: 1,
  up: 2,
  left: 3,
};

/**
 * Unified NPC Saad sprite (32x56px @ 2x) matching across Home, Village, Library,
 * Lab, Newsroom, and Music Room.
 */
export default function SaadSprite({ direction = "down", stepping = false }) {
  const row = ZELDA_DIR_ROW[direction] ?? 0;
  const col = stepping ? 1 : 0;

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
        sheet="heroZelda"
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
    </div>
  );
}
