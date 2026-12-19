import { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowUpRight, Compass, Pause, Play, Sparkles } from 'lucide-react';
import { MAP, MAP_COLS, MAP_ROWS, SHOPS, VILLAGE_PROPS, getTreeOffset, getLabTreeBlight } from '../../data/village';
import { TILE } from '../../engine/constants';
import { SHEETS, SPRITES } from '../../engine/spriteAtlas';
import { loadImages } from '../../engine/assetLoader';
import { prebakeVillageTerrain } from '../../hooks/useTerrainCanvas';

const WAYPOINTS = [
  {
    id: 'village',
    label: 'Archipelago Overview',
    sceneParam: 'village',
    col: 18,
    row: 19,
    summary: 'Five hand-stitched islands connected by timber bridges, coastal mini-docks, and a navigable sailboat channel.',
  },
  {
    id: 'nomadshome',
    label: 'Nomad’s Home',
    sceneParam: 'nomadshome',
    col: 8,
    row: 28,
    summary: 'Start inside the study with Saad’s interactive resume ledger, sketchbook desk, and direct post-office terminal.',
  },
  {
    id: 'library',
    label: 'The Library',
    sceneParam: 'library',
    col: 13,
    row: 15,
    summary: 'Live-synced Goodreads reading shelves inside a warm pixel-art study with sunlit tables and reading logs.',
  },
  {
    id: 'lab',
    label: 'The Lab',
    sceneParam: 'lab',
    col: 28,
    row: 17,
    summary: 'GitHub lab stations featuring 14 public and private repositories, seasonal commit rhythms, and experiment logs.',
  },
  {
    id: 'newsroom',
    label: 'The Press',
    sceneParam: 'newsroom',
    col: 8,
    row: 7,
    summary: 'Home of The Nomad’s Land Gazette — essays on philosophy, technology, and craft in broadsheet layout.',
  },
  {
    id: 'musicroom',
    label: 'Music Room',
    sceneParam: 'musicroom',
    col: 27,
    row: 7,
    summary: 'An original chiptune music room synthesized in real time via the Web Audio API.',
  },
  {
    id: 'dock',
    label: 'Harbor & Boat',
    sceneParam: 'village',
    col: 26,
    row: 27,
    summary: 'Board the sailboat from the main timber pier to cruise between islands and explore off-path coves.',
  },
];

// Gentle automated explorer patrol coordinates across connected bridges/paths
const PATROL_PATH = [
  { col: 8, row: 29, dir: 1 },
  { col: 12, row: 29, dir: 2 },
  { col: 12, row: 23, dir: 3 },
  { col: 8, row: 23, dir: 2 },
  { col: 8, row: 19, dir: 1 },
  { col: 28, row: 19, dir: 0 },
  { col: 28, row: 27, dir: 2 },
  { col: 28, row: 19, dir: 3 },
  { col: 8, row: 19, dir: 0 },
  { col: 8, row: 23, dir: 1 },
  { col: 12, row: 23, dir: 0 },
  { col: 12, row: 29, dir: 3 },
];

const PREVIEW_SHEETS = [
  SHEETS.extLibrary.src,
  SHEETS.extNewsroom.src,
  SHEETS.extMusicroom.src,
  SHEETS.extLab.src,
  SHEETS.overworldZelda.src,
  SHEETS.indoorsRpg.src,
  SHEETS.treeOak.src,
  SHEETS.treePine.src,
  SHEETS.treeAutumn.src,
  SHEETS.bridgeWood.src,
  SHEETS.natureProps.src,
  SHEETS.heroPlayer.src,
  SHEETS.shipSide.src,
  SHEETS.shipSideFront.src,
];

function hash(r, c) {
  return ((r * 73856093) ^ (c * 19349663)) >>> 0;
}

function buildBridgeSpans() {
  const spans = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    let c = 0;
    while (c < MAP_COLS) {
      if (MAP[r][c] === 10) {
        const startCol = c;
        while (c < MAP_COLS && MAP[r][c] === 10) c++;
        spans.push({ r, startCol, count: c - startCol });
      } else {
        c++;
      }
    }
  }
  return spans;
}

const BRIDGE_SPANS = buildBridgeSpans();

export default function NomadsLandPreview() {
  const canvasRef = useRef(null);
  const [activeId, setActiveId] = useState('village');
  const [paused, setPaused] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [coords, setCoords] = useState({ col: 18, row: 19 });

  const camRef = useRef({
    x: 18 * TILE,
    y: 19 * TILE,
    targetX: 18 * TILE,
    targetY: 19 * TILE,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    camStartX: 0,
    camStartY: 0,
  });

  const activeWaypoint = WAYPOINTS.find((w) => w.id === activeId) || WAYPOINTS[0];

  const focusWaypoint = useCallback((wp) => {
    setActiveId(wp.id);
    camRef.current.targetX = wp.col * TILE;
    camRef.current.targetY = wp.row * TILE;
  }, []);

  useEffect(() => {
    let cancelled = false;
    let rafId = null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const worldW = MAP_COLS * TILE;
    const worldH = MAP_ROWS * TILE;
    const viewW = 640;
    const viewH = 360;

    let terrain = null;
    let imgs = null;
    let homeHouse = null;

    Promise.all([prebakeVillageTerrain(), loadImages(PREVIEW_SHEETS)])
      .then(([t, loadedImgs]) => {
        if (cancelled) return;
        terrain = t;
        imgs = {
          extLibrary: loadedImgs[0],
          extNewsroom: loadedImgs[1],
          extMusicroom: loadedImgs[2],
          extLab: loadedImgs[3],
          overworldZelda: loadedImgs[4],
          indoorsRpg: loadedImgs[5],
          treeOak: loadedImgs[6],
          treePine: loadedImgs[7],
          treeAutumn: loadedImgs[8],
          bridgeWood: loadedImgs[9],
          natureProps: loadedImgs[10],
          heroPlayer: loadedImgs[11],
          shipSide: loadedImgs[12],
          shipSideFront: loadedImgs[13],
        };

        // Pre-paint Nomadshome matching VillageScene Buildings.jsx
        const off = document.createElement('canvas');
        off.width = 160;
        off.height = 160;
        const hctx = off.getContext('2d');
        hctx.imageSmoothingEnabled = false;
        hctx.drawImage(imgs.overworldZelda, 6 * 16, 0, 5 * 16, 5 * 16, 0, 0, 160, 160);
        hctx.drawImage(imgs.indoorsRpg, 16 * 16, 2 * 16, 32, 32, 4, 124, 32, 32);
        hctx.drawImage(imgs.indoorsRpg, 18 * 16, 2 * 16, 32, 32, 124, 124, 32, 32);
        homeHouse = off;

        setLoaded(true);
      })
      .catch(() => {});

    // Compute cumulative patrol lengths for seamless NPC stroll
    const segLengths = [];
    let totalPatrolLen = 0;
    for (let i = 0; i < PATROL_PATH.length - 1; i++) {
      const a = PATROL_PATH[i];
      const b = PATROL_PATH[i + 1];
      const len = Math.hypot((b.col - a.col) * TILE, (b.row - a.row) * TILE);
      segLengths.push(len);
      totalPatrolLen += len;
    }

    const sampleExplorer = (dist) => {
      let rem = ((dist % totalPatrolLen) + totalPatrolLen) % totalPatrolLen;
      for (let i = 0; i < segLengths.length; i++) {
        if (rem <= segLengths[i]) {
          const t = segLengths[i] === 0 ? 0 : rem / segLengths[i];
          const a = PATROL_PATH[i];
          const b = PATROL_PATH[i + 1];
          return {
            x: (a.col + (b.col - a.col) * t) * TILE,
            y: (a.row + (b.row - a.row) * t) * TILE,
            dir: b.dir,
          };
        }
        rem -= segLengths[i];
      }
      return { x: PATROL_PATH[0].col * TILE, y: PATROL_PATH[0].row * TILE, dir: 1 };
    };

    let lastCoordUpdate = 0;

    const render = (now) => {
      const canvas = canvasRef.current;
      if (canvas && terrain && imgs) {
        if (canvas.width !== viewW || canvas.height !== viewH) {
          canvas.width = viewW;
          canvas.height = viewH;
        }
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        const cam = camRef.current;
        if (!cam.dragging) {
          cam.x += (cam.targetX - cam.x) * 0.08;
          cam.y += (cam.targetY - cam.y) * 0.08;
        }
        const minCamX = viewW / 2;
        const maxCamX = worldW - viewW / 2;
        const minCamY = viewH / 2;
        const maxCamY = worldH - viewH / 2;
        cam.x = Math.max(minCamX, Math.min(maxCamX, cam.x));
        cam.y = Math.max(minCamY, Math.min(maxCamY, cam.y));
        cam.targetX = Math.max(minCamX, Math.min(maxCamX, cam.targetX));
        cam.targetY = Math.max(minCamY, Math.min(maxCamY, cam.targetY));

        if (now - lastCoordUpdate > 160) {
          lastCoordUpdate = now;
          setCoords({ col: Math.round(cam.x / TILE), row: Math.round(cam.y / TILE) });
        }

        const ox = Math.round(cam.x - viewW / 2);
        const oy = Math.round(cam.y - viewH / 2);

        const animTime = paused || reducedMotion ? 0 : now;
        const waterFrame = Math.floor(animTime / 700) % 2;

        ctx.clearRect(0, 0, viewW, viewH);
        ctx.drawImage(terrain.waterFrames[waterFrame], ox, oy, viewW, viewH, 0, 0, viewW, viewH);
        ctx.drawImage(terrain.landCanvas, ox, oy, viewW, viewH, 0, 0, viewW, viewH);

        // Draw bridges
        for (const span of BRIDGE_SPANS) {
          const by = span.r * TILE - oy;
          for (let i = 0; i < span.count; i++) {
            const bx = (span.startCol + i) * TILE - ox;
            if (bx < -TILE || bx > viewW + TILE || by < -48 || by > viewH + 48) continue;
            const sliceX = i === 0 ? 0 : i === span.count - 1 ? 64 : 32;
            ctx.drawImage(imgs.bridgeWood, sliceX, 0, 32, 40, bx, by, 32, 40);
          }
        }

        // Depth-sorted buildings, props, trees, sailboat & wandering hero
        const drawQueue = [];

        for (const shop of SHOPS) {
          if (shop.id === 'dock') continue;
          const imgMap = {
            library: imgs.extLibrary,
            newsroom: imgs.extNewsroom,
            musicroom: imgs.extMusicroom,
            lab: imgs.extLab,
            nomadshome: homeHouse,
          };
          const bImg = imgMap[shop.id];
          if (!bImg) continue;
          const bx = (shop.col - 2) * TILE - ox;
          const by = (shop.row + 1) * TILE - 160 - oy;
          drawQueue.push({
            z: shop.row * 10 + 5,
            paint: () => {
              ctx.drawImage(bImg, 0, 0, 160, 160, bx, by, 160, 160);
            },
          });
        }

        // Trees
        for (let r = 0; r < MAP_ROWS; r++) {
          for (let c = 0; c < MAP_COLS; c++) {
            const tile = MAP[r][c];
            if (tile !== 2 && tile !== 5 && tile !== 7) continue;
            const h = hash(r, c);
            let tImg = imgs.treeOak;
            let tw = 56;
            if (tile === 5) {
              tImg = h % 5 === 0 ? imgs.treeOak : imgs.treePine;
              tw = tImg === imgs.treePine ? 48 : 56;
            } else if (tile === 7) {
              tImg = h % 4 === 0 ? imgs.treeOak : imgs.treeAutumn;
            } else {
              tImg = h % 7 === 0 ? imgs.treePine : imgs.treeOak;
              tw = tImg === imgs.treePine ? 48 : 56;
            }
            const { ox: jx, oy: jy } = getTreeOffset(r, c);
            const tx = c * TILE + Math.round((TILE - tw) / 2) + jx - ox;
            const ty = r * TILE - 32 + jy - oy;
            if (tx < -64 || tx > viewW + 64 || ty < -64 || ty > viewH + 64) continue;
            const blight = getLabTreeBlight(r, c);
            drawQueue.push({
              z: r * 10 + 2 + (jy > 1 ? 1 : 0),
              paint: () => {
                ctx.save();
                if (blight === 2) ctx.filter = 'saturate(0.32) hue-rotate(-32deg) brightness(0.76) contrast(1.12)';
                else if (blight === 1) ctx.filter = 'saturate(0.58) hue-rotate(16deg) brightness(0.87)';
                if (h % 2 === 0) {
                  ctx.translate(tx + tw, ty);
                  ctx.scale(-1, 1);
                  ctx.drawImage(tImg, 0, 0, tw, 64, 0, 0, tw, 64);
                } else {
                  ctx.drawImage(tImg, 0, 0, tw, 64, tx, ty, tw, 64);
                }
                ctx.restore();
              },
            });
          }
        }

        // Nature props
        for (const p of VILLAGE_PROPS) {
          const sp = SPRITES[p.sprite];
          if (!sp || sp.sheet !== 'natureProps') continue;
          const pw = p.w || TILE;
          const ph = p.h || TILE;
          const px = p.col * TILE + Math.round((TILE - pw) / 2) - ox;
          const py = p.row * TILE + (TILE - ph) - oy;
          if (px < -64 || px > viewW + 64 || py < -64 || py > viewH + 64) continue;
          drawQueue.push({
            z: p.row * 10 + 2,
            paint: () => {
              ctx.drawImage(imgs.natureProps, sp.sx, sp.sy, sp.sw, sp.sh, px, py, pw, ph);
            },
          });
        }

        // Moored Sailboat rocking gently at the main pier (col 29, row 30)
        const boatBob = Math.sin(animTime * 0.0024) * 2.2;
        const boatRock = Math.sin(animTime * 0.0018) * 0.035;
        const boatX = 29 * TILE - ox;
        const boatY = 30 * TILE - 18 + boatBob - oy;
        drawQueue.push({
          z: 30 * 10 + 3,
          paint: () => {
            ctx.save();
            ctx.translate(boatX + 32, boatY + 40);
            ctx.rotate(boatRock);
            ctx.drawImage(imgs.shipSide, 0, 0, 64, 64, -32, -40, 64, 64);
            ctx.drawImage(imgs.shipSideFront, 0, 0, 64, 64, -32, -40, 64, 64);
            ctx.restore();
          },
        });

        // Wandering Hero along archipelago bridges & trails
        const heroState = sampleExplorer((animTime * 0.042) || 120);
        const stepCol = paused || reducedMotion ? 0 : (Math.floor(animTime / 180) % 4);
        const hx = Math.round(heroState.x) - ox;
        const hy = Math.round(heroState.y) - 24 - oy;
        drawQueue.push({
          z: Math.round(heroState.y / TILE) * 10 + 4,
          paint: () => {
            // Soft pixel oval shadow under explorer
            ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
            ctx.fillRect(hx + 6, hy + 49, 20, 5);
            ctx.drawImage(imgs.heroPlayer, stepCol * 16, heroState.dir * 32 + 2, 16, 28, hx, hy, 32, 56);
          },
        });

        drawQueue.sort((a, b) => a.z - b.z);
        for (let i = 0; i < drawQueue.length; i++) {
          drawQueue[i].paint();
        }

        // Subtle atmospheric leaf motes drifting across canopy
        if (!paused && !reducedMotion) {
          ctx.fillStyle = 'rgba(246, 224, 154, 0.52)';
          for (let i = 0; i < 8; i++) {
            const mx = ((i * 97 + animTime * (0.015 + (i % 3) * 0.005)) % (viewW + 40)) - 20;
            const my = ((i * 61 + Math.sin(animTime * 0.001 + i) * 18 + animTime * 0.008) % (viewH + 20)) - 10;
            ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
          }
        }
      }

      if (!paused && !reducedMotion) {
        rafId = requestAnimationFrame(render);
      } else {
        // Keep gentle pointer camera easing even when world simulation is paused
        const cam = camRef.current;
        if (Math.abs(cam.targetX - cam.x) > 0.5 || Math.abs(cam.targetY - cam.y) > 0.5) {
          rafId = requestAnimationFrame(render);
        }
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [paused, activeId]);

  const handlePointerDown = (e) => {
    const cam = camRef.current;
    cam.dragging = true;
    cam.dragStartX = e.clientX;
    cam.dragStartY = e.clientY;
    cam.camStartX = cam.x;
    cam.camStartY = cam.y;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    const cam = camRef.current;
    if (!cam.dragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = 640 / Math.max(1, rect.width);
    const scaleY = 360 / Math.max(1, rect.height);
    const dx = (e.clientX - cam.dragStartX) * scaleX;
    const dy = (e.clientY - cam.dragStartY) * scaleY;
    cam.x = cam.camStartX - dx;
    cam.y = cam.camStartY - dy;
    cam.targetX = cam.x;
    cam.targetY = cam.y;
  };

  const handlePointerUp = () => {
    camRef.current.dragging = false;
  };

  const handleKeyDown = (e) => {
    const step = TILE * 2;
    const cam = camRef.current;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      cam.targetX -= step;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      cam.targetX += step;
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      cam.targetY -= step;
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      cam.targetY += step;
    }
  };

  return (
    <section id="nomadsland" className="pf-section" aria-labelledby="nomadsland-heading">
      {/* Header row flanking the centrepiece */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '1.25rem 2rem',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ maxWidth: '58ch' }}>
          <p className="pf-eyebrow" style={{ color: 'var(--teal)' }}>
            <Sparkles size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />
            Interactive Centrepiece · 2D Pixel-Art RPG
          </p>
          <h2 id="nomadsland-heading" className="pf-h2">
            Nomad’s Land
          </h2>
          <p className="pf-lead" style={{ marginTop: '0.6rem' }}>
            My earlier portfolio built as a top-down 16-bit island world: sail across crystal shoals, browse synced reading shelves inside the Library, inspect codebases in the Lab, and listen to real-time Web Audio chiptune music.
          </p>
        </div>

        <a href="/nomadsland/" className="pf-btn-primary" style={{ background: 'var(--teal)', borderColor: 'var(--teal)', color: '#06110e' }}>
          Play Nomad’s Land <ArrowUpRight size={17} />
        </a>
      </div>

      {/* Waypoint selector strip */}
      <div
        role="group"
        aria-label="Preview islands and landmarks"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.45rem',
          marginBottom: '0.9rem',
        }}
      >
        {WAYPOINTS.map((wp) => (
          <button
            key={wp.id}
            type="button"
            className="pf-waypoint-btn"
            aria-pressed={activeId === wp.id}
            onClick={() => focusWaypoint(wp)}
          >
            <Compass size={12} style={{ opacity: activeId === wp.id ? 1 : 0.55 }} />
            {wp.label}
          </button>
        ))}
      </div>

      {/* Wide landscape live game canvas window */}
      <div
        className="pf-frame"
        style={{
          position: 'relative',
          overflow: 'clip',
          borderColor: 'rgba(90, 158, 140, 0.34)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
        }}
      >
        {/* Top instrument telemetry bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.55rem 0.9rem',
            borderBottom: '1px solid var(--border)',
            background: 'rgba(11, 14, 13, 0.95)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            color: 'var(--ink-muted)',
            gap: '0.75rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <span
              aria-hidden="true"
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: loaded ? 'var(--teal)' : 'var(--brass)',
                boxShadow: loaded ? '0 0 8px rgba(90, 158, 140, 0.65)' : 'none',
              }}
            />
            LIVE WORLD FEED · DRAG OR USE ARROW KEYS TO PAN
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--ink-subtle)' }}>
              TILE ({coords.col}, {coords.row})
            </span>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play world animation' : 'Pause world animation'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.2rem 0.55rem',
                borderRadius: 4,
                border: '1px solid var(--border)',
                background: 'var(--surface)',
                color: 'var(--ink)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.7rem',
                cursor: 'pointer',
              }}
            >
              {paused ? <Play size={11} /> : <Pause size={11} />}
              {paused ? 'Play' : 'Pause'}
            </button>
          </div>
        </div>

        {/* Live 16:9 pixelated RPG viewport */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Interactive Nomad's Land village map preview. Drag or use arrow keys to explore."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '16 / 9',
            background: '#0d2638',
            cursor: 'grab',
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
          <canvas
            ref={canvasRef}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
              imageRendering: 'pixelated',
            }}
          />

          {/* Confined subtle CRT scanlines strictly inside the game preview frame */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.08), rgba(0,0,0,0.08) 1px, transparent 1px, transparent 3px), radial-gradient(ellipse at center, transparent 62%, rgba(4, 10, 14, 0.45) 100%)',
            }}
          />
        </div>

        {/* Landmark contextual readout docked cleanly below canvas so 100% of world stays visible */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem 1.25rem',
            padding: '0.85rem 1.1rem',
            borderTop: '1px solid var(--border)',
            background: 'rgba(11, 14, 13, 0.96)',
          }}
        >
          <div style={{ minWidth: 0, flex: '1 1 280px' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', letterSpacing: '0.1em', color: 'var(--brass)', textTransform: 'uppercase' }}>
              {activeWaypoint.label}
            </div>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.875rem', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
              {activeWaypoint.summary}
            </p>
          </div>
          <a
            href={`/nomadsland/?scene=${activeWaypoint.sceneParam}`}
            className="pf-btn-secondary"
            style={{
              minHeight: 38,
              padding: '0.42rem 0.9rem',
              fontSize: '0.8125rem',
              whiteSpace: 'nowrap',
            }}
          >
            Launch at {activeWaypoint.label} <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </section>
  );
}
