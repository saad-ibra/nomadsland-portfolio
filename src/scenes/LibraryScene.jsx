"use client";
import React, { useState, useEffect, useRef, useCallback, memo } from "react";
import { renderControlText } from '../utils/renderControls';
import { useSmoothPixelGrid } from '../hooks/useSmoothPixelGrid.js';
import { useViewport } from '../hooks/useViewport.js';
import { getSharedAudioCtx } from '../engine/sfx.js';
import { Library, BookOpen, Clock, CheckCircle, XCircle, ArrowLeft } from "lucide-react";
import ControlBar from "../components/ui/ControlBar";
import PlayerSprite from "../components/sprites/PlayerSprite";
import SaadSprite from "../components/sprites/SaadSprite";
import ExitDoor from "../components/sprites/ExitDoor";
import PixelSprite from "../components/sprites/PixelSprite";
import InteriorTilemapCanvas, { paintZeldaWall } from "../components/ui/InteriorTilemapCanvas";
import { rpgFrameStyle, StoneCornerBolts } from "../components/ui/DialogueBox";
import { SHEETS } from '../engine/spriteAtlas';
import { getPrefetchedGoodreads } from '../engine/assetLoader';
import { TILE } from '../engine/constants';
import { usePlayerMovement } from "../hooks/usePlayerMovement";
import { useTapToMove, TapMarker } from "../hooks/useTapToMove.jsx";
import { playWoodStep } from "../engine/sfx";
import { MAP, MAP_COLS, MAP_ROWS, SHELF_LAYOUT, SHELF_TILES, DECOR_TILES, TOUR_MOVE_MS, TOUR_PAUSE_MS, TYPE_COLORS, BOOK_SPINE_PALETTES, START_POS, EXIT_DOOR_COL, EXIT_DOOR_ROW } from "../data/library";
import { useGame } from '../context/GameContext.jsx';

const getShelfIcon = (id, size=10) => {
  switch (id) {
    case "all": return <Library size={size} />;
    case "currently-reading": return <BookOpen size={size} />;
    case "want-to-read": return <Clock size={size} />;
    case "read": return <CheckCircle size={size} />;
    case "did-not-finish": return <XCircle size={size} />;
    default: return <Library size={size} />;
  }
};

function isWalkable(col, row) {
  if (row < 0 || row >= MAP_ROWS || col < 0 || col >= MAP_COLS) return false;
  const t = MAP[row][col];
  return t === 1 || t === 3;
}

const NPC_POS = { col: 8, row: 14 };

function canWalk(col, row) {
  if (col === NPC_POS.col && row === NPC_POS.row) return false;
  const coord = `${col},${row}`;
  if (SHELF_TILES.has(coord) || DECOR_TILES.has(coord)) return false;
  return isWalkable(col, row);
}

// ============================================================
//  Pixel Shelf - high-quality retro pixel art bookshelf
// ============================================================
const SHELF_SPRITE_BY_TYPE = {
  grass: "libShelf2",
  fire: "libShelf3",
  psychic: "libShelf2",
  poison: "libShelf3",
  normal: "libShelf2",
};

const SHELF_TOPPER_BY_TYPE = {
  grass: "libPlant",
  fire: "libCandle",
  psychic: "libCrystal",
  poison: "libPotion",
  normal: "libOpenBook",
};

function PixelShelf({ shelf, isNear, onClick }) {
  const [hovered, setHovered] = useState(false);
  const active = isNear || hovered;
  const colors = TYPE_COLORS[shelf.type];
  const shelfSprite = SHELF_SPRITE_BY_TYPE[shelf.type] || "libShelf2";
  const topperSprite = SHELF_TOPPER_BY_TYPE[shelf.type] || "libOpenBook";
  const topperScale = topperSprite === "libPlant" ? 1.1 : 1.25;

  return (
    <div onClick={onClick} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} style={{
      position: "absolute",
      left: shelf.col * TILE,
      top: shelf.row * TILE - 22,
      width: TILE, height: TILE + 22,
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end",
      cursor: "pointer",
      filter: active ? `brightness(1.18) drop-shadow(0 0 6px ${colors.primary})` : "drop-shadow(0 3px 4px rgba(0,0,0,0.55))",
      zIndex: shelf.row * 10,
    }}>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <PixelSprite
          name={topperSprite}
          scale={topperScale}
          style={{ position: "absolute", top: 6, left: "50%", transform: "translateX(-50%)", zIndex: 2, pointerEvents: "none" }}
        />
        <PixelSprite name={shelfSprite} scale={1} />
      </div>
    </div>
  );
}

// ============================================================
//  Typewriter hook
// ============================================================
function useTypewriter(text, skip, speed = 28) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    setShown("");
    if (!text) return;
    if (skip) {
      setShown(text);
      return;
    }
    let i = 0;
    const id = setInterval(() => { 
      i++; 
      setShown(text.slice(0, i)); 
      if (i >= text.length) clearInterval(id); 
    }, speed);
    return () => clearInterval(id);
  }, [text, speed, skip]);

  useEffect(() => {
    if (skip && text) setShown(text);
  }, [skip, text]);

  return shown;
}

// ============================================================
//  Book Cover (modal)
// ============================================================
function PixelBookCover({ book, typeColors }) {
  return (
    <a href={book.link || "#"} target="_blank" rel="noopener noreferrer" style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 8px", background: "rgba(0,0,0,0.25)", borderRadius: 2, border: "2px solid rgba(255,255,255,0.1)", textDecoration: "none", transition: "transform 0.1s, background 0.1s" }} onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.1)"; e.currentTarget.style.transform = "translateX(2px)"; }} onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(0,0,0,0.25)"; e.currentTarget.style.transform = "translateX(0)"; }}>
      <div style={{
        width: 28, height: 40, flexShrink: 0, imageRendering: "auto", borderRadius: 1,
        border: "1px solid #1a1b2e",
        background: book.coverUrl ? `url(${book.coverUrl}) center/cover no-repeat` : `linear-gradient(180deg, ${typeColors.primary} 0%, ${typeColors.dark} 100%)`,
        position: "relative", boxShadow: "1px 1px 0 rgba(0,0,0,0.4)",
      }}>
        {!book.coverUrl && (<>
          <div style={{ position: "absolute", top: 2, left: 2, right: 2, height: 1, background: "rgba(255,255,255,0.4)" }} />
          <div style={{ position: "absolute", top: 5, left: 3, right: 3, height: 1, background: "rgba(255,255,255,0.25)" }} />
          <div style={{ position: "absolute", bottom: 3, left: 2, right: 2, height: 1, background: "rgba(255,255,255,0.3)" }} />
        </>)}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 12, color: "#f4e8d0", lineHeight: 1.6, wordWrap: "break-word" }}>{book.title}</div>
        <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 10, opacity: 0.6, color: "#f4e8d0", marginTop: 4 }}>{book.author}</div>
      </div>
    </a>
  );
}

// ============================================================
// ============================================================
//  Decorations
// ============================================================
const LIB_SHEETS = [SHEETS.innerZelda.src, SHEETS.floorsRpg.src, SHEETS.buildingsRpg.src, SHEETS.indoorsRpg.src];

function paintLibraryTile(ctx, [inner, floors, br, ir], { r, c, tile, x, y, map, cols, rows }) {
  if (tile === 0) return;
  if (tile === 2) {
    paintZeldaWall(ctx, inner, br, { r, c, map, cols, rows, wallCode: 2 });
    return;
  }
  // Clean straight dark-stained walnut wood floorboards (no diamond rug or wall blocks)
  const fc = 15 + (c % 2);
  const fr = 16 + (r % 2);
  ctx.drawImage(ir, fc * 16, fr * 16, 16, 16, x, y, TILE, TILE);
  ctx.fillStyle = "rgba(28, 16, 12, 0.28)";
  ctx.fillRect(x, y, TILE, TILE);
  if ((r + c) % 2 === 0) {
    ctx.fillStyle = "rgba(24, 14, 10, 0.35)";
    ctx.fillRect(x + ((r * 11 + c * 5) % 22) + 4, y + 8, 2, 8);
  }

  if (tile === 3) {
    const up = map[r - 1]?.[c] === 3;
    const dn = map[r + 1]?.[c] === 3;
    const lf = map[r]?.[c - 1] === 3;
    const rt = map[r]?.[c + 1] === 3;
    const rc = !lf ? 7 : !rt ? 10 : 8 + (c % 2);
    const rr = !up ? 9 : !dn ? 12 : 10 + (r % 2);
    ctx.drawImage(floors, rc * 16, rr * 16, 16, 16, x, y, TILE, TILE);
  }
}

function PixelLantern({ col, row }) {
  return (
    <div style={{ position: "absolute", left: col * TILE, top: row * TILE - 4, zIndex: row * 10 + 1, pointerEvents: "none" }}>
      <PixelSprite name="torchWall" scale={1} />
    </div>
  );
}

function ReadingDesk({ col, row }) {
  return (
    <div style={{ position: "absolute", left: col * TILE - 16, top: row * TILE - 20, zIndex: row * 10, pointerEvents: "none" }}>
      <div style={{ position: "relative" }}>
        <PixelSprite name="libDesk" scale={1} />
        <PixelSprite name="libOpenBook" scale={1} style={{ position: "absolute", left: 24, top: 18 }} />
      </div>
    </div>
  );
}

function PixelGlobe({ col, row }) {
  return (
    <div style={{ position: "absolute", left: col * TILE, top: row * TILE, zIndex: row * 10, pointerEvents: "none" }}>
      <PixelSprite name="libGlobe" scale={2} />
    </div>
  );
}

function PixelChair({ col, row }) {
  return (
    <div style={{ position: "absolute", left: col * TILE, top: row * TILE - 4, zIndex: row * 10, pointerEvents: "none" }}>
      <PixelSprite name="libChair" scale={1} />
    </div>
  );
}

const StaticWorld = memo(() => (
  <>
    <InteriorTilemapCanvas
      map={MAP}
      cols={MAP_COLS}
      rows={MAP_ROWS}
      sheets={LIB_SHEETS}
      paintTile={paintLibraryTile}
    />

    {/* Grand Triple-Bay Illuminated Library Window centered above the crimson carpet (cols 5.5..8.5, x=176..272) */}
    <div style={{
      position: "absolute",
      left: 5.5 * TILE - 6,
      top: TILE - 11,
      width: 3 * TILE + 12,
      height: 15,
      background: "#3b2214",
      borderTop: "2px solid #7a4c2d",
      borderLeft: "2px solid #22120a",
      borderRight: "2px solid #22120a",
      boxShadow: "inset 0 2px 0 #5b3822",
      zIndex: 13,
      pointerEvents: "none",
    }} />
    <div style={{
      position: "absolute",
      left: 5.5 * TILE,
      top: TILE - 9,
      width: 3 * TILE,
      height: 41,
      display: "flex",
      zIndex: 15,
      pointerEvents: "none",
      filter: "drop-shadow(0 2px 0 rgba(0,0,0,0.45))",
    }}>
      <PixelSprite sheet="interior16" sx={136} sy={2} sw={32} sh={41} scale={1} />
      <PixelSprite sheet="interior16" sx={136} sy={2} sw={32} sh={41} scale={1} />
      <PixelSprite sheet="interior16" sx={136} sy={2} sw={32} sh={41} scale={1} />
      {/* Plush red velvet side drapes framing the grand bay window */}
      <PixelSprite sheet="interior16" sx={126} sy={78} sw={11} sh={44} scale={1} style={{ position: "absolute", left: -4, top: 0, zIndex: 2 }} />
      <PixelSprite sheet="interior16" sx={165} sy={78} sw={11} sh={44} scale={1} style={{ position: "absolute", right: -4, top: 0, zIndex: 2 }} />
    </div>

    {/* Three crisp sunlit window-pane beams pouring straight down from the window sill (x=176..272, y=60) */}
    <div style={{
      position: "absolute",
      top: TILE + 29,
      left: 5.5 * TILE - 18,
      width: 3 * TILE + 36,
      height: TILE * 5.2,
      background: "linear-gradient(to bottom, rgba(255, 240, 188, 0.24) 0%, rgba(255, 232, 165, 0.13) 55%, transparent 100%)",
      clipPath: "polygon(18px 0, calc(100% - 18px) 0, 100% 100%, 0 100%)",
      pointerEvents: "none",
      zIndex: 400,
    }}>
      {/* Subtle top mullion shadows directly under the wooden window sill bars, fading smoothly across the floor */}
      <div style={{ position: "absolute", left: "34%", top: 0, height: "42%", width: 2, background: "linear-gradient(to bottom, rgba(22, 14, 8, 0.18), transparent)" }} />
      <div style={{ position: "absolute", left: "66%", top: 0, height: "42%", width: 2, background: "linear-gradient(to bottom, rgba(22, 14, 8, 0.18), transparent)" }} />
    </div>

    {/* Handcrafted Props & Book-Lined Wall Alcoves seated inside row 1 & row 8 walls */}
    <PixelLantern col={1} row={1} />
    <PixelLantern col={12} row={1} />
    <PixelLantern col={16} row={8} />
    {/* Decorative wall bookcases flanking the grand window along upper wall (row 1) and alcove wall (row 8) */}
    <div style={{ position: "absolute", left: 3.3 * TILE, top: TILE + 4, zIndex: 14, pointerEvents: "none" }}>
      <PixelSprite name="libShelf1" scale={1} />
    </div>
    <div style={{ position: "absolute", left: 9.0 * TILE, top: TILE + 4, zIndex: 14, pointerEvents: "none" }}>
      <PixelSprite name="libShelf1" scale={1} />
    </div>
    <div style={{ position: "absolute", left: 13 * TILE, top: 8 * TILE + 2, zIndex: 82, pointerEvents: "none" }}>
      <PixelSprite name="libShelf1" scale={1} />
    </div>
    <div style={{ position: "absolute", left: 15 * TILE, top: 8 * TILE + 2, zIndex: 82, pointerEvents: "none" }}>
      <PixelSprite name="innPainting" scale={1} />
    </div>
    <div style={{ position: "absolute", left: 1 * TILE, top: 2 * TILE, zIndex: 20, pointerEvents: "none" }}>
      <PixelSprite name="libPlant" scale={1.15} />
    </div>
    <div style={{ position: "absolute", left: 18 * TILE, top: 8 * TILE + 4, zIndex: 90, pointerEvents: "none" }}>
      <PixelSprite name="libPlant" scale={1.15} />
    </div>
    <ReadingDesk col={10} row={3} />
    <PixelGlobe col={5} row={7} />
    <PixelChair col={3} row={8} />
    {/* Foyer Study Table & Globe so entry hall clearly reads as a Library */}
    <ReadingDesk col={10} row={11} />
    <PixelChair col={10} row={12} />
    <PixelGlobe col={13} row={11} />
  </>
));

// ============================================================
//  MAIN COMPONENT
// ============================================================
export default function LibraryScene() {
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

  const [nearShelf, setNearShelf] = useState(null);
  const [openShelf, setOpenShelf] = useState(null);

  const [phase, setPhase] = useState("intro");

  const [tourIndex, setTourIndex] = useState(-1);
  const [arrived, setArrived] = useState(true);
  
  const viewport = useViewport(isLandscape, isConsoleMinimized);
  const { scale, internalW, internalH } = viewport;
  const musicRef = useRef({ audioCtx: null, interval: null });

  // Web Audio Synth melody player callback
  const playStep = useCallback((stepIndex, vol, muted) => {
    if (muted || vol === 0) return;
    try {
      if (!musicRef.current.audioCtx) {
        musicRef.current.audioCtx = getSharedAudioCtx();
      }
      const ctx = musicRef.current.audioCtx;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      
      const progression = [
        [110.00, 130.81, 164.81, 196.00], // Am7
        [87.31, 130.81, 174.61, 261.63],  // Fmaj7
        [130.81, 164.81, 196.00, 246.94], // Cmaj7
        [98.00, 146.83, 196.00, 246.94]   // G7
      ];
      
      const chordIdx = Math.floor(stepIndex / 8) % progression.length;
      const stepIdx = stepIndex % 8;
      const chord = progression[chordIdx];
      const time = ctx.currentTime;
      
      // Bass on step 0 and 4
      if (stepIdx === 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(chord[0], time);
        gain.gain.setValueAtTime(vol * 0.12, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.8);
      } else if (stepIdx === 4) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(chord[1], time);
        gain.gain.setValueAtTime(vol * 0.10, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.6);
      }
      
      // Cozy 8-bit pluck arpeggio melody
      const pattern = [0, 1, 2, 3, 2, 1, 0, -1];
      const noteIdx = pattern[stepIdx];
      if (noteIdx !== -1) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        const f = chord[noteIdx] * (stepIdx > 4 ? 2 : 1.5);
        osc.frequency.setValueAtTime(f, time);
        gain.gain.setValueAtTime(vol * 0.04, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.16);
      }
    } catch (e) {
      console.error("Audio synth error", e);
    }
  }, []);

  // Sync Audio interval
  useEffect(() => {
    if (!musicPlaying) {
      if (musicRef.current.interval) {
        clearInterval(musicRef.current.interval);
        musicRef.current.interval = null;
      }
      return;
    }
    let step = 0;
    const ms = Math.round(240 / speedMultiplier);
    musicRef.current.interval = setInterval(() => {
      playStep(step, musicVolume, musicMuted);
      step++;
    }, ms);
    return () => {
      if (musicRef.current.interval) {
        clearInterval(musicRef.current.interval);
      }
    };
  }, [musicPlaying, musicVolume, musicMuted, speedMultiplier, playStep]);
  const [shelves, setShelves] = useState(() => {
    const pre = getPrefetchedGoodreads();
    if (Array.isArray(pre)) {
      return SHELF_LAYOUT.map(layout => {
        const apiData = pre.find(d => d.id === layout.id) || { count: 0, books: [], label: layout.id, type: "normal" };
        return { ...layout, ...apiData };
      });
    }
    return SHELF_LAYOUT.map(l => ({ ...l, label: "Loading...", count: 0, type: "normal", books: [] }));
  });

  const containerRef = useRef(null);
  const shelfScrollRef = useRef(null);
  const moveTimerRef = useRef(0);
  const keysRef = useRef({});
  const tourTimerRef = useRef(null);
  const arriveTimeoutRef = useRef(null);

  // ---- Fetch Pre-synced Goodreads Data (skip if preloaded during LoadingScreen) ----
  useEffect(() => {
    if (getPrefetchedGoodreads()) return;
    async function fetchShelves() {
      const applyData = (data) => {
        const merged = SHELF_LAYOUT.map(layout => {
          const apiData = data.find(d => d.id === layout.id) || { count: 0, books: [], label: layout.id, type: "normal" };
          return { ...layout, ...apiData };
        });
        setShelves(merged);
      };
      try {
        const res = await fetch("/goodreads.json");
        if (!res.ok) throw new Error("Static goodreads.json unavailable");
        applyData(await res.json());
      } catch {
        try {
          const res = await fetch("/api/goodreads");
          if (!res.ok) throw new Error("API route failed");
          applyData(await res.json());
        } catch (fallbackErr) {
          console.error("Failed to load goodreads shelves:", fallbackErr);
        }
      }
    }
    fetchShelves();
  }, []);

  const introLine = "This is my library. Every shelf here syncs with my Goodreads. Walk up to one and press SPACE to see what's on it.";
  const outroLine = "That's all of them. Walk up to any shelf and press SPACE to browse.";
  const currentLine = phase === "intro" ? introLine
    : phase === "touring" ? (tourIndex >= 0 && tourIndex < SHELF_LAYOUT.length ? `[${shelves[tourIndex].label.toUpperCase()}]: ${SHELF_LAYOUT[tourIndex].line}` : outroLine)
    : "";
  const [skipTyping, setSkipTyping] = useState(false);
  const dialogueText = useTypewriter(phase !== "free" ? currentLine : "", skipTyping);

  useEffect(() => { setSkipTyping(false); }, [currentLine, phase]);

  const startTour = () => { setPhase("touring"); setTourIndex(0); setArrived(false); };
  const skipIntro = () => setPhase("free");
  const endTour = useCallback(() => { clearTimeout(arriveTimeoutRef.current); clearInterval(tourTimerRef.current); setPhase("free"); }, []);

  // ---- Check adjacency to shelves ----
  const checkNear = useCallback((col, row) => {
    for (const s of SHELF_LAYOUT) {
      const dc = Math.abs(s.col - col);
      const dr = Math.abs(s.row - row);
      if ((dc + dr) === 1 || (dc === 1 && dr === 1)) {
        setNearShelf(s.id);
        return;
      }
    }
    setNearShelf(null);
  }, []);

  
  const isWalkable = useCallback((c, r) => {
    if (c === EXIT_DOOR_COL && r === EXIT_DOOR_ROW) return true;
    return canWalk(c, r);
  }, []);

  const {  pos, setPos, facing, stepping, setPath, tapTarget , triggerAction } = usePlayerMovement({
    initialPos: START_POS,
    canWalk: isWalkable,
    speedMultiplier,
    isActive: phase === "free" && !openShelf && !isTransitioning,
    onMove: (nc, nr) => { 
      checkNear(nc, nr); 
      playWoodStep(); 
      if (nc === EXIT_DOOR_COL && nr === EXIT_DOOR_ROW) changeScene('village');
      return false; 
    },
    onAction: () => {
      const dc = Math.abs(NPC_POS.col - pos.col);
      const dr = Math.abs(NPC_POS.row - pos.row);
      if ((dc + dr) === 1 || (dc === 1 && dr === 1)) {
        setPhase("intro");
      } else if (nearShelf) {
        setOpenShelf(nearShelf);
      }
    },
    onCancel: () => setOpenShelf(null)
  });
  const worldRef = useRef(null);
  const handleWorldTap = useTapToMove(worldRef, pos, isWalkable, setPath, MAP_COLS, MAP_ROWS, phase === "free" && !isTransitioning);



  // ---- Keyboard & Audio Resume ----
  useEffect(() => {
    const resumeAudio = () => {
      if (!musicRef.current.audioCtx) {
        musicRef.current.audioCtx = getSharedAudioCtx();
      }
      if (musicRef.current.audioCtx.state === "suspended") {
        musicRef.current.audioCtx.resume();
      }
    };
    window.addEventListener("keydown", resumeAudio);
    window.addEventListener("click", resumeAudio);
    window.addEventListener("touchstart", resumeAudio);
    window.addEventListener("pointerdown", resumeAudio);
    const down = (e) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;

      // Allow movement keys to exit intro/tour mode
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        if (openShelf && (k === "arrowdown" || k === "s" || k === "arrowup" || k === "w")) {
          e.preventDefault();
          const scrollAmt = 60;
          if (shelfScrollRef.current) {
            if (k === "arrowdown" || k === "s") {
              shelfScrollRef.current.scrollTop += scrollAmt;
            } else {
              shelfScrollRef.current.scrollTop -= scrollAmt;
            }
          }
          return;
        }

        if (phase === "intro" || phase === "touring") {
          e.preventDefault();
          clearTimeout(arriveTimeoutRef.current);
          clearInterval(tourTimerRef.current);
          setPhase("free");
          return;
        }
      }

      if (phase === "intro") {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          setPhase("free");
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          setPhase("free");
          return;
        }
      }
      if (phase === "touring" && (e.key === " " || e.key === "Enter" || e.key === "Escape")) {
        e.preventDefault();
        if (e.key !== "Escape" && dialogueText.length < currentLine.length) {
          setSkipTyping(true);
          return;
        }
        clearTimeout(arriveTimeoutRef.current);
        clearInterval(tourTimerRef.current);
        setPhase("free");
        return;
      }

      if (phase !== "free") return;
      if ((e.key === "Enter" || e.key === " ") && nearShelf) {
        e.preventDefault();
        setOpenShelf(nearShelf);
      }
      if (e.key === "Escape") setOpenShelf(null);
    };
    const up = (e) => { keysRef.current[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { 
      window.removeEventListener("keydown", down); 
      window.removeEventListener("keyup", up); 
      window.removeEventListener("keydown", resumeAudio);
      window.removeEventListener("click", resumeAudio);
      window.removeEventListener("touchstart", resumeAudio);
      window.removeEventListener("pointerdown", resumeAudio);
    };
  }, [nearShelf, phase]);


  // ---- Tour auto-advance ----
  useEffect(() => {
    if (phase !== "touring" || !arrived) return;
    arriveTimeoutRef.current = setTimeout(() => {
      setTourIndex((i) => i + 1);
      setArrived(false);
    }, TOUR_PAUSE_MS / speedMultiplier);
    return () => clearTimeout(arriveTimeoutRef.current);
  }, [phase, arrived, speedMultiplier]);

  useEffect(() => {
    if (phase === "touring" && tourIndex >= SHELF_LAYOUT.length) {
      arriveTimeoutRef.current = setTimeout(() => setPhase("free"), TOUR_PAUSE_MS / speedMultiplier);
      return () => clearTimeout(arriveTimeoutRef.current);
    }
  }, [phase, tourIndex, speedMultiplier]);

  // ---- Tour pathfinding (BFS one-step-at-a-time) ----
  useEffect(() => {
    if (phase !== "touring" || arrived || tourIndex < 0 || tourIndex >= SHELF_LAYOUT.length) return;
    const target = SHELF_LAYOUT[tourIndex];
    const tc = target.tourCol, tr = target.tourRow;

    if (pos.col === tc && pos.row === tr) {
      setArrived(true);
      setStepping(false);
      if (target.id === "did-not-finish") {
        setFacing("up");
      } else {
        setFacing("up"); // default facing when reading shelf
      }
      checkNear(pos.col, pos.row);
      return;
    }

    const timer = setTimeout(() => {
      // Simple greedy step toward target
      const dc = Math.sign(tc - pos.col);
      const dr = Math.sign(tr - pos.row);
      
      let nc = pos.col, nr = pos.row;
      let moved = false;
      let newFacing = facing;

      // Try horizontal first, then vertical
      if (dc !== 0 && canWalk(pos.col + dc, pos.row)) {
        nc += dc;
        newFacing = dc > 0 ? "right" : "left";
        moved = true;
      } else if (dr !== 0 && canWalk(pos.col, pos.row + dr)) {
        nr += dr;
        newFacing = dr > 0 ? "down" : "up";
        moved = true;
      }

      if (moved) {
        setFacing(newFacing);
        setStepping(s => !s);
        setPos({ col: nc, row: nr });
        checkNear(nc, nr);
      } else {
        setArrived(true);
      }
    }, TOUR_MOVE_MS / speedMultiplier);

    return () => clearTimeout(timer);
  }, [phase, tourIndex, arrived, pos, speedMultiplier]);

  const activeShelf = shelves.find((s) => s.id === nearShelf);
  const modalShelf = shelves.find((s) => s.id === openShelf);
  const highlightedShelfId = phase === "touring" && tourIndex >= 0 && tourIndex < SHELF_LAYOUT.length
    ? SHELF_LAYOUT[tourIndex].id : nearShelf;

  // ---- Camera: center on player ----
  const playerRef = useRef(null);
  useSmoothPixelGrid({ pos, internalW, internalH, mapCols: MAP_COLS, mapRows: MAP_ROWS, speedMultiplier, worldRef, playerRef }); 
  
  const transitionTime = (0.14 / speedMultiplier).toFixed(2);

  const libKeycapStyle = { display: "inline-block", background: "#272b33", border: "1px solid #121418", borderBottomWidth: 2, boxShadow: "inset 1px 1px 0 #707887", padding: "1px 5px", fontFamily: "'Micro 5', monospace", color: "#f6e09a", margin: "0 2px", whiteSpace: "nowrap", textShadow: "none" };

  return (
    <div ref={containerRef} style={{
      position: "fixed", inset: 0,
      display: "flex", flexDirection: isLandscape ? "row" : "column",  
      background: "#05050a", overflow: "hidden", margin: 0, padding: 0,
      fontFamily: "'Micro 5', monospace", color: "#f4e8d0", userSelect: "none",
      
      boxSizing: "border-box", height: "100dvh", width: "100dvw", }}>
      <title>Reading List | Saad Ibra</title>
      <meta name="description" content="Browse my personal library and reading list, synced directly with my Goodreads profile." />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", paddingBottom: isConsoleMinimized ? 64 : 0 }}>
      <style>{`
        body { margin: 0; padding: 0; overflow: hidden; background: #05050a; }
        @import url('https://fonts.googleapis.com/css2?family=Micro+5&display=swap');
        @keyframes shelfPulse { 0%,100%{opacity:0.6} 50%{opacity:1} }
        @keyframes lanternFlicker { 0%{opacity:0.8; transform: scale(0.95)} 100%{opacity:1; transform: scale(1.05)} }
        @keyframes dialogBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes dialogSlideIn { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes keycapGlow { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.4); } }
        @keyframes dustParticle { 0% { transform: translateY(0) scale(1); opacity: 0; } 50% { opacity: 0.6; } 100% { transform: translateY(-20px) scale(0.5); opacity: 0; } }
        .retro-scrollbar::-webkit-scrollbar { width: 12px; }
        .retro-scrollbar::-webkit-scrollbar-track { background: #0a0a18; border-left: 2px solid #1a1a28; }
        .retro-scrollbar::-webkit-scrollbar-thumb { background: #f4e8d0; border: 2px solid #1a1a28; border-radius: 0; }
        .retro-scrollbar::-webkit-scrollbar-thumb:hover { background: #fff; }
      `}</style>

      {/* Outer wrapper scales both game and UI perfectly */}
      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        transform: `scale(${scale})`, transformOrigin: "center",
        imageRendering: "pixelated",
      }}>
        {/* Scaled Game Container (4:3) */}
        <div style={{
          position: "relative", width: internalW, height: internalH,
          overflow: "hidden", background: "#000",
          boxShadow: "inset 0 0 8px rgba(0,0,0,0.8)",
          imageRendering: "pixelated",
        }}>
          {/* World container - moves opposite to camera */}
          <div ref={worldRef} onPointerDown={handleWorldTap} style={{
            position: "absolute",
            width: MAP_COLS * TILE, height: MAP_ROWS * TILE,
            transform: "translate(0px, 0px)", willChange: "transform", zIndex: 1
          }}>
            <TapMarker tapTarget={tapTarget} TILE={TILE} />

              <StaticWorld />


            {/* Shelves */}
            {shelves.map((s) => (
              <PixelShelf
                key={s.id}
                shelf={s}
                isNear={highlightedShelfId === s.id}
              />
            ))}

            {/* Exit Door */}
            <ExitDoor col={EXIT_DOOR_COL} row={EXIT_DOOR_ROW} />

            {/* NPC Saad */}
            <div style={{
              position: "absolute",
              left: NPC_POS.col * TILE,
              top: NPC_POS.row * TILE,
              width: TILE, height: TILE,
              display: "flex", alignItems: "center", justifyContent: "center",
              zIndex: NPC_POS.row * 10,
              filter: (Math.abs(NPC_POS.col - pos.col) <= 1 && Math.abs(NPC_POS.row - pos.row) <= 1 && phase === "free") ? "drop-shadow(0 0 6px rgba(244,216,120,0.5))" : "none",
              transition: "filter 0.2s",
            }}>
              <SaadSprite direction="right" />
            </div>

            {/* Player - always at grid position */}
             <div ref={playerRef} style={{
              position: "absolute",
              left: 0, top: 0, willChange: "transform",
              width: TILE, height: TILE,
              display: "flex", alignItems: "center", justifyContent: "center",
              zIndex: pos.row * 10 + 5,
              
            }}>
              <PlayerSprite direction={facing} stepping={stepping} costume="casual" />
            </div>

            {/* Vignette on world */}
            <div style={{
              position: "absolute", inset: 0, pointerEvents: "none",
              background: "radial-gradient(circle at 50% 50%, transparent 40%, rgba(0,0,0,0.4) 100%)",
            }} />
          </div>

          <button onClick={() => changeScene('village')} style={{
            position: "absolute", top: 8, left: 8,
            fontFamily: "'Micro 5', monospace", fontSize: 12,
            background: "#1a2b1a", color: "#eef7f2", border: "2px solid #eef7f2",
            padding: "4px 8px", cursor: "pointer", borderRadius: 2, zIndex: 500,
            boxShadow: "0 2px 0 #060e08",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <ArrowLeft size={6} strokeWidth={3} /> VILLAGE
            </div>
          </button>

          {/* Proximity prompt */}
          {phase === "free" && !openShelf && (activeShelf || (Math.abs(NPC_POS.col - pos.col) <= 1 && Math.abs(NPC_POS.row - pos.row) <= 1)) && (
            <div 
              onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); triggerAction(); }}
              style={{
              position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)",
              padding: "3px 10px",
              ...rpgFrameStyle("slab", { compact: true }),
              zIndex: 650, pointerEvents: "auto", cursor: "pointer", display: "flex", gap: 8, alignItems: "center",
            }}>
              <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, color: "#f3efe4", textShadow: "1px 1px 0 #171a20" }}>
                {activeShelf ? getShelfIcon(activeShelf.id, 8) : null}
                <span>{activeShelf ? activeShelf.label.toUpperCase() : "TALK TO SAAD"}</span>
              </div>
              <div style={{
                fontSize: 10, color: "#f6e09a", background: "#272b33", border: "1px solid #121418",
                boxShadow: "inset 1px 1px 0 #707887", padding: "1px 5px"
              }}>SPACE/A</div>
            </div>
          )}

          {/* Guide dialogue */}
          {phase !== "free" && (
            <div style={{
              position: "absolute", top: 16, left: 8, right: 8,
              padding: "10px 14px 8px",
              ...rpgFrameStyle("slab"),
              zIndex: 650,
            }}>
              <StoneCornerBolts />
              <div style={{ position: "absolute", top: -17, left: 46, background: "#2c313a", border: "2px solid #14161b", boxShadow: "inset 1px 1px 0 #8f98a8, inset -1px -1px 0 #1b1e24, 0 2px 0 #090a0d", padding: "1px 8px", fontSize: 13, color: "#f4dfb0", textShadow: "1px 1px 0 #14161b" }}>SAAD IBRA</div>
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
                  <div style={{ fontSize: 16, lineHeight: 2.0, minHeight: 30, color: "#f3efe4", textShadow: "1px 1px 0 #171a20" }}>
                    {renderControlText(dialogueText, libKeycapStyle)}
                    <span style={{ opacity: dialogueText.length < currentLine.length ? 1 : 0, animation: "dialogBlink 0.5s step-end infinite" }}>▊</span>
                  </div>
                  {phase === "intro" && dialogueText.length >= currentLine.length && (
                    <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
                      <button onClick={skipIntro} style={{ fontFamily: "'Micro 5', monospace", fontSize: 13, background: "#333944", color: "#f6ecd2", border: "2px solid #14161b", boxShadow: "inset 1px 1px 0 #8d96a6, inset -1px -1px 0 #1e222a, 0 2px 0 #0a0b0e", padding: "4px 10px", cursor: "pointer", display: "flex", alignItems: "center" }}>
                        <span style={{ fontSize: 9, color: "#f0d486", marginRight: 6, background: "#1f232a", padding: "1px 4px" }}>SPACE</span>
                        GOT IT
                      </button>
                    </div>
                  )}
                  {phase === "touring" && (
                    <button onClick={endTour} style={{ fontFamily: "'Micro 5', monospace", fontSize: 12, background: "transparent", color: "#f0d486", border: "none", padding: "4px 0 0", cursor: "pointer", textDecoration: "underline", display: "flex", alignItems: "center" }}>
                      <span style={{ fontSize: 8, color: "#f6e09a", marginRight: 4, background: "#272b33", border: "1px solid #121418", padding: "1px 3px" }}>ESC</span>
                      skip tour &gt;
                    </button>
                  )}
                </div>
              </div>
              {phase === "touring" && dialogueText.length >= currentLine.length && (
                <div style={{ position: "absolute", right: 12, bottom: 8, fontSize: 18, animation: "dialogBlink 0.8s step-end infinite", color: "#f0d486" }}>v</div>
              )}
            </div>
          )}

          {/* Modal */}
          {modalShelf && (
            <div onClick={() => setOpenShelf(null)} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 700, imageRendering: "pixelated" }}>
              <div ref={shelfScrollRef} className="retro-scrollbar" onClick={(e) => e.stopPropagation()} style={{ background: "#1a1a28", border: "4px solid #f4e8d0", borderRadius: 2, width: 340, maxWidth: "95%", maxHeight: "90%", overflowY: "auto", overflowX: "hidden", boxShadow: "0 0 0 2px #1a1a28, 0 0 0 6px #888, 0 10px 30px rgba(0,0,0,0.8)" }}>
                <div style={{ padding: "8px 12px", background: TYPE_COLORS[modalShelf.type].primary, borderBottom: `3px solid ${TYPE_COLORS[modalShelf.type].dark}`, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 10 }}>
                  <div style={{ fontSize: 14, color: "#fff", textShadow: `1px 1px 0 ${TYPE_COLORS[modalShelf.type].dark}`, display: "flex", alignItems: "center", gap: 6 }}>
                    {getShelfIcon(modalShelf.id, 10)} {modalShelf.label.toUpperCase()}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ fontSize: 12, color: "#fff", opacity: 0.8, background: "rgba(0,0,0,0.3)", padding: "2px 6px", borderRadius: 2 }}>{modalShelf.count} BOOK{modalShelf.count === 1 ? "" : "S"}</div>
                    <button onClick={() => setOpenShelf(null)} style={{ fontFamily: "'Micro 5', monospace", fontSize: 12, background: "#d04040", color: "#fff", border: "2px solid #f4e8d0", padding: "2px 4px", borderRadius: 2, cursor: "pointer", boxShadow: "0 2px 0 #802020", imageRendering: "pixelated", display: "flex", alignItems: "center", justifyContent: "center" }} aria-label="Close">X</button>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, padding: 8 }}>
                  {modalShelf.books.map((b, i) => <PixelBookCover key={i} book={b} typeColors={TYPE_COLORS[modalShelf.type]} />)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      </div>
      {/* ── CONTROL BAR ── */}
      <ControlBar />
    </div>
  );
}
