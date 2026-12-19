import { useRef, useLayoutEffect } from "react";
import { MAP, MAP_COLS, MAP_ROWS, getTreeOffset, getLabBlightAtPixel } from "../data/village";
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

/**
 * Draw an integer-grid 2x pixel oval (2px blocks) on offscreen shadow canvases
 * so merged forest and water shadows stay razor-sharp in the 16-bit pixel style.
 */
function fillPixelEllipse(ctx, cx, cy, rx, ry) {
  for (let dy = -ry; dy <= ry; dy += 2) {
    const ny = (dy + 1) / ry;
    const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - ny * ny)) / 2) * 2;
    if (span > 0) {
      ctx.fillRect(cx - span, cy + dy, span * 2, 2);
    }
  }
}

/**
 * Grades flat raw tileset hues into a cohesive, vibrant 16-bit storybook palette:
 * - Water: crystalline tropical azure shallows -> deep cerulean ocean
 * - Meadow Grass: lush sunlit spring emerald greens (removes olive dullness)
 * - Trails & Dry Earth: warm sunlit golden sandstone
 */
function gradeWaterPalette(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (b > r + 25 && g > r + 15) {
      // Crystalline teal -> cerulean-sapphire ocean shift
      d[i] = Math.min(255, Math.round(r * 0.9 + 14));
      d[i + 1] = Math.min(255, Math.round(g * 0.92 + 12));
      d[i + 2] = Math.min(255, Math.round(b * 1.06 + 18));
    } else if (g > r && g >= b) {
      // Shore grass lip matching lush emerald land
      d[i] = Math.max(0, Math.round(r * 0.88));
      d[i + 1] = Math.min(255, Math.round(g * 1.04 + 6));
      d[i + 2] = Math.min(255, Math.round(b * 0.95 + 10));
    }
  }
  ctx.putImageData(img, 0, 0);
}

function gradeLandPalette(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (g > r + 18 && g > b + 20) {
      // Lush vibrant meadow emerald-green
      d[i] = Math.max(0, Math.round(r * 0.86));
      d[i + 1] = Math.min(255, Math.round(g * 1.05 + 6));
      d[i + 2] = Math.min(255, Math.round(b * 0.92 + 10));
    } else if (r > b + 28 && r >= g - 10) {
      // Warm sunlit golden sandstone trail
      d[i] = Math.min(255, Math.round(r * 1.06 + 4));
      d[i + 1] = Math.min(255, Math.round(g * 1.01 + 2));
      d[i + 2] = Math.max(0, Math.round(b * 0.92));
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Spreads organic pixel-level Lab disease/blight across the Lab island ground,
 * creeping in jagged 2x2 pixel tendrils toward surrounding trees with zero green specks inside dry ground.
 */
function applyLabBlightDisease(ctx) {
  const x0 = 20 * TILE;
  const y0 = 13 * TILE;
  const bw = 16 * TILE;
  const bh = 12 * TILE;
  const img = ctx.getImageData(x0, y0, bw, bh);
  const d = img.data;

  for (let ly = 0; ly < bh; ly += 2) {
    const wy = y0 + ly;
    const r = Math.floor(wy / TILE);
    for (let lx = 0; lx < bw; lx += 2) {
      const wx = x0 + lx;
      const c = Math.floor(wx / TILE);
      const tile = tileAt(r, c);
      if (tile === 4 || tile === 8 || tile === 9 || tile === 10 || tile === 11) continue;

      const idx0 = (ly * bw + lx) * 4;
      if (d[idx0 + 3] === 0) continue;

      const { dist, severity: baseSev } = getLabBlightAtPixel(wx, wy);
      if (dist > 158) continue;

      let h2 = (((wx >> 1) * 374761393) ^ ((wy >> 1) * 668265263)) >>> 0;
      h2 = Math.imul(h2 ^ (h2 >>> 13), 0x5bd1e995) >>> 0;
      h2 = (h2 ^ (h2 >>> 15)) >>> 0;

      // Crisp 6px organic ragged perimeter (zero scattered green islands inside dry ground)
      if (dist > 152) {
        const edgeNorm = (158 - dist) / 6;
        if ((h2 % 100) >= edgeNorm * 100) continue;
      }

      // Organic dithered transition between core Lab corruption (sev 2) and outer dry blight (sev 1)
      let sev = baseSev;
      if (dist >= 86 && dist <= 108) {
        const coreMix = (108 - dist) / 22;
        sev = (h2 % 100) < coreMix * 100 ? 2 : 1;
      }

      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          const pidx = ((ly + sy) * bw + (lx + sx)) * 4;
          if (d[pidx + 3] === 0) continue;
          const pr = d[pidx];
          const pg = d[pidx + 1];
          const pb = d[pidx + 2];
          // Preserve subtle path/soil texture luminance while eliminating every green hue
          const lum = (pr * 0.3 + pg * 0.55 + pb * 0.15) / 145;
          const clampLum = Math.max(0.76, Math.min(1.18, lum));
          const isTrack = tile === 1 ? 0.91 : 1.0;

          if (sev === 2) {
            // Core Lab corruption: parched ashen plum-taupe soil + scattered dark fissures
            const isFissure = (h2 & 63) === 0;
            if (isFissure) {
              d[pidx] = 68; d[pidx + 1] = 52; d[pidx + 2] = 66;
            } else {
              d[pidx]     = Math.min(255, Math.round(118 * clampLum * isTrack));
              d[pidx + 1] = Math.min(255, Math.round(100 * clampLum * isTrack));
              d[pidx + 2] = Math.min(255, Math.round(106 * clampLum * isTrack));
            }
          } else {
            // Outer spreading dry disease: desiccated dead ochre-straw earth (zero green specks)
            const isSpore = (h2 & 127) === 7;
            if (isSpore) {
              d[pidx] = 104; d[pidx + 1] = 88; d[pidx + 2] = 66;
            } else {
              d[pidx]     = Math.min(255, Math.round(156 * clampLum * isTrack));
              d[pidx + 1] = Math.min(255, Math.round(134 * clampLum * isTrack));
              d[pidx + 2] = Math.min(255, Math.round(86 * clampLum * isTrack));
            }
          }
        }
      }
    }
  }
  ctx.putImageData(img, x0, y0);
}

function buildTerrainCanvases([po, ow, np, dockImg, miniDockL, miniDockR]) {
  const W = MAP_COLS * TILE;
  const H = MAP_ROWS * TILE;

  // Coastal water frames render everywhere except grass interiors
  const waterFrames = [0, 1].map((frameIdx) => {
    const off = document.createElement("canvas");
    off.width = W;
    off.height = H;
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
            ctx.fillStyle = depth >= 3 ? "rgba(186, 240, 255, 0.36)" : "rgba(232, 252, 255, 0.44)";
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
    gradeWaterPalette(ctx, W, H);
    return off;
  });

  // Land canvas holds grass, paths, cliffs, stairs, merged forest shadows, water shadows, and docks.
  const landCanvas = document.createElement("canvas");
  landCanvas.width = W;
  landCanvas.height = H;
  const lCtx = landCanvas.getContext("2d");
  lCtx.imageSmoothingEnabled = false;

  const grassVariants = [
    [0, 0], [1, 0], [2, 0],
    [0, 1], [1, 1], [2, 1],
    [0, 2], [1, 2], [2, 2],
  ];

  // Collect docks & trees for single-pass merged shadows (prevents alpha overlap seams)
  let dockMinC = Infinity;
  let dockMinR = Infinity;
  const miniDocks = [];
  const treeCoords = [];

  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      const tile = MAP[r][c];
      const h = hash(r, c);
      const x = c * TILE;
      const y = r * TILE;

      if (tile === 2 || tile === 5 || tile === 7) {
        treeCoords.push({ r, c, tile });
      }

      if (tile === 11) {
        const isMainDock = tileAt(r, c - 1) === 11 || tileAt(r, c + 1) === 11 || tileAt(r - 1, c) === 11 || tileAt(r + 1, c) === 11;
        if (isMainDock) {
          if (c < dockMinC) dockMinC = c;
          if (r < dockMinR) dockMinR = r;
        } else {
          miniDocks.push({ r, c, x, y, shoreOnRight: isLand(r, c + 1) });
        }
        continue;
      }
      if (tile === 4 || tile === 10) continue;

      const [gx, gy] = h % 3 === 0 ? grassVariants[h % grassVariants.length] : [0, 0];
      drawTile16(lCtx, po, gx, gy, x, y);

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
        // Single-column cliff walls on an east shore must mirror to face right/outward
        const eastEdge = !cLf && !cRt && isLand(r, c - 1) && !isLand(r, c + 1);

        let cc = 1;
        let cr = 6;
        if (!cUp && cDn) {
          cc = eastEdge ? 2 : (!cLf ? 0 : !cRt ? 2 : 1);
          cr = 4;
        } else if (cUp && cDn) {
          cc = eastEdge ? 2 : (!cLf ? 0 : 2);
          cr = 5;
        } else {
          cc = eastEdge ? 2 : (!cLf ? 0 : !cRt ? 2 : 1);
          cr = 6;
        }
        drawTile16(lCtx, po, cc, cr, x, y);
      } else if (tile === 9) {
        drawTile16(lCtx, po, 8, 1, x, y);
        drawTile16(lCtx, po, 4, 6, x, y);
      }
    }
  }

  // Enrich terrain grass & dirt palette before applying organic Lab blight spread
  gradeLandPalette(lCtx, W, H);
  applyLabBlightDisease(lCtx);

  // 1) Merged tree canopy shadows (drawn opaque offscreen -> composited once with source-atop
  // so neighboring trees merge smoothly into one forest shadow without overlap seams)
  const treeShadowCanvas = document.createElement("canvas");
  treeShadowCanvas.width = W;
  treeShadowCanvas.height = H;
  const tsCtx = treeShadowCanvas.getContext("2d");
  tsCtx.fillStyle = "#081e0e";
  for (const { r, c, tile } of treeCoords) {
    const { ox, oy } = getTreeOffset(r, c);
    const cx = c * TILE + 16 + ox;
    const cy = r * TILE + 26 + oy;
    const rx = tile === 5 ? 18 : 22;
    const ry = tile === 5 ? 8 : 10;
    fillPixelEllipse(tsCtx, cx, cy, rx, ry);
  }
  lCtx.save();
  lCtx.globalCompositeOperation = "source-atop";
  lCtx.globalAlpha = 0.24;
  lCtx.drawImage(treeShadowCanvas, 0, 0);
  lCtx.restore();

  // 2) Merged water cast shadows beneath bridges, main dock, and all mini docks
  const waterShadowCanvas = document.createElement("canvas");
  waterShadowCanvas.width = W;
  waterShadowCanvas.height = H;
  const wsCtx = waterShadowCanvas.getContext("2d");
  wsCtx.fillStyle = "#041c2e";

  // Bridge shadows hugging water directly beneath bridge underside (y + 30..38)
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      if (MAP[r][c] === 10) {
        wsCtx.fillRect(c * TILE, r * TILE + 30, TILE, 8);
      }
    }
  }

  // Main dock water shadow shaped snugly under deck & pilings
  if (dockMinC < Infinity && dockMinR < Infinity) {
    wsCtx.fillRect(dockMinC * TILE + 6, dockMinR * TILE + 12, 114, 78);
  }

  // Mini dock shadows (seated overlapping shore bank so pier extends solidly off land)
  for (const md of miniDocks) {
    const dx = md.shoreOnRight ? md.x - 2 : md.x - 10;
    const dy = md.y - 4;
    wsCtx.fillRect(dx + 4, dy + 14, 36, 26);
  }

  lCtx.save();
  lCtx.globalAlpha = 0.32;
  lCtx.drawImage(waterShadowCanvas, 0, 0);
  lCtx.restore();

  // 3) Draw crisp mini docks and main harbor pier on top of water shadows
  for (const md of miniDocks) {
    const dx = md.shoreOnRight ? md.x - 2 : md.x - 10;
    const dy = md.y - 4;
    lCtx.drawImage(md.shoreOnRight ? miniDockL : miniDockR, dx, dy);
  }
  if (dockMinC < Infinity && dockMinR < Infinity) {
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
