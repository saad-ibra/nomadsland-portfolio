import React, { useRef, useEffect, memo } from "react";
import { TILE } from "../../engine/constants";
import { loadImages } from "../../engine/assetLoader";

/**
 * Shared <canvas> tilemap renderer for interior rooms.
 * Loads required PNG tilesets and invokes `paintTile(ctx, imgs, { r, c, tile, x, y, map })`
 * with imageSmoothingEnabled = false for razor-sharp handcrafted 16-bit interiors.
 */
function InteriorTilemapCanvasInner({ map, cols, rows, sheets, paintTile, paintOverlay }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = cols * TILE;
    canvas.height = rows * TILE;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    loadImages(sheets).then((imgs) => {
      if (cancelled) return;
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
