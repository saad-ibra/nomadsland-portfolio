import { useRef, useLayoutEffect } from "react";
import { MAP, MAP_COLS, MAP_ROWS } from "../data/village";
import { TILE } from "../engine/constants";
import { loadImages, getCachedImagesSync } from "../engine/assetLoader";
import { SHEETS } from "../engine/spriteAtlas";

const TERRAIN_SHEETS = [
  SHEETS.punyOverworld.src,
  SHEETS.overworldZelda.src,
  SHEETS.natureProps.src,
];

let terrainCache = null;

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

function buildTerrainCanvases([po, ow, np]) {
  const waterFrames = [0, 1].map((frameIdx) => {
    const off = document.createElement("canvas");
    off.width = MAP_COLS * TILE;
    off.height = MAP_ROWS * TILE;
    const ctx = off.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const baseRow = frameIdx === 0 ? 10 : 13;

    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        const tile = MAP[r][c];
        const h = hash(r, c);
        const x = c * TILE;
        const y = r * TILE;

        if (tile === 10) continue;

        if (tile === 4 || tile === 11) {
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

          if (tile === 4 && h % 29 === 0 && !isLand(r - 1, c) && !isLand(r + 1, c) && !isLand(r, c - 1) && !isLand(r, c + 1)) {
            const lilyCol = 2 + (h % 3);
            drawTile16(ctx, ow, lilyCol, 0, x, y);
          }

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

  const landCanvas = document.createElement("canvas");
  landCanvas.width = MAP_COLS * TILE;
  landCanvas.height = MAP_ROWS * TILE;
  const lCtx = landCanvas.getContext("2d");
  lCtx.imageSmoothingEnabled = false;

  const grassVariants = [
    [0, 0], [1, 0], [2, 0],
    [0, 1], [1, 1], [2, 1],
    [0, 2], [1, 2], [2, 2],
  ];
  const flowerRects = [
    [96, 0],
    [112, 16],
    [128, 32],
    [144, 16],
  ];

  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      const tile = MAP[r][c];
      if (tile === 4 || tile === 10 || tile === 11) continue;

      const h = hash(r, c);
      const x = c * TILE;
      const y = r * TILE;

      const [gx, gy] = h % 3 === 0 ? grassVariants[h % grassVariants.length] : [0, 0];
      drawTile16(lCtx, po, gx, gy, x, y);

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
        const [fx, fy] = flowerRects[h % flowerRects.length];
        lCtx.drawImage(np, fx, fy, 16, 16, x, y, TILE, TILE);
      } else if (tile === 8) {
        const cUp = tileAt(r - 1, c) === 8 || tileAt(r - 1, c) === 9;
        const cDn = tileAt(r + 1, c) === 8 || tileAt(r + 1, c) === 9;
        const cLf = tileAt(r, c - 1) === 8 || tileAt(r, c - 1) === 9;
        const cRt = tileAt(r, c + 1) === 8 || tileAt(r, c + 1) === 9;

        let cc = 1;
        let cr = 6;
        if (!cUp && cDn) {
          cc = !cLf ? 0 : !cRt ? 2 : 1;
          cr = 4;
        } else if (cUp && cDn) {
          cc = !cLf ? 0 : 2;
          cr = 5;
        } else {
          cc = !cLf ? 0 : !cRt ? 2 : 1;
          cr = 6;
        }
        drawTile16(lCtx, po, cc, cr, x, y);
      } else if (tile === 9) {
        drawTile16(lCtx, po, 4, 6, x, y);
      }
    }
  }

  return { waterFrames, landCanvas };
}

/**
 * Pre-bakes the village water & land terrain offscreen canvases once during startup loading.
 */
export async function prebakeVillageTerrain() {
  if (terrainCache) return terrainCache;
  const syncImgs = getCachedImagesSync(TERRAIN_SHEETS);
  const imgs = syncImgs || (await loadImages(TERRAIN_SHEETS));
  terrainCache = buildTerrainCanvases(imgs);
  return terrainCache;
}

/**
 * Attaches pre-baked village water & land canvases synchronously via useLayoutEffect.
 */
export function useTerrainCanvas() {
  const waterCanvasRef = useRef(null);
  const landCanvasRef = useRef(null);

  useLayoutEffect(() => {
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

    const mountTerrain = (terrain) => {
      if (cancelled) return;
      lCtx.drawImage(terrain.landCanvas, 0, 0);
      wCtx.drawImage(terrain.waterFrames[0], 0, 0);

      let curFrame = 0;
      animTimer = setInterval(() => {
        curFrame = 1 - curFrame;
        wCtx.clearRect(0, 0, wCanvas.width, wCanvas.height);
        wCtx.drawImage(terrain.waterFrames[curFrame], 0, 0);
      }, 650);
    };

    if (terrainCache) {
      mountTerrain(terrainCache);
    } else {
      const syncImgs = getCachedImagesSync(TERRAIN_SHEETS);
      if (syncImgs) {
        terrainCache = buildTerrainCanvases(syncImgs);
        mountTerrain(terrainCache);
      } else {
        loadImages(TERRAIN_SHEETS).then((imgs) => {
          if (!cancelled) {
            terrainCache = buildTerrainCanvases(imgs);
            mountTerrain(terrainCache);
          }
        }).catch((err) => {
          console.error("Failed to load village terrain tilesets:", err);
        });
      }
    }

    return () => {
      cancelled = true;
      if (animTimer) clearInterval(animTimer);
    };
  }, []);

  return { waterCanvasRef, landCanvasRef };
}
