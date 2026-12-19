"use client";
import React, { useState, useEffect, useRef, memo, useMemo, useCallback } from "react";
import { useGame } from '../context/GameContext.jsx';
import { useSmoothPixelGrid } from '../hooks/useSmoothPixelGrid.js';
import { useViewport } from '../hooks/useViewport.js';
import { getSharedAudioCtx } from '../engine/sfx.js';
import { getPrefetchedGithub } from '../engine/assetLoader.js';
import { renderControlText } from '../utils/renderControls';
import { ArrowLeft, Terminal, ScrollText, Lock, Hexagon, Star } from "lucide-react";
import { TILE } from '../engine/constants';
import { useTapToMove, TapMarker } from '../hooks/useTapToMove.jsx';
import RelatrixTerminal from '../components/RelatrixTerminal.jsx';
import RelatrixModal from '../components/RelatrixModal.jsx';
import { usePlayerMovement } from '../hooks/usePlayerMovement';
import { playTileStep } from '../engine/sfx';
import PlayerSprite from '../components/sprites/PlayerSprite';
import ControlBar from '../components/ui/ControlBar';
import ExitDoor from '../components/sprites/ExitDoor';
import SaadSprite from '../components/sprites/SaadSprite';
import PixelSprite from '../components/sprites/PixelSprite';
import InteriorTilemapCanvas from '../components/ui/InteriorTilemapCanvas';
import { rpgFrameStyle, StoneCornerBolts } from '../components/ui/DialogueBox';
import { SHEETS } from '../engine/spriteAtlas';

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
        <h2>Lab Crashed!</h2>
        <pre style={{ fontSize: 20, whiteSpace: "pre-wrap" }}>{this.state.error?.toString()}</pre>
        <button onClick={() => window.location.reload()} style={{ padding: 10, marginTop: 20 }}>Reload</button>
      </div>;
    }
    return this.props.children;
  }
}


// ============================================================
//  DYNAMIC LAB LAYOUT GENERATOR
//  Creates an L-shaped room that grows with your repo count.
//  Public repos line the top wall; private vault hangs off bottom-right.
// ============================================================
function generateLabLayout(publicRepos, privateRepos) {
  const pubCount = publicRepos.length;
  const privCount = privateRepos.length;

  // Public wing width reserves clear space for ExitDoor corridor + Chalkboard + workbenches
  const pubWidth = Math.max(20, pubCount * 2 + 16);
  const pubHeight = 7; // rows 0–6; row 0 void, row 1 wall, rows 2–6 floor

  // Private vault: vertical wing attached at bottom-right
  const privHeight = privCount > 0 ? Math.max(6, privCount * 2 + 4) : 0;
  const privWidth  = privCount > 0 ? 7 : 0;
  const privStartCol = pubWidth - privWidth - 1;

  const totalCols = pubWidth;
  const totalRows = pubHeight + privHeight;

  // Build tile map (all void by default)
  const map = Array.from({ length: totalRows }, () => Array(totalCols).fill(0));

  // === PUBLIC WING ===
  for (let c = 1; c < pubWidth - 1; c++) map[1][c] = 2; // top wall
  for (let r = 2; r <= 6; r++)
    for (let c = 1; c < pubWidth - 1; c++) map[r][c] = 1;
  // Rubber safety mat strip in the middle rows
  for (let r = 4; r <= 5; r++)
    for (let c = 3; c < pubWidth - 3; c++)
      if (map[r][c] === 1) map[r][c] = 3;

  // === PRIVATE VAULT (L-shape extension) ===
  // Seamlessly connects to public wing at row 6
  if (privCount > 0) {
    for (let r = 6; r < totalRows - 1; r++)
      for (let c = privStartCol; c < totalCols - 1; c++)
        if (map[r][c] === 0) map[r][c] = 1;
  }

  // Reserve central ExitDoor bay (startCol ± 2) and Chalkboard bay (chalkCol ± 1) clear of terminals
  const startCol = Math.floor(pubWidth / 2);
  const chalkCol = Math.max(2, pubWidth - 4);
  const stations = [{
    id: "chalkboard", col: chalkCol, row: 1,
    label: "GitHub Profile", line: "github.com/saad-ibra",
    isPrivate: false, repoData: null,
  }];

  stations.push({
    id: "relatrix", col: 1, row: 5,
    label: "Relatrix Protocol", line: "Initialize Gray Matter",
    isPrivate: false, repoData: null,
  });

  const pubCols = [];
  for (let c = 2; c < pubWidth - 2; c += 2) {
    if (Math.abs(c - startCol) <= 2) continue;
    if (Math.abs(c - chalkCol) <= 1) continue;
    pubCols.push(c);
  }

  publicRepos.slice(0, pubCols.length).forEach((repo, i) => {
    stations.push({
      id: `pub-${i}`, col: pubCols[i], row: 2,
      label: repo.name,
      line: repo.description || repo.name,
      isPrivate: false, repoData: repo,
    });
  });

  // Private terminals along right wall of vault
  privateRepos.forEach((repo, i) => {
    const col = totalCols - 2;
    const row = pubHeight + 1 + i * 2;
    if (row < totalRows - 2) {
      stations.push({
        id: `priv-${i}`, col, row,
        label: repo.name,
        line: `CLASSIFIED: ${repo.name}`,
        isPrivate: true, repoData: repo,
      });
    }
  });

  const stationTiles = new Set(stations.map(s => `${s.col},${s.row}`));
  const startPos = { col: startCol, row: 4 };

  return { map, totalCols, totalRows, stations, stationTiles, startPos, chalkCol };
}

function isLayoutWalkable(layout, col, row) {
  if (row < 0 || row >= layout.totalRows || col < 0 || col >= layout.totalCols) return false;
  const t = layout.map[row][col];
  return t === 1 || t === 3;
}
function canLayoutWalk(layout, col, row) {
  if (layout.stationTiles.has(`${col},${row}`)) return false;
  return isLayoutWalkable(layout, col, row);
}

// ============================================================
//  CHALKBOARD  — interactable; subtle glow when player is near
//  Link is chalk text — no separate button
// ============================================================
function Chalkboard({ stats, isNear, chalkCol }) {
  const [hovered, setHovered] = useState(false);
  const active = isNear || hovered;
  const boardW = 4 * TILE;
  const left   = chalkCol * TILE - boardW / 2 + TILE / 2;
  return (
    <ErrorBoundary>
    <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} style={{
      position: "absolute",
      left, top: TILE - 12,
      width: boardW, height: 60,
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 15, cursor: "pointer",
      filter: active ? "brightness(1.15) drop-shadow(0 0 8px rgba(96,255,192,0.45))" : "drop-shadow(0 4px 6px rgba(0,0,0,0.55))",
    }}>
      <PixelSprite sheet="labStuff" sx={26 * 16} sy={11 * 16} sw={48} sh={32} width={116} height={60} style={{ position: "relative" }}>
        <div style={{
          position: "absolute", inset: "6px 8px",
          background: "rgba(6, 20, 30, 0.78)",
          border: `1px solid ${active ? "#60ffc0" : "#2b5268"}`,
          display: "flex", flexDirection: "column", justifyContent: "center",
          padding: "2px 6px", fontFamily: "'Micro 5', monospace", color: "#c4f0e8",
        }}>
          <div style={{ fontSize: 9, textAlign: "center", borderBottom: "1px solid rgba(96,255,192,0.25)", paddingBottom: 1, marginBottom: 2 }}>
            EXPERIMENTS LOG
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 8.5, marginBottom: 2 }}>
            <span style={{ color: "#60ffc0" }}>PUB {stats.public}</span>
            <span style={{ color: "#ff8888" }}>PRIV {stats.private}</span>
          </div>
          <div style={{ fontSize: 8, textAlign: "center", color: active ? "#60ffc0" : "#7aa0b0" }}>
            {active ? "SPACE/A OPEN GITHUB" : "github / saad-ibra"}
          </div>
        </div>
      </PixelSprite>
    </div>
    </ErrorBoundary>
  );
}

// ============================================================
//  CHALKBOARD MODAL — EKG GitHub Contributions
// ============================================================
function ChalkboardModal({ commitStats, onClose }) {
  const width = 280;
  const height = 180;
  const rowHeight = 32;

  // Render the SVG lines
  const renderEKG = () => {
    if (!commitStats || !commitStats.years) return null;
    
    const { years, maxMonth } = commitStats;
    const maxCommits = maxMonth?.commits || 1; // avoid div by 0

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: "visible" }}>
        {/* Draw subtle grid lines for months */}
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={`grid-${i}`} x1={i * (width / 11)} y1={0} x2={i * (width / 11)} y2={height} stroke="rgba(196,232,188,0.1)" strokeDasharray="2 4" />
        ))}
        
        {years.map((yearData, yearIndex) => {
          const baseY = (yearIndex * rowHeight) + 30;
          let points = "";
          let peakPoint = null;
          
          const currentYear = new Date().getFullYear();
          const currentMonth = new Date().getMonth();

          yearData.months.forEach((commits, i) => {
            // Do not draw lines for months in the future
            if (yearData.year === currentYear && i > currentMonth) return;

            const x = i * (width / 11);
            // Spike height relative to max commits, capped at 25px max height
            const spikeHeight = commits === 0 ? 0 : (commits / maxCommits) * 25;
            const y = baseY - spikeHeight;
            points += `${x},${y} `;

            if (yearData.year === maxMonth.year && i === maxMonth.monthIndex) {
              peakPoint = { x, y };
            }
          });

          return (
            <g key={yearData.year}>
              {/* Year label */}
              <text x={0} y={baseY - 2} fill="rgba(196,232,188,0.5)" fontSize={5} fontFamily="'Micro 5', monospace">{yearData.year}</text>
              {/* Heartbeat line */}
              <polyline points={points} fill="none" stroke="#c4e8bc" strokeWidth={1.5} strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 2px rgba(196,232,188,0.4))" }} />
              {/* Peak marker */}
              {peakPoint && (
                <circle cx={peakPoint.x} cy={peakPoint.y} r={2.5} fill="#ffd060" style={{ filter: "drop-shadow(0 0 4px #ffd060)" }} />
              )}
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "absolute", inset: 0,
        background: "rgba(0,0,0,0.92)",
        display: "flex", alignItems: "center", justifyContent: "center", zIndex: 600,
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: "#162820", border: "4px solid #4a3018", borderRadius: 4,
          width: 320, maxWidth: "95%",
          boxShadow: "inset 0 0 10px rgba(0,0,0,0.8), 0 12px 32px rgba(0,0,0,0.95)",
          padding: 16,
          display: "flex", flexDirection: "column", alignItems: "center",
        }}
      >
        <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
          <div>
            <div style={{ color: "#c4e8bc", fontSize: 12, fontFamily: "'Micro 5', monospace" }}>GITHUB ACTIVITY</div>
            <a href="https://github.com/saad-ibra" target="_blank" rel="noopener noreferrer" style={{ color: "#b0f0b8", fontSize: 12, textDecoration: "underline", fontFamily: "'Micro 5', monospace", marginTop: 6, display: "block" }}>
              github.com/saad-ibra
            </a>
          </div>
          <button onClick={onClose} style={{
            fontFamily: "'Micro 5', monospace", fontSize: 12,
            background: "#4a3018", color: "#c4e8bc", border: "none",
            padding: "4px 8px", borderRadius: 2, cursor: "pointer",
          }}>X</button>
        </div>

          <div style={{ position: "relative", background: "#0e1813", padding: "10px", borderRadius: 4, border: "2px solid #203828", width: "100%", boxSizing: "border-box" }}>
          {!commitStats ? (
            <div style={{ height: height, display: "flex", alignItems: "center", justifyContent: "center", color: "#c4e8bc", fontSize: 10, animation: "dialogBlink 1s infinite" }}>
              ANALYZING COMMITS...
            </div>
          ) : commitStats.error ? (
            <div style={{ height: height, display: "flex", alignItems: "center", justifyContent: "center", color: "#ff8888", fontSize: 8, textAlign: "center", lineHeight: "8px" }}>
              VITE_GITHUB_TOKEN REQUIRED<br/><br/>(ADD TO .env FOR EKG)
            </div>
          ) : (
            <>
              {renderEKG()}
              <div style={{ display: "flex", justifyContent: "space-between", color: "rgba(196,232,188,0.5)", fontSize: 8, fontFamily: "'Micro 5', monospace", marginTop: 4 }}>
                <span>JAN</span>
                <span>DEC</span>
              </div>
            </>
          )}
        </div>
        
        {commitStats && !commitStats.error && commitStats.maxMonth && (
          <div style={{ color: "#ffd060", fontSize: 8, fontFamily: "'Micro 5', monospace", marginTop: 12, textAlign: "center", opacity: 0.8 }}>
            ◆ BUSIEST MONTH: {['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][commitStats.maxMonth.monthIndex]} {commitStats.maxMonth.year} ({commitStats.maxMonth.commits} COMMITS)
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
//  REPO TERMINAL  — one per project, colour-coded per type
// ============================================================
function RepoTerminal({ station, isNear }) {
  const [hovered, setHovered] = useState(false);
  const active = isNear || hovered;
  const isPriv  = station.isPrivate;
  const glow    = isPriv ? "#ff5252" : "#00ffcc";
  const zIdx    = station.row * 10;
  const truncated = station.label.length > 7 ? station.label.slice(0, 6) + ".." : station.label;

  return (
    <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} style={{
      position: "absolute",
      left: station.col * TILE - 1,
      top: station.row * TILE - 12,
      width: TILE + 2, height: TILE + 14,
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end",
      zIndex: zIdx, cursor: "pointer",
      filter: active ? `brightness(1.18) drop-shadow(0 0 6px ${glow})` : "drop-shadow(0 3px 4px rgba(0,0,0,0.55))",
    }}>
      <div style={{
        fontSize: 7,
        fontFamily: "'Micro 5', monospace",
        color: glow,
        background: "rgba(8, 16, 26, 0.9)",
        border: `1px solid ${active ? glow : "#2b4258"}`,
        padding: "0 3px",
        marginBottom: 1,
        whiteSpace: "nowrap",
        letterSpacing: "0.3px",
      }}>
        {isPriv ? "PRIV" : truncated.toUpperCase()}
      </div>
      {isPriv ? (
        <PixelSprite sheet="labStuff" sx={17 * 16} sy={13 * 16} sw={48} sh={48} width={34} height={34} />
      ) : (
        <PixelSprite sheet="labStuff" sx={33 * 16} sy={9 * 16} sw={32} sh={48} width={30} height={42} />
      )}
    </div>
  );
}

// ============================================================
// ============================================================
export default function ChemistryLabScene() {
  const {
    isLandscape,
    changeScene,
    isTransitioning,
    speedMultiplier,
    musicPlaying,
    musicMuted,
    musicVolume,
    isConsoleMinimized,
  } = useGame();

  const prefetched = getPrefetchedGithub();
  const [repos, setRepos]             = useState(() => prefetched?.repos || []);
  const [stats, setStats]             = useState(() => prefetched?.stats || { public: 0, private: 0 });
  const [reposLoaded, setReposLoaded] = useState(() => Boolean(prefetched));
  const [commitStats, setCommitStats] = useState(() =>
    prefetched ? (prefetched.commitStats || { error: true }) : null
  );

  // Layout derived from live repos — regenerates automatically
  const labLayout = useMemo(() => {
    const pub  = repos.filter(r => !r.isPrivate);
    const priv = repos.filter(r =>  r.isPrivate);
    return generateLabLayout(pub, priv);
  }, [repos]);

  // Stable ref so the movement loop always has the latest layout
  const layoutRef = useRef(labLayout);
  useEffect(() => { layoutRef.current = labLayout; }, [labLayout]);

  const [nearStation,    setNearStation]    = useState(null);
  const [openStation,    setOpenStation]    = useState(null);
  const [phase,          setPhase]          = useState("intro");
  
  const viewport = useViewport(isLandscape, isConsoleMinimized);
  const { scale, internalW, internalH } = viewport;

  const musicRef    = useRef({ audioCtx: null, interval: null });
  const containerRef= useRef(null);
  const keysRef     = useRef({});

  // Re-centre player when layout changes (repos loaded → room grows)
  useEffect(() => {
    setPos(labLayout.startPos);
    setOpenStation(null);
    setNearStation(null);
  }, [labLayout]);

  // ---- Synth engine ----
  const playStep = useCallback((idx, vol, muted) => {
    if (muted || vol === 0) return;
    try {
      if (!musicRef.current.audioCtx)
        musicRef.current.audioCtx = getSharedAudioCtx();
      const ctx = musicRef.current.audioCtx;
      if (ctx.state === "suspended") ctx.resume();

      const prog = [
        [130.81, 155.56, 196, 233.08],
        [87.31, 103.83, 130.81, 155.56],
        [98, 116.54, 146.83, 196],
        [130.81, 155.56, 196, 246.94],
      ];
      const chord = prog[Math.floor(idx / 8) % prog.length];
      const si = idx % 8;
      const t  = ctx.currentTime;

      const bass = ctx.createOscillator(), bG = ctx.createGain();
      bass.type = "triangle";
      let bf = chord[0] / 2;
      if (si === 2 || si === 6) bf = chord[2] / 2;
      if (si === 4) bf = chord[1] / 2;
      bass.frequency.setValueAtTime(bf, t);
      bG.gain.setValueAtTime(vol * 0.4, t);
      bG.gain.exponentialRampToValueAtTime(0.01, t + 0.35);
      bass.connect(bG); bG.connect(ctx.destination);
      bass.start(t); bass.stop(t + 0.38);

      if (si % 2 === 0) {
        const mel = ctx.createOscillator(), mG = ctx.createGain();
        mel.type = "square";
        let mn = chord[si % chord.length];
        if (si === 4) mn *= 1.5;
        mel.frequency.setValueAtTime(mn, t);
        mG.gain.setValueAtTime(vol * 0.15, t);
        mG.gain.exponentialRampToValueAtTime(0.005, t + 0.18);
        mel.connect(mG); mG.connect(ctx.destination);
        mel.start(t); mel.stop(t + 0.2);
      }
    } catch (_) {}
  }, []);

  // Music loop — interval tempo MATCHES speedMultiplier
  useEffect(() => {
    if (!musicPlaying) {
      if (musicRef.current.interval) clearInterval(musicRef.current.interval);
      return;
    }
    let step = 0;
    const ms = Math.round(240 / speedMultiplier); // faster at 2x, slower at 1x
    musicRef.current.interval = setInterval(() => {
      playStep(step++, musicVolume, musicMuted);
    }, ms);
    return () => { if (musicRef.current.interval) clearInterval(musicRef.current.interval); };
  }, [musicPlaying, musicVolume, musicMuted, speedMultiplier, playStep]);

  // ---- Refresh GitHub snapshot if not already preloaded ----
  useEffect(() => {
    if (getPrefetchedGithub()) return;
    async function load() {
      try {
        const res = await fetch(`/github.json?t=${Date.now()}`);
        if (!res.ok) throw new Error(`Failed to fetch github.json: ${res.status}`);
        const data = await res.json();

        setRepos(data.repos || []);
        setStats(data.stats || { public: 0, private: 0 });
        
        if (data.commitStats) {
          setCommitStats(data.commitStats);
        } else {
          setCommitStats({ error: true });
        }

      } catch (e) {
        console.warn("Local GitHub fetch failed:", e);
        setCommitStats({ error: true });
      } finally {
        setReposLoaded(true);
      }
    }
    load();
  }, []);

  // ---- Responsive scale ----


  // ---- Proximity detection ----
  const checkNear = useCallback((col, row) => {
    for (const s of layoutRef.current.stations) {
      const dc = Math.abs(s.col - col), dr = Math.abs(s.row - row);
      if ((dc === 1 && dr === 0) || (dc === 0 && dr === 1)) { setNearStation(s.id); return; }
    }
    setNearStation(null);
  }, []);

  const {  pos, setPos, facing, stepping, setPath, tapTarget , triggerAction } = usePlayerMovement({
    initialPos: labLayout.startPos,
    canWalk: (c, r) => {
      if (c === layoutRef.current.startPos.col && r === 1) { return false; } // Door is unwalkable
      if (c === layoutRef.current.startPos.col + 2 && r === 3) return false;
      return canLayoutWalk(layoutRef.current, c, r);
    },
    onBump: (c, r) => {
      if (c === layoutRef.current.startPos.col && r === 1) { changeScene('village'); }
    },
    speedMultiplier,
    isActive: phase === "free" && !isTransitioning && !openStation,
    onMove: (c, r) => { checkNear(c, r); playTileStep(); return false; },
    onAction: () => {
      const npcCol = layoutRef.current.startPos.col + 2;
      const npcRow = 3;
      const dc = Math.abs(npcCol - pos.col);
      const dr = Math.abs(npcRow - pos.row);
      if ((dc + dr) === 1 || (dc === 1 && dr === 1)) {
        setPhase("intro");
      } else if (nearStation) {
        setOpenStation(nearStation);
      }
    },
    onCancel: () => setOpenStation(null)
  });
  const worldRef = useRef(null);
  const handleWorldTap = useTapToMove(worldRef, pos, (c, r) => canLayoutWalk(layoutRef.current, c, r), setPath, labLayout.totalCols, labLayout.totalRows, phase === "free" && !isTransitioning);



  // ---- Keyboard & Audio Resume ----
  useEffect(() => {
    const resume = () => {
      if (!musicRef.current.audioCtx) {
        musicRef.current.audioCtx = getSharedAudioCtx();
      }
      if (musicRef.current.audioCtx.state === "suspended") {
        musicRef.current.audioCtx.resume();
      }
    };
    window.addEventListener("keydown", resume);
    window.addEventListener("click",   resume);
    window.addEventListener("touchstart", resume);
    window.addEventListener("pointerdown", resume);

    const onDown = (e) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;

      // Allow movement keys to exit intro mode
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        if (phase === "intro") {
          e.preventDefault();
          setPhase("free");
          return;
        }
      }

      if (phase === "intro") {
        if (e.key === " " || e.key === "Enter" || e.key === "Escape") {
          e.preventDefault();
          setPhase("free");
          return;
        }
      }
      
      if (phase !== "free") return;
      if ((e.key === " " || e.key === "Enter") && nearStation) {
        e.preventDefault();
        setOpenStation(nearStation);
      }
      if (e.key === "Escape") setOpenStation(null);
    };
    const onUp = (e) => { keysRef.current[e.key.toLowerCase()] = false; };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup",   onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup",   onUp);
      window.removeEventListener("keydown", resume);
      window.removeEventListener("click",   resume);
      window.removeEventListener("touchstart", resume);
      window.removeEventListener("pointerdown", resume);
    };
  }, [nearStation, phase]);


  // ---- Camera (clamped to world bounds) ----
  const layout = labLayout;
  const playerRef = useRef(null);
  useSmoothPixelGrid({ pos, internalW, internalH, mapCols: layout.totalCols, mapRows: layout.totalRows, speedMultiplier, worldRef, playerRef }); 
  const tt   = (0.14 / speedMultiplier).toFixed(2);

  const activeStation    = layout.stations.find(s => s.id === nearStation);
  const openStationData  = layout.stations.find(s => s.id === openStation);
  const labKeycapStyle = { display: "inline-block", background: "#272b33", border: "1px solid #121418", borderBottomWidth: 2, boxShadow: "inset 1px 1px 0 #707887", padding: "1px 5px", fontFamily: "'Micro 5', monospace", color: "#8cf2ce", margin: "0 2px", whiteSpace: "nowrap", textShadow: "none" };
  const introLine        = reposLoaded
    ? `My lab. Every terminal connects to a GitHub repo. ${stats.public} public, ${stats.private} private. Walk up to one and press SPACE.`
    : "Pulling data from GitHub...";

  // ---- Render ----
  return (
    <div ref={containerRef} style={{
      position: "fixed", inset: 0,
      display: "flex", flexDirection: isLandscape ? "row" : "column",  
      background: "#060a0e", overflow: "hidden",
      fontFamily: "'Micro 5', monospace", userSelect: "none",  boxSizing: "border-box", height: "100dvh", width: "100dvw", }}>
      <title>Chemistry Lab | Saad Ibra</title>
      <meta name="description" content="Welcome to the Chemistry Lab. View my software engineering projects synced directly with GitHub." />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", paddingBottom: isConsoleMinimized ? 64 : 0 }}>
      <style>{`
        @keyframes dialogBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes dialogSlideIn { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes keycapGlow { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.4); } }
        .lab-scroll::-webkit-scrollbar { width:10px }
        .lab-scroll::-webkit-scrollbar-track { background:#0a1218 }
        .lab-scroll::-webkit-scrollbar-thumb { background:#c4e8bc }
      `}</style>

      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        transform: `scale(${scale})`, transformOrigin: "center",
        imageRendering: "pixelated",
      }}>

        {/* ── GAME VIEWPORT ── */}
        <div style={{
          position: "relative", width: internalW, height: internalH,
          overflow: "hidden", background: "#070e16",
          boxShadow: isConsoleMinimized ? "0 8px 32px rgba(0,0,0,0.9)" : "0 0 0 4px #1a2b3c, 0 8px 32px rgba(0,0,0,0.9)",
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
              sheets={useMemo(() => [SHEETS.labFloor.src, SHEETS.labWalls.src], [])}
              paintTile={useCallback((ctx, [labF, labW], { r, c, tile, x, y, map }) => {
                if (tile === 0) return;
                if (tile === 2) {
                  const below = map[r + 1]?.[c];
                  if (below === 1 || below === 3) {
                    const isVaultWall = r > 5;
                    if (c % 5 === 0) {
                      ctx.drawImage(labW, 6 * 16, 2 * 16, 16, 16, x, y, TILE, TILE);
                    } else {
                      ctx.drawImage(labW, (isVaultWall ? 1 : 2) * 16, (isVaultWall ? 11 : 1) * 16, 16, 16, x, y, TILE, TILE);
                    }
                  } else {
                    ctx.drawImage(labW, 0, 10 * 16, 16, 16, x, y, TILE, TILE);
                  }
                  return;
                }
                if (tile === 3) {
                  // Seamless perforated dark metallic grating (trimmed to exclude border dots)
                  ctx.drawImage(labF, 9 * 16 + 2, 17 * 16 + 2, 12, 12, x, y, TILE, TILE);
                  return;
                }
                // Seamless brushed steel floor panel crop inside (6, 17) avoiding grid seams
                ctx.drawImage(labF, 6 * 16 + 2, 16 * 16 + 6, 12, 12, x, y, TILE, TILE);
              }, [])}
            />

            {/* Clean symmetric laboratory wall benches flanking the clear central ExitDoor corridor */}
            <div style={{ position: "absolute", left: (layout.startPos.col - 1.95) * TILE, top: TILE + 2, zIndex: 14, pointerEvents: "none" }}>
              <PixelSprite name="labConsole" width={54} height={26} />
            </div>
            <div style={{ position: "absolute", left: (layout.startPos.col + 1.2) * TILE, top: TILE + 12, width: 64, height: 32, zIndex: 14, pointerEvents: "none" }}>
              <PixelSprite name="labBench" width={64} height={32} />
              <div style={{ position: "absolute", left: 8, top: -4 }}>
                <PixelSprite name="labFlasks" scale={1.1} />
              </div>
            </div>

            {/* Chalkboard */}
            <Chalkboard
              stats={stats}
              isNear={nearStation === "chalkboard"}
              chalkCol={layout.chalkCol}
            />

            {/* Individual repo terminals */}
            {layout.stations
              .filter(s => s.id !== "chalkboard" && s.id !== "relatrix")
              .map(s => (
                <RepoTerminal 
                  key={s.id} 
                  station={s} 
                  isNear={nearStation === s.id} 
                />
              ))
            }
            
            {/* Special Relatrix Terminal */}
            {layout.stations.find(s => s.id === "relatrix") && (
              <RelatrixTerminal 
                station={layout.stations.find(s => s.id === "relatrix")}
                isNear={nearStation === "relatrix"}
              />
            )}

            {/* Exit Door */}
            <ExitDoor col={layout.startPos.col} row={1} variant="lab" />

            {/* NPC Saad */}
            <div style={{
              position: "absolute",
              left: (layout.startPos.col + 2) * TILE,
              top: 3 * TILE,
              width: TILE, height: TILE,
              display: "flex", alignItems: "center", justifyContent: "center",
              zIndex: 3 * 10,
              filter: (Math.abs((layout.startPos.col + 2) - pos.col) <= 1 && Math.abs(3 - pos.row) <= 1 && phase === "free") ? "drop-shadow(0 0 6px rgba(128,200,160,0.5))" : "none",
              transition: "filter 0.2s",
            }}>
              <SaadSprite direction="left" variant="lab" />
            </div>

            {/* Player — Y-depth sorted */}
            <div ref={playerRef} style={{
              position: "absolute",
              left: 0, top: 0, willChange: "transform",
              width: TILE, height: TILE,
              display: "flex", alignItems: "center", justifyContent: "center",
              zIndex: pos.row * 10 + 5,
              
            }}>
              <PlayerSprite direction={facing} stepping={stepping} costume="labcoat" />
            </div>

            {/* Vignette */}
            <div style={{
              position: "absolute", inset: 0, pointerEvents: "none",
              background: "radial-gradient(circle at 50% 40%, transparent 35%, rgba(0,0,0,0.5) 100%)",
            }} />
          </div>

          {/* CRT scanlines (above world, below UI) */}
          <div style={{
            position: "absolute", inset: 0, pointerEvents: "none", zIndex: 200,
            background: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.06) 2px,rgba(0,0,0,0.06) 4px)",
          }} />

          {/* ← VILLAGE button */}
          <button onClick={() => changeScene('village')} style={{
            position: "absolute", top: 32, left: 8,
            fontFamily: "'Micro 5', monospace", fontSize: 12,
            background: "#111e2a", color: "#eef7f2", border: "2px solid #eef7f2",
            padding: "4px 8px", cursor: "pointer", borderRadius: 2, zIndex: 500,
            boxShadow: "0 2px 0 #060e18",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <ArrowLeft size={6} strokeWidth={3} /> VILLAGE
            </div>
          </button>

          {/* Syncing indicator */}
          {!reposLoaded && (
            <div style={{
              position: "absolute", top: 8, right: 8, fontSize: 10,
              color: "#00ffcc", animation: "dialogBlink 0.7s step-end infinite", zIndex: 500,
            }}>SYNCING…</div>
          )}

          {/* Proximity prompt */}
          {phase === "free" && !openStation && (activeStation || (Math.abs((layout.startPos.col + 2) - pos.col) <= 1 && Math.abs(3 - pos.row) <= 1)) && (
            <div 
              onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); triggerAction(); }}
              style={{
              position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)",
              padding: "3px 10px",
              ...rpgFrameStyle("slab", { compact: true }),
              zIndex: 500, pointerEvents: "auto", cursor: "pointer",
              display: "flex", gap: 8, alignItems: "center",
              whiteSpace: "nowrap",
            }}>
              <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 10, color: activeStation ? (activeStation.id === "chalkboard" ? "#b0f0b8" : activeStation.isPrivate ? "#ff9b9b" : "#8cf2ce") : "#f3efe4", textShadow: "1px 1px 0 #171a20" }}>
                {activeStation ? (activeStation.id === "chalkboard" ? <ScrollText size={7} /> : <Terminal size={7} />) : null}
                <span>{activeStation ? activeStation.label.slice(0, 22).toUpperCase() : "TALK TO SAAD"}</span>
              </div>
              <div style={{
                fontSize: 10, color: "#8cf2ce", background: "#272b33", border: "1px solid #121418",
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
                padding: "1px 8px", fontSize: 13, color: "#8cf2ce", textShadow: "1px 1px 0 #14161b",
              }}>SAAD IBRA</div>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <div style={{
                  width: 32, height: 36, minWidth: 32,
                  background: "#23272f", border: "2px solid #14161b",
                  boxShadow: "inset 2px 2px 0 #15171c, inset -1px -1px 0 #737c8b",
                  display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", marginTop: 2,
                }}>
                  <PixelSprite sheet="heroZelda" sx={0} sy={2} sw={16} sh={24} scale={1.75} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, lineHeight: 2.0, minHeight: 28, color: "#f3efe4", textShadow: "1px 1px 0 #171a20" }}>
                    {renderControlText(introLine, labKeycapStyle)}
                    <span style={{ animation: "dialogBlink 0.5s step-end infinite" }}>▊</span>
                  </div>
                  <div style={{ marginTop: 6, display: "flex", justifyContent: "flex-end" }}>
                    <button
                      onClick={() => setPhase("free")}
                      style={{
                        fontFamily: "'Micro 5', monospace", fontSize: 13,
                        background: "#333944", color: "#f6ecd2", border: "2px solid #14161b",
                        boxShadow: "inset 1px 1px 0 #8d96a6, inset -1px -1px 0 #1e222a, 0 2px 0 #0a0b0e",
                        padding: "4px 10px", cursor: "pointer", display: "flex", alignItems: "center"
                      }}
                    >
                      <span style={{ fontSize: 9, color: "#8cf2ce", marginRight: 6, background: "#1f232a", padding: "1px 4px" }}>SPACE/A</span>
                      ENTER LAB
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Chalkboard Modal */}
          {openStation === "chalkboard" && (
            <ChalkboardModal commitStats={commitStats} onClose={() => setOpenStation(null)} />
          )}
          
          {openStation === "relatrix" && (
            <RelatrixModal onClose={() => setOpenStation(null)} />
          )}

          {/* Repo detail modal — one per repo, focused */}
          {openStation && openStation !== "chalkboard" && openStation !== "relatrix" && openStationData && (
            <div
              onClick={() => setOpenStation(null)}
              style={{
                position: "absolute", inset: 0,
                background: "rgba(0,0,0,0.92)",
                display: "flex", alignItems: "center", justifyContent: "center", zIndex: 600,
              }}
            >
              <div
                onClick={e => e.stopPropagation()}
                className="lab-scroll"
                style={{
                  background: "#0a1218", border: "4px solid #eef7f2", borderRadius: 2,
                  width: 300, maxWidth: "95%",
                  boxShadow: "0 0 0 2px #0a1218, 0 0 0 6px #2e4460, 0 12px 32px rgba(0,0,0,0.95)",
                  overflow: "hidden",
                }}
              >
                {/* Modal header */}
                <div style={{
                  padding: "8px 12px",
                  background: openStationData.isPrivate ? "#6e0e18" : "#065038",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                }}>
                  <div style={{ fontSize: 12.5, color: "#fff", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 6 }}>
                    {openStationData.isPrivate ? <Lock size={10} /> : <Hexagon size={10} />} {openStationData.label}
                  </div>
                  <button onClick={() => setOpenStation(null)} style={{
                    fontFamily: "'Micro 5', monospace", fontSize: 12,
                    background: "#c03030", color: "#fff", border: "2px solid #eef7f2",
                    padding: "2px 5px", borderRadius: 2, cursor: "pointer",
                  }}>X</button>
                </div>

                {/* Modal body */}
                <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
                  {openStationData.isPrivate ? (
                    <>
                      <div style={{ fontSize: 10.5, color: "#ff8080", textAlign: "center" }}>ACCESS RESTRICTED</div>
                      <div style={{ fontSize: 8.5, color: "#7090a0", textAlign: "center", lineHeight: "9px" }}>
                        Private repository — name only visible
                      </div>
                    </>
                  ) : (
                    <>
                      {openStationData.repoData?.description && (
                        <div style={{ fontSize: 8.5, color: "#90b8c8", lineHeight: "9px" }}>
                          {openStationData.repoData.description}
                        </div>
                      )}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        {openStationData.repoData?.language && (
                          <span style={{ fontSize: 10, color: "#60889a" }}>
                            {openStationData.repoData.language}
                          </span>
                        )}
                        {openStationData.repoData?.stars > 0 && (
                          <span style={{ fontSize: 10, color: "#ffd060", display: "flex", alignItems: "center", gap: 4 }}>
                            <Star size={7} /> {openStationData.repoData.stars}
                          </span>
                        )}
                      </div>
                      {openStationData.repoData?.url && (
                        <a
                          href={openStationData.repoData.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "block", textAlign: "center", fontSize: 12,
                            color: "#00ffcc", background: "#051812",
                            border: "2px solid #00ffcc44", padding: "7px", borderRadius: 2,
                            textDecoration: "none",
                          }}
                        >
                          ⬡ VIEW ON GITHUB
                        </a>
                      )}
                    </>
                  )}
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
