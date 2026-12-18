"use client";
import React, { useState, useEffect, useRef, memo, useMemo, useCallback } from "react";
import { useSmoothPixelGrid } from '../hooks/useSmoothPixelGrid.js';
import { getSharedAudioCtx } from '../engine/sfx.js';
import { ArrowLeft, Newspaper, FileText, Clock, Hash, X, ExternalLink, Phone, Briefcase, MessageCircle } from "lucide-react";
import { useGame } from '../context/GameContext.jsx';

import { TILE } from '../engine/constants';
import { useViewport } from '../hooks/useViewport.js';
import { useTapToMove, TapMarker } from '../hooks/useTapToMove.jsx';
import { usePlayerMovement } from '../hooks/usePlayerMovement';
import { playTileStep } from '../engine/sfx';
import PlayerSprite from '../components/sprites/PlayerSprite';
import ControlBar from '../components/ui/ControlBar';
import ExitDoor from '../components/sprites/ExitDoor';
import SaadSprite from '../components/sprites/SaadSprite';
import PixelSprite from '../components/sprites/PixelSprite';
import InteriorTilemapCanvas, { paintZeldaWall } from '../components/ui/InteriorTilemapCanvas';
import { rpgFrameStyle, StoneCornerBolts } from '../components/ui/DialogueBox';
import { SHEETS } from '../engine/spriteAtlas';
import { BLOG_POSTS } from '../data/posts';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return <div style={{ color: "red", padding: 20, background: "black", position: "absolute", inset: 0, zIndex: 9999 }}>
        <h2>Newsroom Crashed!</h2>
        <pre style={{ fontSize: 20, whiteSpace: "pre-wrap" }}>{this.state.error?.toString()}</pre>
        <button onClick={() => window.location.reload()} style={{ padding: 10, marginTop: 20 }}>Reload</button>
      </div>;
    }
    return this.props.children;
  }
}

// ============================================================
//  DYNAMIC NEWSROOM LAYOUT GENERATOR
// ============================================================
function generateNewsroomLayout(posts) {
  const count = posts.length;

  const roomWidth = 14; 
  // Room grows vertically: 2 rows per post + base room
  const baseHeight = 8;
  const extraRows = Math.max(0, (count - 1) * 2);
  const totalRows = baseHeight + extraRows;
  const totalCols = roomWidth;

  // Build tile map
  const map = Array.from({ length: totalRows }, () => Array(totalCols).fill(0));

  // Top wall (row 1)
  for (let c = 1; c < totalCols - 1; c++) map[1][c] = 2; // Standard office wall
  // Left wall gets a giant corkboard texture
  for (let r = 2; r < totalRows - 1; r++) map[r][1] = 4; // Corkboard wall
  
  // Floor
  for (let r = 2; r < totalRows - 1; r++)
    for (let c = 2; c < totalCols - 1; c++) map[r][c] = 1;
  // Desks/drafting area (carpet)
  for (let r = 3; r < totalRows - 2; r++)
    for (let c = 4; c < totalCols - 3; c++)
      if (map[r][c] === 1) map[r][c] = 3;

  // Place articles on the corkboard wall — newest at top (row 2), each 2 rows apart
  const articles = posts.map((post, i) => ({
    id: post.id,
    col: 1, // On the left wall
    row: 2 + i * 2,
    label: post.title.length > 22 ? post.title.slice(0, 20) + "…" : post.title,
    post,
  }));

  // Printing press tiles
  const pressTiles = new Set(["7,2", "8,2", "9,2", "10,2"]);
  const articleTiles = new Set(articles.map(r => `${r.col},${r.row}`));
  
  return { map, totalCols, totalRows, articles, articleTiles, pressTiles, startPos: { col: 5, row: 5 } };
}

function isLayoutWalkable(layout, col, row) {
  if (row < 0 || row >= layout.totalRows || col < 0 || col >= layout.totalCols) return false;
  const t = layout.map[row][col];
  return t === 1 || t === 3;
}
function canLayoutWalk(layout, col, row) {
  if (col === 5 && row === 3) return false;
  if ((col === 2 || col === 3) && row === 2) return false; // Journalist desk
  if (col >= 11 && col <= 12 && (row === 3 || row === 5)) return false; // File cabinet & lounge sofa
  const coord = `${col},${row}`;
  if (layout.articleTiles.has(coord) || layout.pressTiles.has(coord)) return false;
  return isLayoutWalkable(layout, col, row);
}

const NPC_POS = { col: 5, row: 3 };

// ============================================================
//  PIXEL ARTICLE — pinned to the corkboard
// ============================================================
function PixelArticle({ article, isNear, onClick }) {
  const [hovered, setHovered] = useState(false);
  const active = isNear || hovered;

  return (
    <ErrorBoundary>
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "absolute",
        left: article.col * TILE,
        top: article.row * TILE - 4,
        width: TILE, height: TILE + 4,
        display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer",
        filter: active
          ? "brightness(1.2) drop-shadow(0 0 8px rgba(248,216,120,0.85))"
          : "drop-shadow(0 3px 4px rgba(0,0,0,0.5))",
        zIndex: article.row * 10,
      }}
    >
      <PixelSprite name="newsArticle" scale={1.75} />
    </div>
    </ErrorBoundary>
  );
}

// ============================================================
//  PRINTING PRESS — top wall decor
// ============================================================
function PrintingPress({ col }) {
  return (
    <div style={{
      position: "absolute",
      left: col * TILE, top: 2 * TILE - 12,
      width: 4 * TILE, height: TILE + 12,
      display: "flex", alignItems: "center", justifyContent: "center", gap: 4,
      zIndex: 25, pointerEvents: "none",
      filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.5))",
    }}>
      <PixelSprite name="newsPress" width={104} height={42} />
      <PixelSprite name="newsDesk" scale={1.35} />
    </div>
  );
}

// ============================================================
//  MAIN NEWSROOM COMPONENT
// ============================================================
export default function NewsroomScene() {
  const {
    speedMultiplier,
    musicPlaying,
    musicMuted,
    musicVolume,
    isLandscape,
    isTransitioning,
    changeScene,
    isConsoleMinimized,
  } = useGame();

  const layout = useMemo(() => generateNewsroomLayout(BLOG_POSTS), []);
  const layoutRef = useRef(layout);
  useEffect(() => { layoutRef.current = layout; }, [layout]);

  const newsSheets = useMemo(() => [SHEETS.innerZelda.src, SHEETS.floorsRpg.src, SHEETS.buildingsRpg.src], []);
  const paintNewsTile = useCallback((ctx, [inner, floors, br], { r, c, tile, x, y, map, cols, rows }) => {
    if (tile === 0) return;
    if (tile === 2) {
      paintZeldaWall(ctx, inner, br, { r, c, map, cols, rows, wallCode: 2 });
      return;
    }
    if (tile === 4) {
      // Corkboard bulletin wall
      ctx.drawImage(inner, (c % 2) * 16, 3 * 16, 16, 16, x, y, TILE, TILE);
      return;
    }
    // Checkered stone/wood newsroom floor
    const fc = 1 + ((r + c) % 2);
    ctx.drawImage(floors, fc * 16, 9 * 16, 16, 16, x, y, TILE, TILE);
    if (tile === 3) {
      const up = map[r - 1]?.[c] === 3;
      const dn = map[r + 1]?.[c] === 3;
      const lf = map[r]?.[c - 1] === 3;
      const rt = map[r]?.[c + 1] === 3;
      const rc = !lf ? 7 : !rt ? 10 : 8 + (c % 2);
      const rr = !up ? 9 : !dn ? 12 : 10 + (r % 2);
      ctx.drawImage(floors, rc * 16, rr * 16, 16, 16, x, y, TILE, TILE);
    }
  }, []);

  const [nearObject, setNearObject] = useState(null); // ID of article
  const [openPost, setOpenPost]     = useState(null);
  const [phase, setPhase]           = useState("intro");
  
  const viewport = useViewport(isLandscape, isConsoleMinimized);
  const { scale, internalW, internalH } = viewport;

  const musicRef     = useRef({ audioCtx: null, interval: null });
  const containerRef = useRef(null);
  const postScrollRef = useRef(null);

  useEffect(() => {
    if (!openPost) return;
    const handleScroll = (e) => {
      if (!postScrollRef.current) return;
      const key = e.key.toLowerCase();
      const scrollAmt = 40;
      if (key === 'arrowdown' || key === 's') {
        postScrollRef.current.scrollTop += scrollAmt;
        e.preventDefault();
      } else if (key === 'arrowup' || key === 'w') {
        postScrollRef.current.scrollTop -= scrollAmt;
        e.preventDefault();
      } else if (key === 'arrowright' || key === 'd') {
        postScrollRef.current.scrollLeft += scrollAmt;
        e.preventDefault();
      } else if (key === 'arrowleft' || key === 'a') {
        postScrollRef.current.scrollLeft -= scrollAmt;
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", handleScroll, { capture: true });
    return () => window.removeEventListener("keydown", handleScroll, { capture: true });
  }, [openPost]);

  const {  pos, facing, stepping, setPath, tapTarget , triggerAction } = usePlayerMovement({
    initialPos: layout.startPos,
    canWalk: (c, r) => {
      if (c === 5 && r === 1) { return false; } // Door is unwalkable
      return canLayoutWalk(layoutRef.current, c, r);
    },
    onBump: (c, r) => {
      if (c === 5 && r === 1) { changeScene('village'); }
    },
    speedMultiplier,
    isActive: phase === "free" && !isTransitioning && !openPost,
    onMove: (c, r) => { checkNear(c, r); playTileStep(); return false; },
    onAction: () => {
      const dc = Math.abs(NPC_POS.col - pos.col);
      const dr = Math.abs(NPC_POS.row - pos.row);
      if ((dc + dr) === 1 || (dc === 1 && dr === 1)) {
        setPhase("intro");
        return;
      }
      if (!nearObject) return;
      const rec = layoutRef.current.articles.find(a => a.id === nearObject);
      if (rec) setOpenPost(rec.post);
    },
    onCancel: () => { setOpenPost(null); }
  });
  const worldRef = useRef(null);
  const handleWorldTap = useTapToMove(worldRef, pos, (c, r) => canLayoutWalk(layoutRef.current, c, r), setPath, layout.totalCols, layout.totalRows, phase === "free" && !isTransitioning);


  // Also keep a ref to facing so keyboard handler can read it without triggering re-renders
  const keysRef = useRef({});

  // ---- Synth engine — driving 80s investigative synth ----
  const playStep = useCallback((idx, vol, muted) => {
    if (muted || vol === 0) return;
    try {
      if (!musicRef.current.audioCtx)
        musicRef.current.audioCtx = getSharedAudioCtx();
      const ctx = musicRef.current.audioCtx;
      if (ctx.state === "suspended") ctx.resume();

      // Driving bassline in Am
      const baseNote = 110; // A2
      const t = ctx.currentTime;
      const si = idx % 16;

      // Pumping bass on every 8th note
      const bass = ctx.createOscillator(), bG = ctx.createGain();
      bass.type = "sawtooth";
      // Slight octave jumps for that 80s feel
      let bf = baseNote;
      if (si % 8 === 6 || si % 8 === 7) bf = baseNote * 1.5; // E3
      
      // Filter for the bass (plucky)
      const bFilter = ctx.createBiquadFilter();
      bFilter.type = "lowpass";
      bFilter.frequency.setValueAtTime(800, t);
      bFilter.frequency.exponentialRampToValueAtTime(100, t + 0.1);

      bass.frequency.setValueAtTime(bf, t);
      bG.gain.setValueAtTime(vol * 0.15, t);
      bG.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
      
      bass.connect(bFilter); bFilter.connect(bG); bG.connect(ctx.destination);
      bass.start(t); bass.stop(t + 0.12);

      // Typewriter clicks / Snare on 2 and 4 (beats 4 and 12 in 16-step)
      if (si === 4 || si === 12 || si === 15) {
        const bufSize = ctx.sampleRate * 0.05;
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        
        const nFilter = ctx.createBiquadFilter();
        nFilter.type = "highpass";
        nFilter.frequency.value = 2000;

        const nG = ctx.createGain();
        let nVol = si === 15 ? vol * 0.05 : vol * 0.12; // quieter ghost note at end
        nG.gain.setValueAtTime(nVol, t);
        nG.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        
        noise.connect(nFilter); nFilter.connect(nG); nG.connect(ctx.destination);
        noise.start(t); noise.stop(t + 0.05);
      }
      
      // Tension arpeggio (high notes)
      if (si % 4 === 2) {
        const arp = ctx.createOscillator(), aG = ctx.createGain();
        arp.type = "square";
        arp.frequency.setValueAtTime(baseNote * 4, t); // A4
        aG.gain.setValueAtTime(vol * 0.05, t);
        aG.gain.exponentialRampToValueAtTime(0.005, t + 0.2);
        arp.connect(aG); aG.connect(ctx.destination);
        arp.start(t); arp.stop(t + 0.25);
      }

    } catch (_) {}
  }, []);

  // Music loop
  useEffect(() => {
    if (!musicPlaying) {
      if (musicRef.current.interval) clearInterval(musicRef.current.interval);
      return;
    }
    let step = 0;
    const ms = Math.round(130 / speedMultiplier); // faster tempo for urgency
    musicRef.current.interval = setInterval(() => {
      playStep(step++, musicVolume, musicMuted);
    }, ms);
    return () => { if (musicRef.current.interval) clearInterval(musicRef.current.interval); };
  }, [musicPlaying, musicVolume, musicMuted, speedMultiplier, playStep]);

  // ---- Responsive scale ----


  // ---- Proximity detection ----
  const checkNear = useCallback((col, row) => {
    for (const r of layoutRef.current.articles) {
      const dc = Math.abs(r.col - col), dr = Math.abs(r.row - row);
      if ((dc + dr) === 1 || (dc === 1 && dr === 1)) {
        setNearObject(r.id);
        return;
      }
    }
    
    setNearObject(null);
  }, []);

  // ---- Keyboard & Audio Resume ----
  useEffect(() => {
    const resume = () => {
      if (!musicRef.current.audioCtx)
        musicRef.current.audioCtx = getSharedAudioCtx();
      if (musicRef.current.audioCtx.state === "suspended")
        musicRef.current.audioCtx.resume();
    };
    window.addEventListener("keydown", resume);
    window.addEventListener("click", resume);
    window.addEventListener("touchstart", resume);
    window.addEventListener("pointerdown", resume);

    const onDown = (e) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        if (phase === "intro") {
          e.preventDefault();
          setPhase("free");
          return;
        }
      }

      if (phase === "intro" && (e.key === " " || e.key === "Enter" || e.key === "Escape")) {
        e.preventDefault();
        setPhase("free");
        return;
      }

      if (phase !== "free") return;
      if ((e.key === " " || e.key === "Enter") && nearObject) {
        e.preventDefault();
        const rec = layoutRef.current.articles.find(r => r.id === nearObject);
        if (rec) setOpenPost(rec.post);
      }
      if (e.key === "Escape") {
        setOpenPost(null);
      }
    };
    const onUp = (e) => { keysRef.current[e.key.toLowerCase()] = false; };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("keydown", resume);
      window.removeEventListener("click", resume);
      window.removeEventListener("touchstart", resume);
      window.removeEventListener("pointerdown", resume);
    };
  }, [nearObject, phase]);


  // ---- Camera (clamped to world bounds) ----
  const playerRef = useRef(null);
  useSmoothPixelGrid({ pos, internalW, internalH, mapCols: layout.totalCols, mapRows: layout.totalRows, speedMultiplier, worldRef, playerRef }); 
  const tt = (0.14 / speedMultiplier).toFixed(2);

  const activeArticle = layout.articles.find(r => r.id === nearObject);
  const introLine = `The newsroom. Every article on that corkboard is something I wrote. The red phone on the desk has my contact info.`;

  // ---- Render ----
  return (
    <div ref={containerRef} style={{
      position: "fixed", inset: 0,
      display: "flex", flexDirection: isLandscape ? "row" : "column",  
      background: "#080c10", overflow: "hidden",
      fontFamily: "'Micro 5', monospace", userSelect: "none",  boxSizing: "border-box", height: "100dvh", width: "100dvw", }}>
      <title>Newsroom | Saad Ibra</title>
      <meta name="description" content="Read my latest thoughts and articles on software engineering, game dev, and more in the Newsroom." />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", paddingBottom: isConsoleMinimized ? 64 : 0 }}>
      <style>{`
        @keyframes dialogBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes dialogSlideIn { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes keycapGlow { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.4); } }
        .news-scroll::-webkit-scrollbar { width:12px; background: #fff; border-left: 2px solid #000; }
        .news-scroll::-webkit-scrollbar-thumb { background: #000; border: 2px solid #fff; }
        
        .contact-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          background: #fff; color: #000;
          padding: 10px; text-decoration: none; font-size: 6px; font-weight: bold;
          transition: transform 0.1s;
        }
        .contact-btn:hover { background: #000; color: #fff; transform: translateY(-2px); box-shadow: 0 4px 0 rgba(0,0,0,0.5); }
      `}</style>

        {/* ── BACKGROUND SCROLLING TRICK ── */}
        <div style={{ position: "absolute", inset: -50, background: "#0a0a0c" }}>
          {Array.from({ length: 40 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: (i * 47) % window.innerWidth, top: -100, width: 1, height: "200dvh", background: "rgba(255,255,255,0.02)", transform: "rotate(15deg)" }} />
          ))}
        </div>

      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        transform: `scale(${scale})`, transformOrigin: "center",
        imageRendering: "pixelated", zIndex: 1
      }}>

        {/* ── GAME VIEWPORT ── */}
        <div style={{
          position: "relative", width: internalW, height: internalH,
          overflow: "hidden", background: "#1a1e24",
          boxShadow: isConsoleMinimized ? "none" : "0 0 0 4px #222",
          imageRendering: "pixelated",
        }}>

          {/* Scrolling world */}
          <div ref={worldRef} onPointerDown={handleWorldTap} style={{
            position: "absolute",
            width: layout.totalCols * TILE, height: layout.totalRows * TILE,
            transform: "translate(0px, 0px)", willChange: "transform",
            
          }}>
            <TapMarker tapTarget={tapTarget} TILE={TILE} />


            {/* Pixel-art tilemap layer */}
            <InteriorTilemapCanvas
              map={layout.map}
              cols={layout.totalCols}
              rows={layout.totalRows}
              sheets={newsSheets}
              paintTile={paintNewsTile}
            />

            {/* Journalist Workstations, Filing Cabinets, Press Sofa & Framed Wall Fixtures (inside row 1 wall) */}
            <div style={{ position: "absolute", left: 2.3 * TILE, top: TILE + 4, zIndex: 15, pointerEvents: "none" }}>
              <PixelSprite name="innWindowDay" scale={1.4} />
            </div>
            <div style={{ position: "absolute", left: 6.1 * TILE, top: TILE + 2, zIndex: 15, pointerEvents: "none" }}>
              <PixelSprite name="innPainting" scale={1} />
            </div>
            <div style={{ position: "absolute", left: 2.2 * TILE, top: 2 * TILE, zIndex: 20, pointerEvents: "none" }}>
              <PixelSprite name="newsPapersDesk" scale={1.75} />
            </div>
            <div style={{ position: "absolute", left: 11.4 * TILE, top: TILE, zIndex: 16, pointerEvents: "none" }}>
              <PixelSprite name="newsLamp" scale={0.85} />
            </div>
            <div style={{ position: "absolute", left: 11.5 * TILE, top: 3 * TILE, zIndex: 32, pointerEvents: "none" }}>
              <PixelSprite name="newsFileCab" scale={1.4} />
            </div>
            <div style={{ position: "absolute", left: 11.4 * TILE, top: 5 * TILE, zIndex: 52, pointerEvents: "none" }}>
              <PixelSprite name="newsSofa" scale={1.5} />
            </div>

            {/* Printing Press */}
            <PrintingPress col={7} />

            {/* Article objects (Bulletin Board) */}
            {layout.articles.map(r => (
              <PixelArticle
                key={r.id}
                article={r}
                isNear={nearObject === r.id}
                onClick={() => {
                  if (phase === "free" && nearObject === r.id) setOpenPost(r.post);
                }}
              />
            ))}

            {/* Exit Door */}
            <ExitDoor col={5} row={1} />

            {/* NPC Saad */}
            <div style={{
              position: "absolute",
              left: 5 * TILE,
              top: 3 * TILE,
              width: TILE, height: TILE,
              display: "flex", alignItems: "center", justifyContent: "center",
              zIndex: 3 * 10,
              filter: (Math.abs(5 - pos.col) <= 1 && Math.abs(3 - pos.row) <= 1 && phase === "free") ? "drop-shadow(0 0 6px rgba(255,255,255,0.5))" : "none",
              transition: "filter 0.2s",
            }}>
              <SaadSprite direction="down" />
            </div>

            {/* Player */}
            <div ref={playerRef} style={{
              position: "absolute",
              left: 0, top: 0, willChange: "transform",
              width: TILE, height: TILE,
              display: "flex", alignItems: "center", justifyContent: "center",
              zIndex: pos.row * 10 + 5,
              
            }}>
              <PlayerSprite direction={facing} stepping={stepping} costume="newsroom" />
            </div>

            {/* Vignette */}
            <div style={{
              position: "absolute", inset: 0, pointerEvents: "none",
              background: "radial-gradient(circle at 50% 50%, transparent 30%, rgba(0,0,0,0.6) 100%)",
            }} />
          </div>

          {/* CRT scanlines */}
          <div style={{
            position: "absolute", inset: 0, pointerEvents: "none", zIndex: 200,
            background: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.06) 2px,rgba(0,0,0,0.06) 4px)",
          }} />

          {/* ← VILLAGE */}
          <button onClick={() => changeScene('village')} style={{
            position: "absolute", top: 8, left: 8,
            fontFamily: "'Micro 5', monospace", fontSize: 12,
            background: "#2a3036", color: "#eef7f2", border: "2px solid #eef7f2",
            padding: "4px 8px", cursor: "pointer", borderRadius: 2, zIndex: 500,
            boxShadow: "0 2px 0 #181a1c",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <ArrowLeft size={6} strokeWidth={3} /> VILLAGE
            </div>
          </button>

          {/* Post count badge */}
          <div style={{
            position: "absolute", top: 8, right: 8,
            fontFamily: "'Micro 5', monospace", fontSize: 10,
            color: "#eef7f2", background: "rgba(0,0,0,0.5)",
            padding: "4px 6px", borderRadius: 2,
            zIndex: 500, display: "flex", alignItems: "center", gap: 4,
          }}>
            <Newspaper size={7} /> {BLOG_POSTS.length} ISSUE{BLOG_POSTS.length !== 1 ? "S" : ""}
          </div>

          {/* Proximity prompt */}
          {phase === "free" && !openPost && (nearObject || (Math.abs(NPC_POS.col - pos.col) <= 1 && Math.abs(NPC_POS.row - pos.row) <= 1)) && (
            <div 
              onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); triggerAction(); }}
              style={{
              position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)",
              padding: "3px 10px",
              ...rpgFrameStyle("slab", { compact: true }),
              zIndex: 500, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", pointerEvents: "auto",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#f3efe4", textShadow: "1px 1px 0 #171a20" }}>
                {nearObject ? <FileText size={8} /> : null}<span>{nearObject ? activeArticle?.label : "TALK TO SAAD"}</span>
              </div>
              <div style={{
                fontSize: 10, color: "#f6e09a", background: "#272b33", border: "1px solid #121418",
                boxShadow: "inset 1px 1px 0 #707887", padding: "1px 5px"
              }}>SPACE/A</div>
            </div>
          )}

          {/* Intro dialogue */}
          {phase !== "free" && (
            <div style={{
              position: "absolute", top: 16, left: 8, right: 8,
              padding: "10px 14px 8px",
              ...rpgFrameStyle("slab"),
              zIndex: 500,
            }}>
              <StoneCornerBolts />
              <div style={{
                position: "absolute", top: -17, left: 46,
                background: "#2c313a", border: "2px solid #14161b",
                boxShadow: "inset 1px 1px 0 #8f98a8, inset -1px -1px 0 #1b1e24, 0 2px 0 #090a0d",
                padding: "1px 8px", fontSize: 13, color: "#f4c8b8", textShadow: "1px 1px 0 #14161b",
              }}>SAAD IBRA</div>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <div style={{
                  width: 32, height: 36, minWidth: 32,
                  background: "#23272f", border: "2px solid #14161b",
                  boxShadow: "inset 2px 2px 0 #15171c, inset -1px -1px 0 #737c8b",
                  display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", marginTop: 2,
                }}>
                  <PixelSprite sheet="heroZelda" sx={0} sy={4} sw={16} sh={24} scale={1.5} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, lineHeight: 2.0, minHeight: 28, color: "#f3efe4", textShadow: "1px 1px 0 #171a20" }}>
                    {introLine}
                    <span style={{ animation: "dialogBlink 0.5s step-end infinite" }}>▊</span>
                  </div>
                  <div style={{ marginTop: 6, display: "flex", justifyContent: "flex-end" }}>
                    <button
                      onClick={() => setPhase("free")}
                      style={{
                        fontFamily: "'Micro 5', monospace", fontSize: 13,
                        background: "#333944", color: "#f6ecd2", border: "2px solid #14161b",
                        boxShadow: "inset 1px 1px 0 #8d96a6, inset -1px -1px 0 #1e222a, 0 2px 0 #0a0b0e",
                        padding: "4px 10px", cursor: "pointer",
                        display: "flex", alignItems: "center"
                      }}
                    >
                      <span style={{ fontSize: 9, color: "#f0d486", marginRight: 6, background: "#1f232a", padding: "1px 4px" }}>SPACE/A</span>
                      GET TO WORK
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── NEWSPAPER READING MODAL ── */}
          {openPost && (
            <div
              onClick={() => setOpenPost(null)}
              style={{
                position: "absolute", inset: 0,
                background: "rgba(0,0,0,0.9)",
                display: "flex", alignItems: "center", justifyContent: "center", zIndex: 600,
              }}
            >
              <div
                onClick={e => e.stopPropagation()}
                className="news-scroll"
                style={{
                  background: "#fff", border: "6px solid #000",
                  width: 350, maxWidth: "95%", maxHeight: internalH - 20,
                  boxShadow: "12px 12px 0 rgba(0,0,0,0.8)",
                  overflow: "hidden", display: "flex", flexDirection: "column",
                }}
              >
                {/* Header (Newspaper style) */}
                <div style={{
                  padding: "16px 14px 10px",
                  borderBottom: "4px solid #000",
                  flexShrink: 0, textAlign: "center",
                }}>
                  <div style={{ fontSize: 20, color: "#000", lineHeight: "14px", fontWeight: "bold", textTransform: "uppercase" }}>
                    {openPost.title}
                  </div>
                  {openPost.subtitle && (
                    <div style={{ fontSize: 12, color: "#444", marginTop: 8, fontStyle: "italic", fontFamily: "'Micro 5', monospace" }}>
                      {openPost.subtitle}
                    </div>
                  )}
                </div>

                {/* Author & Meta */}
                <div style={{
                  padding: "6px 14px",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  fontSize: 10, color: "#000", background: "#f0f0f0",
                  borderBottom: "2px solid #000", flexShrink: 0,
                  fontFamily: "'Micro 5', monospace", textTransform: "uppercase"
                }}>
                  <div style={{ fontWeight: "bold" }}>BY {openPost.author}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span>{openPost.date}</span>
                    <span>|</span>
                    <span>{openPost.readTime}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => window.open('blogs/index.html', '_blank')} style={{
                        fontFamily: "'Micro 5', monospace", fontSize: 12,
                        background: "#fff", color: "#000", border: "1px solid #000",
                        padding: "2px 5px", cursor: "pointer",
                      }}>READ IN NEWSPAPER</button>
                    <button onClick={() => setOpenPost(null)} style={{
                        fontFamily: "'Micro 5', monospace", fontSize: 12,
                        background: "#000", color: "#fff", border: "none",
                        padding: "2px 5px", cursor: "pointer",
                      }}>CLOSE</button>
                  </div>
                </div>

                {/* Scrollable content (Columns) */}
                <div ref={postScrollRef} className="news-scroll" style={{
                  padding: "16px 14px",
                  overflow: "auto", flex: 1,
                  fontFamily: "'Micro 5', monospace", // Typewriter feel
                  columnCount: 2, columnGap: "16px", columnRule: "1px solid #ccc"
                }}>
                  {openPost.content.map((para, i) => (
                    <p key={i} style={{
                      fontSize: 12, lineHeight: "11px", color: "#000",
                      margin: "0 0 12px 0", textAlign: "justify",
                    }}>
                      {i === 0 ? <span style={{ fontSize: 24, float: "left", lineHeight: "12px", paddingRight: 4, fontWeight: "bold" }}>{para.charAt(0)}</span> : null}
                      {i === 0 ? para.slice(1) : para}
                    </p>
                  ))}

                  {/* Tags */}
                  <div style={{
                    display: "flex", flexWrap: "wrap", gap: 4, marginTop: 12,
                    paddingTop: 12, borderTop: "2px solid #000", columnSpan: "all"
                  }}>
                    {openPost.tags.map(tag => (
                      <span key={tag} style={{
                        fontSize: 10, color: "#fff", background: "#000",
                        padding: "3px 6px", textTransform: "uppercase"
                      }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── CONTROL BAR ── */}
        

        </div>
      </div>
      <ControlBar />
    </div>
  );
}
