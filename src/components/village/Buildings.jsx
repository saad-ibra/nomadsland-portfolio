import React, { useState, useLayoutEffect, useRef, memo } from "react";
import { TILE } from "../../engine/constants";
import { loadImages, getCachedImagesSync } from "../../engine/assetLoader";
import { SHEETS } from "../../engine/spriteAtlas";
import PixelSprite from "../sprites/PixelSprite";

const HOME_SHEETS = [SHEETS.overworldZelda.src, SHEETS.indoorsRpg.src];

const EXT_BUILDING_SHEETS = {
  library: "extLibrary",
  newsroom: "extNewsroom",
  musicroom: "extMusicroom",
  lab: "extLab",
};

let homeCanvasCache = null;

function paintHomeSprite([ow, ir]) {
  const off = document.createElement("canvas");
  off.width = 80;
  off.height = 80;
  const ctx = off.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ow, 6 * 16, 0, 5 * 16, 5 * 16, 0, 0, 80, 80);
  ctx.drawImage(ir, 16 * 16, 2 * 16, 32, 32, 2, 62, 16, 16);
  ctx.drawImage(ir, 18 * 16, 2 * 16, 32, 32, 62, 62, 16, 16);
  return off;
}

const HomeCanvas = memo(function HomeCanvas() {
  const canvasRef = useRef(null);

  useLayoutEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = 80;
    canvas.height = 80;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const draw = (imgs) => {
      if (!homeCanvasCache) homeCanvasCache = paintHomeSprite(imgs);
      ctx.clearRect(0, 0, 80, 80);
      ctx.drawImage(homeCanvasCache, 0, 0);
    };

    const sync = getCachedImagesSync(HOME_SHEETS);
    if (sync) {
      draw(sync);
      return;
    }

    loadImages(HOME_SHEETS).then((imgs) => {
      if (!cancelled) draw(imgs);
    }).catch((err) => {
      console.error("Home building sprite load error:", err);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: 160,
        height: 160,
        display: "block",
        imageRendering: "pixelated",
      }}
    />
  );
});

export function Building({ shop, isNear, isNight = false }) {
  const [hovered, setHovered] = useState(false);
  if (shop.id === "dock") return null;

  const active = isNear || hovered;
  const left = (shop.col - 2) * TILE;
  const top = (shop.row + 1) * TILE - 160;
  const extSheet = EXT_BUILDING_SHEETS[shop.id];
  const isLab = shop.id === "lab";

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "absolute",
        left,
        top,
        width: TILE * 5,
        height: 160,
        pointerEvents: "none",
        zIndex: shop.row * 10 + 5,
        filter: active
          ? "drop-shadow(0 0 6px rgba(255, 232, 140, 0.85))"
          : isNight
            ? "drop-shadow(0 3px 0 rgba(4, 8, 22, 0.65))"
            : "drop-shadow(0 3px 0 rgba(0, 0, 0, 0.35))",
      }}
    >
      {extSheet ? (
        <PixelSprite sheet={extSheet} sx={0} sy={0} sw={160} sh={160} width={160} height={160} />
      ) : (
        <HomeCanvas />
      )}
      {isNight && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 4,
            background: isLab
              ? "radial-gradient(circle 52px at 80px 144px, rgba(110, 240, 210, 0.42), transparent 72%), radial-gradient(circle 30px at 42px 124px, rgba(110, 240, 210, 0.34), transparent 70%), radial-gradient(circle 30px at 118px 124px, rgba(255, 204, 118, 0.30), transparent 70%)"
              : "radial-gradient(circle 56px at 80px 146px, rgba(255, 204, 112, 0.44), transparent 74%), radial-gradient(circle 32px at 42px 122px, rgba(255, 218, 136, 0.38), transparent 72%), radial-gradient(circle 32px at 118px 122px, rgba(255, 218, 136, 0.38), transparent 72%)",
            mixBlendMode: "screen",
          }}
        />
      )}
      {active && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: -14,
            transform: "translateX(-50%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        >
          <PixelSprite sheet="objectsZelda" sx={14 * 16} sy={0} sw={16} sh={16} scale={1.25} />
        </div>
      )}
    </div>
  );
}
