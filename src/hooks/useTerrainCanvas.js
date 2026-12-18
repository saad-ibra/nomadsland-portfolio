import { useRef, useEffect } from "react";
import { MAP, MAP_COLS, MAP_ROWS } from "../data/village";
import { TILE } from "../engine/constants";
import { loadImages } from "../engine/assetLoader";
import { SHEETS } from "../engine/spriteAtlas";

function hash(r, c) {
  return (((r * 73856093) ^ (c * 19349663)) >>> 0);
}

function tileAt(r, c) {
  if (r < 0 || r >= MAP_ROWS || c < 0 || c >= MAP_COLS) return 4;
  return MAP[r][c];
}

function isLand(r, c) {
  const t = tileAt(r, c);
  return t !== 4 && t !== 10 && t !== 11;
}

function isPathConnected(r, c) {
  const t = tileAt(r, c);
  return t === 1 || t === 9 || t === 10 || t === 11;
}

function isDryZone(r, c) {
  const distToLab = Math.hypot(r - 17, c - 29);
  return distToLab <= 4.6;
}

/**
 * Draws an 8x8 pixel quadrant (scaled 2x -> 16x16 on 32px tile canvas) from a 16x16 tile grid sheet.
 */
function blit8(ctx, img, sx16, sy16, qx, qy, dx, dy) {
  ctx.drawImage(
    img,
    sx16 * 16 + qx * 8,
    sy16 * 16 + qy * 8,
    8,
    8,
    dx,
    dy,
    16,
    16
  );
}

function drawTile16(ctx, img, sx16, sy16, dx, dy) {
  ctx.drawImage(img, sx16 * 16, sy16 * 16, 16, 16, dx, dy, TILE, TILE);
}

/**
 * Pre-bakes the village ground terrain onto two <canvas> elements:
 * 1. waterCanvas: Animated 2-frame classic Zelda ocean tiles + wooden docks (zIndex=-10)
 * 2. landCanvas: Autotiled coastlines, lush grass, wildflowers, sandy Lab clearing,
 *    dirt paths, rocky cliffs, and stone stairs (zIndex=0)
 */
export function useTerrainCanvas() {
  const waterCanvasRef = useRef(null);
  const landCanvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let animTimer = null;

    const wCanvas = waterCanvasRef.current;
    const lCanvas = landCanvasRef.current;
    if (!wCanvas || !lCanvas) return;

    wCanvas.width = MAP_COLS * TILE;
    wCanvas.height = MAP_ROWS * TILE;
    lCanvas.width = MAP_COLS * TILE;
    lCanvas.height = MAP_ROWS * TILE;

    const wCtx = wCanvas.getContext("2d");
    const lCtx = lCanvas.getContext("2d");
    wCtx.imageSmoothingEnabled = false;
    lCtx.imageSmoothingEnabled = false;

    loadImages([
      SHEETS.punyOverworld.src,
      SHEETS.overworldZelda.src,
      SHEETS.natureProps.src,
    ]).then(([po, ow, np]) => {
      if (cancelled) return;

      // Pre-render 2 water animation frames onto offscreen canvases for zero-cost swapping
      const waterFrames = [0, 1].map((frameIdx) => {
        const off = document.createElement("canvas");
        off.width = MAP_COLS * TILE;
        off.height = MAP_ROWS * TILE;
        const ctx = off.getContext("2d");
        ctx.imageSmoothingEnabled = false;

        // PunyWorld water animation frames sit at row offsets 10..12 (frame 0) and 13..15 (frame 1)
        const baseRow = frameIdx === 0 ? 10 : 13;

        for (let r = 0; r < MAP_ROWS; r++) {
          for (let c = 0; c < MAP_COLS; c++) {
            const tile = MAP[r][c];
            const h = hash(r, c);
            const x = c * TILE;
            const y = r * TILE;

            if (tile === 10) continue; // Bridges rendered in DOM for boat z-sorting

            if (tile === 4 || tile === 11) {
              // Animated water base + shoreline 8x8 quadrant autotiling
              for (let qy = 0; qy < 2; qy++) {
                for (let qx = 0; qx < 2; qx++) {
                  const dr = qy === 0 ? -1 : 1;
                  const dc = qx === 0 ? -1 : 1;
                  const v = isLand(r + dr, c);
                  const hz = isLand(r, c + dc);
                  const dg = isLand(r + dr, c + dc);

                  let sx = 8;
                  let sy = baseRow + 1;

                  if (!v && !hz && !dg) {
                    sx = 8;
                    sy = baseRow + 1;
                  } else if (v && hz) {
                    sx = qx === 0 ? 7 : 9;
                    sy = qy === 0 ? baseRow : baseRow + 2;
                  } else if (v && !hz) {
                    sx = 8;
                    sy = qy === 0 ? baseRow : baseRow + 2;
                  } else if (!v && hz) {
                    sx = qx === 0 ? 7 : 9;
                    sy = baseRow + 1;
                  } else {
                    sx = qx === 0 ? 10 : 11;
                    sy = qy === 0 ? baseRow : baseRow + 1;
                  }
                  blit8(ctx, po, sx, sy, qx, qy, x + qx * 16, y + qy * 16);
                }
              }

              // Occasional lilypads / sea ripples in deep water far from docks
              if (tile === 4 && h % 29 === 0 && !isLand(r - 1, c) && !isLand(r + 1, c) && !isLand(r, c - 1) && !isLand(r, c + 1)) {
                const lilyCol = 2 + (h % 3);
                drawTile16(ctx, ow, lilyCol, 0, x, y);
              }

              // Wooden Dock (11)
              if (tile === 11) {
                const isBot = tileAt(r + 1, c) === 4;
                const dc = 22 + (c % 2);
                const dr = isBot ? 29 : 27;
                drawTile16(ctx, po, dc, dr, x, y);
              }
            }
          }
        }
        return off;
      });

      // Paint initial water frame + animate ocean every 650ms
      wCtx.drawImage(waterFrames[0], 0, 0);
      let curFrame = 0;
      animTimer = setInterval(() => {
        curFrame = 1 - curFrame;
        wCtx.clearRect(0, 0, wCanvas.width, wCanvas.height);
        wCtx.drawImage(waterFrames[curFrame], 0, 0);
      }, 650);

      // Paint static handcrafted land canvas
      const grassVariants = [
        [0, 0], [1, 0], [2, 0],
        [0, 1], [1, 1], [2, 1],
        [0, 2], [1, 2], [2, 2],
      ];
      const flowerRects = [
        [96, 0],   // white blossom cluster
        [112, 16], // gold & white flowers
        [128, 32], // twin blossoms
        [144, 16], // sprouting buds
      ];

      for (let r = 0; r < MAP_ROWS; r++) {
        for (let c = 0; c < MAP_COLS; c++) {
          const tile = MAP[r][c];
          if (tile === 4 || tile === 10 || tile === 11) continue;

          const h = hash(r, c);
          const x = c * TILE;
          const y = r * TILE;

          // Base grass tile with organic tufts
          const [gx, gy] = h % 3 === 0 ? grassVariants[h % grassVariants.length] : [0, 0];
          drawTile16(lCtx, po, gx, gy, x, y);

          // Autotiled sandy clearing around The Lab
          if (isDryZone(r, c) && tile !== 8 && tile !== 9) {
            for (let qy = 0; qy < 2; qy++) {
              for (let qx = 0; qx < 2; qx++) {
                const dr = qy === 0 ? -1 : 1;
                const dc = qx === 0 ? -1 : 1;
                const v = isDryZone(r + dr, c);
                const hz = isDryZone(r, c + dc);
                let sx = 13;
                let sy = 1;
                if (v && hz) {
                  sx = 13;
                  sy = 1;
                } else if (!v && !hz) {
                  sx = qx === 0 ? 10 : 12;
                  sy = qy === 0 ? 0 : 2;
                } else if (!v && hz) {
                  sx = 11;
                  sy = qy === 0 ? 0 : 2;
                } else {
                  sx = qx === 0 ? 10 : 12;
                  sy = 1;
                }
                blit8(lCtx, po, sx, sy, qx, qy, x + qx * 16, y + qy * 16);
              }
            }
          }

          // Dirt path (1) — 8x8 quadrant autotile with rounded grass edges
          if (tile === 1) {
            for (let qy = 0; qy < 2; qy++) {
              for (let qx = 0; qx < 2; qx++) {
                const dr = qy === 0 ? -1 : 1;
                const dc = qx === 0 ? -1 : 1;
                const v = isPathConnected(r + dr, c);
                const hz = isPathConnected(r, c + dc);
                let sx = 8;
                let sy = 1;
                if (v && hz) {
                  sx = 8;
                  sy = 1;
                } else if (!v && !hz) {
                  sx = qx === 0 ? 4 : 6;
                  sy = qy === 0 ? 0 : 2;
                } else if (!v && hz) {
                  sx = 5;
                  sy = qy === 0 ? 0 : 2;
                } else {
                  sx = qx === 0 ? 4 : 6;
                  sy = 1;
                }
                blit8(lCtx, po, sx, sy, qx, qy, x + qx * 16, y + qy * 16);
              }
            }
          } else if (tile === 6) {
            // Handcrafted wildflowers from nature_props
            const [fx, fy] = flowerRects[h % flowerRects.length];
            lCtx.drawImage(np, fx, fy, 16, 16, x, y, TILE, TILE);
          } else if (tile === 8) {
            // Mossy stone cliff face
            const cUp = tileAt(r - 1, c) === 8 || tileAt(r - 1, c) === 9;
            const cDn = tileAt(r + 1, c) === 8 || tileAt(r + 1, c) === 9;
            const cLf = tileAt(r, c - 1) === 8 || tileAt(r, c - 1) === 9;
            const cRt = tileAt(r, c + 1) === 8 || tileAt(r, c + 1) === 9;

            let cc = 1;
            let cr = 6;
            if (!cUp && cDn) {
              // Top corners of cliff ring
              cc = !cLf ? 0 : !cRt ? 2 : 1;
              cr = 4;
            } else if (cUp && cDn) {
              cc = !cLf ? 0 : 2;
              cr = 5;
            } else {
              // North cliff drop wall (row 21) or south edge (row 29)
              cc = !cLf ? 0 : !cRt ? 2 : 1;
              cr = 6;
            }
            drawTile16(lCtx, po, cc, cr, x, y);
          } else if (tile === 9) {
            // Carved stone stairs into cliff
            drawTile16(lCtx, po, 4, 6, x, y);
          }
        }
      }
    }).catch((err) => {
      console.error("Failed to load village terrain tilesets:", err);
    });

    return () => {
      cancelled = true;
      if (animTimer) clearInterval(animTimer);
    };
  }, []);

  return { waterCanvasRef, landCanvasRef };
}
