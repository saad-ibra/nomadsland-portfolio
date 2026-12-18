import React, { useRef, useLayoutEffect, memo } from "react";
import { TILE } from "../../engine/constants";
import { loadImages, getCachedImagesSync } from "../../engine/assetLoader";

/**
 * Autotiles RPG room border & wainscot walls using inner_zelda.png trim (cols 1..3, rows 0..2)
 * and buildings_rpg.png warm wooden wainscoting (cols 5..6, row 20) — zero studded bars.
 */
export function paintZeldaWall(ctx, inner, br, { r, c, map, cols, rows, wallCode = 2 }) {
  const below = map[r + 1]?.[c];
  const above = map[r - 1]?.[c];
  const left = map[r]?.[c - 1];
  const right = map[r]?.[c + 1];

  const isFloor = (v) => v !== undefined && v !== 0 && v !== wallCode;

  if (isFloor(below)) {
    const wc = c % 2 === 0 ? 5 : 6;
    ctx.drawImage(br, wc * 16, 20 * 16, 16, 16, c * TILE, r * TILE, TILE, TILE);
    return;
  }

  let sx = 2;
  let sy = 1;

  if (r === 0 && (c === 0 || isFloor(map[r + 1]?.[c + 1]))) {
    sx = 1; sy = 0;
  } else if (r === 0 && (c === cols - 1 || isFloor(map[r + 1]?.[c - 1]))) {
    sx = 3; sy = 0;
  } else if (isFloor(above)) {
    if (!left || left === 0 || isFloor(map[r - 1]?.[c + 1]) && left === wallCode && c === 0) sx = 1;
    else if (!right || right === 0 || c === cols - 1) sx = 3;
    else sx = 2;
    sy = 2;
  } else if (isFloor(right) && (!left || left === 0 || c === 0)) {
    sx = 1; sy = 1;
  } else if (isFloor(left) && (!right || right === 0 || c === cols - 1)) {
    sx = 3; sy = 1;
  } else if (c === 0 && (r === rows - 1 || isFloor(map[r - 1]?.[c + 1]))) {
    sx = 1; sy = 2;
  } else if (c === cols - 1 && (r === rows - 1 || isFloor(map[r - 1]?.[c - 1]))) {
    sx = 3; sy = 2;
  }

  ctx.drawImage(inner, sx * 16, sy * 16, 16, 16, c * TILE, r * TILE, TILE, TILE);
}

/**
 * Shared <canvas> tilemap renderer for interior rooms.
 * Draws synchronously in useLayoutEffect whenever sheets are already preloaded,
 * eliminating blank-canvas flashes on scene mount.
 */
function InteriorTilemapCanvasInner({ map, cols, rows, sheets, paintTile, paintOverlay }) {
  const canvasRef = useRef(null);

  useLayoutEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = cols * TILE;
    canvas.height = rows * TILE;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const renderTiles = (imgs) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tile = map[r]?.[c] ?? 0;
          paintTile(ctx, imgs, { r, c, tile, x: c * TILE, y: r * TILE, map, cols, rows });
        }
      }
      if (paintOverlay) {
        paintOverlay(ctx, imgs, { map, cols, rows });
      }
    };

    const cached = getCachedImagesSync(sheets);
    if (cached) {
      renderTiles(cached);
      return;
    }

    loadImages(sheets).then((imgs) => {
      if (!cancelled) renderTiles(imgs);
    }).catch((err) => {
      console.error("Failed to load interior tilesets:", err);
    });

    return () => {
      cancelled = true;
    };
  }, [map, cols, rows, sheets, paintTile, paintOverlay]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: cols * TILE,
        height: rows * TILE,
        pointerEvents: "none",
        zIndex: 0,
        imageRendering: "pixelated",
      }}
    />
  );
}

export const InteriorTilemapCanvas = memo(InteriorTilemapCanvasInner);
export default InteriorTilemapCanvas;
