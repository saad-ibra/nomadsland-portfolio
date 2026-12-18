import { useRef, useLayoutEffect } from "react";
import { MAP, MAP_COLS, MAP_ROWS } from "../data/village";
import { TILE } from "../engine/constants";
import { loadImages, getCachedImagesSync } from "../engine/assetLoader";
import { SHEETS } from "../engine/spriteAtlas";

const TERRAIN_SHEETS = [
  SHEETS.punyOverworld.src,
  SHEETS.overworldZelda.src,
  SHEETS.natureProps.src,
  SHEETS.dockPier.src,
  SHEETS.miniDockL.src,
  SHEETS.miniDockR.src,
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

function isSolidShoreNeighbor(r, c) {
  const t = tileAt(r, c);
  return t !== 4 && t !== 10;
}

function isPathConnected(r, c) {
  const t = tileAt(r, c);
  return t === 1 || t === 9 || t === 10 || t === 11;
}

function isDryZone(r, c) {
  const distToLab = Math.hypot(r - 17, c - 28);
  return distToLab <= 4.6;
}

function distToAnyLand(r, c) {
  for (let d = 1; d <= 3; d++) {
    for (let dr = -d; dr <= d; dr++) {
      for (let dc = -d; dc <= d; dc++) {
        if (Math.abs(dr) + Math.abs(dc) <= d && isSolidShoreNeighbor(r + dr, c + dc)) {
          return d;
        }
      }
    }
  }
  return 4;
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

function buildTerrainCanvases([po, ow, np, dockImg, miniDockL, miniDockR]) {
  // Coastal water frames render everywhere except grass/land interiors (including under bridges & dock
  // so water connects seamlessly beneath bridge railings and harbor pier pilings with zero flat cutouts).
  const waterFrames = [0, 1].map((frameIdx) => {
    const off = document.createElement("canvas");
    off.width = MAP_COLS * TILE;
    off.height = MAP_ROWS * TILE;
    const ctx = off.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    for (let r = 0; r < MAP_ROWS; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        const tile = MAP[r][c];
        const h = hash(r, c);
        const x = c * TILE;
        const y = r * TILE;

        if (tile === 4 || tile === 10 || tile === 11) {
          const depth = distToAnyLand(r, c);

          for (let qy = 0; qy < 2; qy++) {
            for (let qx = 0; qx < 2; qx++) {
              const dr = qy === 0 ? -1 : 1;
              const dc = qx === 0 ? -1 : 1;
              const v = isLand(r + dr, c);
              const hz = isLand(r, c + dc);
              const dg = isLand(r + dr, c + dc);

              let sx = 8;
              let sy = 11;

              if (!v && !hz && !dg) {
                if (depth >= 4) {
                  sx = 18;
                  sy = frameIdx === 0 ? 11 : 14;
                } else if (depth === 3) {
                  sx = 18;
                  sy = 11;
                } else {
                  sx = 8;
                  sy = frameIdx === 0 ? 11 : 14;
                }
              } else if (v && hz) {
                sx = qx === 0 ? 7 : 9;
                sy = qy === 0 ? 10 : 12;
              } else if (v && !hz) {
                sx = 8;
                sy = qy === 0 ? 10 : 12;
              } else if (!v && hz) {
                sx = qx === 0 ? 7 : 9;
                sy = 11;
              } else {
                sx = qx === 0 ? 10 : 11;
                sy = qy === 0 ? 10 : 11;
              }
              blit8(ctx, po, sx, sy, qx, qy, x + qx * 16, y + qy * 16);
            }
          }

          if (tile === 4 && depth >= 2 && (h % 11 === (frameIdx === 0 ? 0 : 3))) {
            ctx.fillStyle = depth >= 3 ? "rgba(160, 232, 255, 0.36)" : "rgba(210, 248, 255, 0.42)";
            const wx = x + 6 + (h % 12);
            const wy = y + 10 + ((h >> 4) % 10);
            ctx.fillRect(wx, wy, 8, 2);
            ctx.fillRect(wx + 2, wy + 2, 4, 2);
          }

          if (tile === 4 && depth >= 3 && h % 43 === 0) {
            drawTile16(ctx, ow, 4, 0, x, y);
          }
        }
      }
    }
    return off;
  });

  // Land canvas holds grass, paths, cliffs, stairs, and the unified harbor pier structure.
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

  let dockMinC = Infinity;
  let dockMinR = Infinity;

  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      const tile = MAP[r][c];
      const h = hash(r, c);
      const x = c * TILE;
      const y = r * TILE;

      if (tile === 11) {
        const isMainDock = tileAt(r, c - 1) === 11 || tileAt(r, c + 1) === 11 || tileAt(r - 1, c) === 11 || tileAt(r + 1, c) === 11;
        if (isMainDock) {
          if (c < dockMinC) dockMinC = c;
          if (r < dockMinR) dockMinR = r;
        } else {
          // Single-tile coastal mini dock jetty oriented cleanly from adjacent island shore
          const shoreOnRight = isLand(r, c + 1);
          lCtx.drawImage(shoreOnRight ? miniDockL : miniDockR, x, y);
        }
        continue;
      }
      if (tile === 4 || tile === 10) continue;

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
        const patch = h % 3;
        if (patch === 0) {
          lCtx.drawImage(np, 128, 32, 16, 16, x + 2, y + 4, 16, 16);
          lCtx.drawImage(np, 112, 16, 16, 16, x + 14, y + 12, 16, 16);
        } else if (patch === 1) {
          lCtx.drawImage(np, 112, 16, 16, 16, x + 4, y + 6, 16, 16);
          lCtx.drawImage(np, 144, 16, 16, 16, x + 14, y + 4, 16, 16);
        } else {
          lCtx.drawImage(np, 128, 32, 16, 16, x + 10, y + 10, 16, 16);
          lCtx.drawImage(np, 144, 16, 16, 16, x + 2, y + 12, 16, 16);
        }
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
        // Paint underlying dirt path before drawing stone stairs so path connects seamlessly top-to-bottom
        drawTile16(lCtx, po, 8, 1, x, y);
        drawTile16(lCtx, po, 4, 6, x, y);
      }
    }
  }

  // Draw unified handcrafted wooden harbor pier cleanly overlapping the narrow single-tile causeway
  if (dockMinC < Infinity && dockMinR < Infinity) {
    lCtx.fillStyle = "#4d3018";
    lCtx.fillRect((dockMinC + 1) * TILE, dockMinR * TILE - 4, TILE, 8);
    lCtx.fillStyle = "#8a5a32";
    lCtx.fillRect((dockMinC + 1) * TILE + 2, dockMinR * TILE - 3, TILE - 4, 6);
    lCtx.drawImage(dockImg, dockMinC * TILE, dockMinR * TILE - 3);
  }

  return { waterFrames, landCanvas };
}

export async function prebakeVillageTerrain() {
  if (terrainCache) return terrainCache;
  const syncImgs = getCachedImagesSync(TERRAIN_SHEETS);
  const imgs = syncImgs || (await loadImages(TERRAIN_SHEETS));
  terrainCache = buildTerrainCanvases(imgs);
  return terrainCache;
}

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
      }, 700);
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
