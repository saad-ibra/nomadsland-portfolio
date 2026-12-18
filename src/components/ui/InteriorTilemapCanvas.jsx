import React, { useRef, useLayoutEffect, memo } from "react";
import { TILE } from "../../engine/constants";
import { loadImages, getCachedImagesSync } from "../../engine/assetLoader";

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
