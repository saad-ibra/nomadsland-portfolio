"use client";
import React, { useState, useEffect, useRef, memo, useMemo, useCallback } from "react";
import { useSmoothPixelGrid } from '../hooks/useSmoothPixelGrid.js';
import { useViewport } from '../hooks/useViewport.js';
import { getSharedAudioCtx } from '../engine/sfx.js';
import { ArrowLeft } from "lucide-react";
import { TILE } from '../engine/constants';
import PlayerSprite from "../components/sprites/PlayerSprite";
import SaadSprite from "../components/sprites/SaadSprite";
import PixelSprite from "../components/sprites/PixelSprite";
import InteriorTilemapCanvas, { paintZeldaWall } from "../components/ui/InteriorTilemapCanvas";
import ControlBar from "../components/ui/ControlBar";
import ExitDoor from "../components/sprites/ExitDoor";
import DialogueBox, { rpgFrameStyle } from "../components/ui/DialogueBox";
import { usePlayerMovement } from "../hooks/usePlayerMovement";
import { useTapToMove, TapMarker } from "../hooks/useTapToMove.jsx";
import { playWoodStep } from "../engine/sfx";
import { useGame } from '../context/GameContext.jsx';
import { SHEETS } from '../engine/spriteAtlas';

const MAP_COLS = 24;
const MAP_ROWS = 18;
const MAP = Array.from({ length: MAP_ROWS }, (_, r) => 
  Array.from({ length: MAP_COLS }, (_, c) => {
    if (r === 0 || r === MAP_ROWS - 1 || c === 0 || c === MAP_COLS - 1) return 2;
    if (c >= 6 && c <= 18 && r >= 6 && r <= 12) return 3;
    return 1;
  })
);

const NPC_POS = { col: 6, row: 8 };
const DIALOGUE_LINES = [
  "Welcome to the studio.",
  "Got a little 8-bit loop playing in the background.",
  "Take a look around. The mixing desk is visualizing the track right now."
];

function MusicRoomScene() {
  const { speedMultiplier, isLandscape, isTransitioning, changeScene, isConsoleMinimized, musicPlaying, musicMuted, musicVolume } = useGame();
  const viewport = useViewport(isLandscape, isConsoleMinimized);
  const { scale, internalW, internalH } = viewport;
  const [phase, setPhase] = useState("intro");
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const containerRef = useRef(null);
  const musicRef = useRef({ audioCtx: null, interval: null });

  // === CALM AMBIENT 8-BIT LOOP ===
  const playStep = useCallback((stepIndex, vol, muted) => {
    if (muted || vol === 0) return;
    try {
      if (!musicRef.current.audioCtx) musicRef.current.audioCtx = getSharedAudioCtx();
      const ctx = musicRef.current.audioCtx;
      if (ctx.state === "suspended") ctx.resume();

      // Soft, contemplative progression — Fmaj7 → Am7 → Dm7 → Em7
      const progression = [
        [87.31, 130.81, 164.81, 207.65],  // Fmaj7
        [110.00, 130.81, 164.81, 196.00], // Am7
        [73.42, 110.00, 146.83, 174.61],  // Dm7
        [82.41, 123.47, 155.56, 196.00]   // Em7
      ];

      const chordIdx = Math.floor(stepIndex / 8) % progression.length;
      const stepIdx = stepIndex % 8;
      const chord = progression[chordIdx];
      const time = ctx.currentTime;

      // Gentle bass — only on beat 0
      if (stepIdx === 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(chord[0], time);
        gain.gain.setValueAtTime(vol * 0.10, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 1.2);
      }

      // Soft arpeggio — slow ascending with rests
      const pattern = [0, -1, 1, 2, -1, 3, 2, -1];
      const noteIdx = pattern[stepIdx];
      if (noteIdx !== -1) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        const f = chord[noteIdx] * 2;
        osc.frequency.setValueAtTime(f, time);
        gain.gain.setValueAtTime(vol * 0.025, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.5);
      }
    } catch (e) { console.error("Audio error in MusicRoom:", e); }
  }, []);

  // Sync Audio interval — slower tempo for calm feel
  useEffect(() => {
    if (!musicPlaying) {
      if (musicRef.current.interval) {
        clearInterval(musicRef.current.interval);
        musicRef.current.interval = null;
      }
      return;
    }
    let step = 0;
    const ms = Math.round(360 / speedMultiplier);
    musicRef.current.interval = setInterval(() => {
      playStep(step, musicVolume, musicMuted);
      step++;
    }, ms);
    return () => {
      if (musicRef.current.interval) clearInterval(musicRef.current.interval);
    };
  }, [musicPlaying, musicVolume, musicMuted, speedMultiplier, playStep]);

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
    return () => {
      window.removeEventListener("keydown", resumeAudio);
      window.removeEventListener("click", resumeAudio);
      window.removeEventListener("touchstart", resumeAudio);
    };
  }, []);


  const isWalkable = (c, r) => {
    if (c === NPC_POS.col && r === NPC_POS.row) return false;
    if (c < 1 || c >= MAP_COLS - 1 || r < 1 || r >= MAP_ROWS - 1) return false;
    if (c >= 8 && c <= 13 && r >= 4 && r <= 5) return false;
    if ((c === 7 || c === 14) && r === 4) return false;
    if (c === 2 && r === 5) return false; // entry acoustic guitar stand
    if (c >= 5 && c <= 8 && r === 1) return false; // back wall lounge sofa + boombox
    if (c >= 18 && c <= 21 && r >= 12 && r <= 15) return false;
    if (c >= 3 && c <= 5 && r >= 13 && r <= 15) return false;
    if (c >= 20 && c <= 22 && r >= 2 && r <= 4) return false;
    return true;
  };

  const { pos, facing, stepping, setPath, tapTarget, triggerAction } = usePlayerMovement({
    initialPos: { col: 3, row: 2 },
    isActive: phase === "free" && !isTransitioning,
    canWalk: isWalkable,
    speedMultiplier,
    onBump: (c, r) => {
      if (c === 3 && r === 0) changeScene('village');
    },
    onMove: () => { playWoodStep(); return false; },
    onAction: () => {
      let checkR = pos.row; let checkC = pos.col;
      if (facing === "up") checkR--; else if (facing === "down") checkR++; else if (facing === "left") checkC--; else if (facing === "right") checkC++;
      if (checkC === NPC_POS.col && checkR === NPC_POS.row) {
        setDialogueIndex(0); setPhase("talking"); return;
      }
    }
  });

  const playerRef = useRef(null);
  const worldRef = useRef(null);
  useSmoothPixelGrid({ pos, internalW, internalH, mapCols: MAP_COLS, mapRows: MAP_ROWS, speedMultiplier, worldRef, playerRef });
  const handleWorldTap = useTapToMove(worldRef, pos, isWalkable, setPath, MAP_COLS, MAP_ROWS, phase === "free" && !isTransitioning);

  const activePrompt = useMemo(() => {
    if (phase !== "free" || isTransitioning) return null;
    let checkR = pos.row; let checkC = pos.col;
    if (facing === "up") checkR--; else if (facing === "down") checkR++; else if (facing === "left") checkC--; else if (facing === "right") checkC++;
    if (checkC === NPC_POS.col && checkR === NPC_POS.row) return "TALK TO SAAD";
    // Mixing desk: cols 8-13, rows 4-5  +  Speakers: col 7 row 4, col 14 row 4
    if (checkR >= 4 && checkR <= 5 && checkC >= 7 && checkC <= 14) return "MIXING DESK";
    // Entry acoustic stand: col 2, row 5
    if (checkC === 2 && checkR === 5) return "ACOUSTIC GUITAR";
    // Guitars: cols 3-5, rows 13-15
    if (checkC >= 3 && checkC <= 5 && checkR >= 13 && checkR <= 15) return "GUITARS";
    // Drum kit: cols 18-21, rows 12-15
    if (checkC >= 18 && checkC <= 21 && checkR >= 12 && checkR <= 15) return "DRUM KIT";
    // Vinyl crates: cols 20-22, rows 2-4
    if (checkC >= 20 && checkC <= 22 && checkR >= 2 && checkR <= 4) return "VINYL CRATES";
    return null;
  }, [pos, facing, phase, isTransitioning]);

  return (
    <div ref={containerRef} style={{
      position: "fixed", inset: 0, display: "flex", flexDirection: isLandscape ? "row" : "column",  
      background: "#000", fontFamily: "'Micro 5', monospace", userSelect: "none", boxSizing: "border-box", height: "100dvh", width: "100dvw",
    }}>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", paddingBottom: isConsoleMinimized ? 64 : 0 }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: "center", imageRendering: "pixelated" }}>
          <div style={{ position: "relative", width: internalW, height: internalH, overflow: "hidden", background: "#111", boxShadow: isConsoleMinimized ? "none" : "0 0 0 4px #222" }}>
            <div ref={worldRef} onPointerDown={handleWorldTap} style={{ position: "absolute", transform: "translate(0px, 0px)", willChange: "transform", width: MAP_COLS * TILE, height: MAP_ROWS * TILE }}>
              <TapMarker tapTarget={tapTarget} TILE={TILE} />
              <StaticWorld musicPlaying={musicPlaying} />
              <ExitDoor col={3} row={0} />
              <div style={{
                position: "absolute", left: NPC_POS.col * TILE, top: NPC_POS.row * TILE, width: TILE, height: TILE,
                display: "flex", alignItems: "center", justifyContent: "center", zIndex: NPC_POS.row * 10,
                filter: (Math.abs(NPC_POS.col - pos.col) <= 1 && Math.abs(NPC_POS.row - pos.row) <= 1) ? "drop-shadow(0 0 6px rgba(218,165,32,0.6))" : "none",
                transition: "filter 0.2s",
              }}>
                <SaadSprite direction="left" />
              </div>
              <div ref={playerRef} style={{
                position: "absolute", left: 0, top: 0, willChange: "transform", width: TILE, height: TILE, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
              }}>
                <PlayerSprite direction={facing} stepping={stepping} costume="casual" />
              </div>
            </div>
          {activePrompt && (
            <div onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); triggerAction(); }}
              style={{
              position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)", padding: "3px 10px",
              ...rpgFrameStyle("slab", { compact: true }),
              zIndex: 6000, pointerEvents: "auto", cursor: "pointer", display: "flex", gap: 8, alignItems: "center",
              whiteSpace: "nowrap"
            }}>
              <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, color: "#f3efe4", textShadow: "1px 1px 0 #171a20" }}>
                <span>{activePrompt}</span>
              </div>
              <div style={{ fontSize: 10, color: "#f6e09a", background: "#272b33", border: "1px solid #121418", boxShadow: "inset 1px 1px 0 #707887", padding: "1px 5px" }}>SPACE/A</div>
            </div>
          )}
            <button onClick={() => changeScene('village')} style={{
              position: "absolute", top: 32, left: 8, fontFamily: "'Micro 5', monospace", fontSize: 12,
              background: "#222", color: "#fff", border: "2px solid #fff", padding: "4px 8px", cursor: "pointer", pointerEvents: "auto", zIndex: 500
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}><ArrowLeft size={6} /> VILLAGE</div>
            </button>
            {(phase === "intro" || phase === "talking") && (
              <DialogueBox lines={DIALOGUE_LINES} lineIndex={dialogueIndex} onAdvance={() => setDialogueIndex(i => i + 1)} onDismiss={() => setPhase("free")} speaker="SAAD IBRA" theme="music" lastButtonLabel="GOT IT" />
            )}
            <style>{`
              @keyframes dialogBlink { 0%,100%{opacity:1} 50%{opacity:0} }
              @keyframes npcBounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-3px)} }
              @keyframes eqBounce { 0% { height: 10%; } 100% { height: 95%; } }
            `}</style>
          </div>
        </div>
      </div>
      <ControlBar />
    </div>
  );
}

const MUSIC_SHEETS = [SHEETS.innerZelda.src, SHEETS.floorsRpg.src, SHEETS.buildingsRpg.src, SHEETS.indoorsRpg.src];

function paintMusicTile(ctx, [inner, floors, br, ir], { r, c, tile, x, y, map, cols, rows }) {
  if (tile === 2) {
    paintZeldaWall(ctx, inner, br, { r, c, map, cols, rows, wallCode: 2 });
    return;
  }
  // Clean warm horizontal oak floorboards for studio room
  const fc = 15 + (c % 2);
  const fr = 16 + (r % 2);
  ctx.drawImage(ir, fc * 16, fr * 16, 16, 16, x, y, TILE, TILE);
  if ((r + c) % 2 === 0) {
    ctx.fillStyle = "rgba(82, 46, 26, 0.25)";
    ctx.fillRect(x + ((r * 7 + c * 11) % 20) + 4, y + 10, 2, 10);
  }

  // Center stage rug (cols 6..18, rows 6..12)
  if (tile === 3) {
    const rc = c === 6 ? 7 : c === 18 ? 10 : 8 + (c % 2);
    const rr = r === 6 ? 9 : r === 12 ? 12 : 10 + (r % 2);
    ctx.drawImage(floors, rc * 16, rr * 16, 16, 16, x, y, TILE, TILE);
  }
}

const StaticWorld = memo(({ musicPlaying }) => (
  <>
    <InteriorTilemapCanvas
      map={MAP}
      cols={MAP_COLS}
      rows={MAP_ROWS}
      sheets={MUSIC_SHEETS}
      paintTile={paintMusicTile}
    />

    {/* Studio Acoustic Wall Sconces, Night Window & Artist Gallery */}
    <div style={{ position: "absolute", left: 1 * TILE, top: 0, zIndex: 12, pointerEvents: "none" }}>
      <PixelSprite name="torchWall" scale={1} />
    </div>
    <div style={{ position: "absolute", left: 5 * TILE, top: 4, zIndex: 12, pointerEvents: "none" }}>
      <PixelSprite name="innWindowNight" scale={1.5} />
    </div>
    <div style={{ position: "absolute", left: 8 * TILE, top: 0, zIndex: 12, pointerEvents: "none" }}>
      <PixelSprite name="torchWall" scale={1} />
    </div>
    <div style={{ position: "absolute", left: 10.5 * TILE, top: 6, zIndex: 12, pointerEvents: "none" }}>
      <PixelSprite name="musicPortraits" scale={1.5} />
    </div>
    <div style={{ position: "absolute", left: 16.5 * TILE, top: 0, zIndex: 12, pointerEvents: "none" }}>
      <PixelSprite name="torchWall" scale={1} />
    </div>

    {/* Studio Lounge Sofa & Vintage Boombox visible near entry (non-blocking back wall cols 1..2? Put safely along wall row 1!) */}
    <div style={{ position: "absolute", left: 5.5 * TILE, top: 1 * TILE, zIndex: 15, pointerEvents: "none" }}>
      <PixelSprite name="newsSofa" scale={2} />
    </div>
    <div style={{ position: "absolute", left: 8 * TILE, top: 1 * TILE + 6, zIndex: 15, pointerEvents: "none" }}>
      <PixelSprite name="musicBoombox" scale={1.5} />
    </div>

    {/* Acoustic entry guitar & amp stand visible immediately upon entry (col 2, row 5) */}
    <div style={{ position: "absolute", left: 2 * TILE, top: 5 * TILE - 4, width: TILE, height: TILE, zIndex: 52, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
      <PixelSprite name="musicLute" scale={1.8} />
    </div>

    {/* Handcrafted Wooden Mixing Desk & Synthesizer Console (cols 8..13, rows 4..5) */}
    <div style={{
      position: "absolute", left: 8 * TILE, top: 4 * TILE, width: 6 * TILE, height: 2 * TILE,
      zIndex: 45, pointerEvents: "none", display: "flex", alignItems: "center", justifyContent: "space-around",
      border: "2px solid #3a2010",
      boxShadow: "0 4px 0 rgba(0,0,0,0.45)",
      padding: "0 8px",
      overflow: "hidden",
    }}>
      {/* Tiled wooden tabletop surface without neighboring sheet bleed */}
      <div style={{ position: "absolute", inset: 0, display: "flex", zIndex: 0 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <PixelSprite key={i} sheet="innerZelda" sx={10 * 16} sy={16} sw={32} sh={32} width={TILE} height={2 * TILE} />
        ))}
      </div>
      <div style={{ position: "relative", zIndex: 1, display: "flex", width: "100%", alignItems: "center", justifyContent: "space-around" }}>
        <PixelSprite name="musicConsole" scale={1.65} />
        {/* Beat-reactive studio spectrum screen */}
        <div style={{ width: 58, height: 32, background: "#0e1518", border: "2px solid #4a3020", display: "flex", gap: 2, padding: 3, alignItems: "flex-end" }}>
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} style={{
              flex: 1,
              background: i % 4 === 0 ? "#e05050" : (i % 2 === 0 ? "#eab308" : "#22c55e"),
              height: "20%",
              animation: musicPlaying ? `eqBounce ${0.18 + (i % 6) * 0.05}s infinite alternate steps(4)` : "none",
            }} />
          ))}
        </div>
        <PixelSprite name="musicPiano" scale={1.9} />
      </div>
      {/* Studio producer stool */}
      <div style={{ position: "absolute", top: 2.1 * TILE, left: "50%", transform: "translateX(-50%)", zIndex: 2 }}>
        <PixelSprite sheet="indoorsRpg" sx={18 * 16} sy={16 * 16} sw={32} sh={32} scale={0.9} />
      </div>
    </div>

    {/* Crisp Front-Facing Studio Monitors / Speakers (col 7 row 4, col 14 row 4) */}
    <div style={{ position: "absolute", left: 7 * TILE, top: 4 * TILE, width: TILE, height: TILE, zIndex: 42, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
      <PixelSprite name="musicSpeaker" scale={2} />
    </div>
    <div style={{ position: "absolute", left: 14 * TILE, top: 4 * TILE, width: TILE, height: TILE, zIndex: 42, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
      <PixelSprite name="musicSpeaker" scale={2} />
    </div>

    {/* Drum & Percussion Stage (cols 18..21, rows 12..15) */}
    <div style={{
      position: "absolute", left: 18 * TILE, top: 12 * TILE, width: 4 * TILE, height: 4 * TILE,
      zIndex: 125, pointerEvents: "none", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8, padding: 8,
    }}>
      <PixelSprite name="musicDrum" scale={2} />
      <PixelSprite name="musicHarp" scale={2} />
      <PixelSprite name="crateWood" scale={1} />
      <PixelSprite name="musicBoombox" scale={2} />
    </div>

    {/* Guitars & Lutes Corner (cols 3..5, rows 13..15) */}
    <div style={{
      position: "absolute", left: 3 * TILE, top: 13 * TILE, width: 3 * TILE, height: 3 * TILE,
      zIndex: 135, pointerEvents: "none", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 6,
    }}>
      <PixelSprite name="musicLute" scale={2} />
      <PixelSprite name="musicViolin" scale={2} />
      <PixelSprite name="musicAmpCases" scale={2} />
    </div>

    {/* Vinyl Crates & Gramophone Corner (cols 20..22, rows 2..4) */}
    <div style={{
      position: "absolute", left: 20 * TILE, top: 2 * TILE, width: 3 * TILE, height: 3 * TILE,
      zIndex: 25, pointerEvents: "none", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 4, padding: 4,
    }}>
      <PixelSprite name="crateWood" scale={1} />
      <PixelSprite name="musicTurntable" scale={2} />
      <PixelSprite name="musicVinyl" scale={2} />
      <PixelSprite name="crateWood" scale={1} />
    </div>
  </>
));

export default MusicRoomScene;
