import React from "react";
import PixelSprite from "./PixelSprite";

const ZELDA_DIR_ROW = {
  down: 0,
  right: 1,
  up: 2,
  left: 3,
};

const LAB_DIR_SY = {
  down: 16,
  right: 64,
  left: 112,
  up: 160,
};

/**
 * NPC Saad sprite matching PlayerSprite 1:1 scale (32x56px) with natural baked
 * stepped pixel shadow (no synthetic circular CSS ellipse).
 */
export default function SaadSprite({ direction = "down", stepping = false, variant = "casual" }) {
  if (variant === "lab") {
    const sx = stepping ? 144 : 112;
    const sy = LAB_DIR_SY[direction] ?? 16;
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
          sheet="labNpcs"
          sx={sx}
          sy={sy}
          sw={16}
          sh={32}
          width={26}
          height={52}
          style={{ position: "relative", zIndex: 1 }}
        />
      </div>
    );
  }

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
