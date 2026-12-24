"use client";
import React, { useState, useEffect, useRef, useCallback, useMemo, memo } from "react";
import { useViewport } from "../hooks/useViewport.js";
import { getSharedAudioCtx } from '../engine/sfx.js';
import { useGame } from '../context/GameContext.jsx';
import { DoorOpen } from "lucide-react";
import { TILE, MOVE_COOLDOWN } from '../engine/constants';
import { usePlayerMovement } from "../hooks/usePlayerMovement";
import { findPath } from "../engine/pathfinding";
import { useTapToMove, TapMarker } from "../hooks/useTapToMove.jsx";
import { playWaterSlosh, playGrassStep, playDirtStep, playWoodStep, playTileStep } from "../engine/sfx";
import PlayerSprite from "../components/sprites/PlayerSprite";
import ControlBar from "../components/ui/ControlBar";
import SaadSprite from "../components/sprites/SaadSprite";
import PixelSprite from "../components/sprites/PixelSprite";
import { rpgFrameStyle, StoneCornerBolts, SceneNavButtons } from "../components/ui/DialogueBox";
import { Building } from "../components/village/Buildings.jsx";

import { useTerrainCanvas } from "../hooks/useTerrainCanvas";
import {
  MAP, MAP_COLS, MAP_ROWS, SHOPS, SHOP_TILES, START_POS,
  VILLAGE_PROPS, PROP_TILES, getTreeOffset, getLabTreeBlight,
} from "../data/village";

// ============================================================
//  WALKABILITY
// ============================================================
// Walkability is now handled inside VillageScene to access state.

// Deterministic hash for tile variations
function hash(r, c) {
  return (r * 7 + c * 13);
}

// ============================================================
//  BUILDING SHELL — shared wrapper that handles positioning,
//  hover state, and door-glow. Each building plugs into this.
// ============================================================

// ============================================================
//  MAIN VILLAGE SCENE
// ============================================================
export default function VillageScene() {
  const { isLandscape, isTransitioning, triggerTransition, previousScene, changeScene, isNight,
    speedMultiplier, setSpeedMultiplier, musicPlaying, setMusicPlaying, musicMuted, setMusicMuted, musicVolume, setMusicVolume, isConsoleMinimized } = useGame();
  const [nearShop, setNearShop]   = useState(null);
  const [phase, setPhase]         = useState(previousScene ? "free" : "intro");
  
  const { scale, internalW, internalH } = useViewport(isLandscape, isConsoleMinimized);
        
  const [isSailing, setIsSailing] = useState(false);
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [boatPos, setBoatPos] = useState({ col: 28, row: 30 });
  const [wakes, setWakes] = useState([]);
  
  const [mountTime] = useState(() => Date.now());
  const [sailStartTime, setSailStartTime] = useState(0);

  useEffect(() => {
    if (wakes.length > 0) {
      const timer = setTimeout(() => setWakes(w => w.slice(1)), 250);
      return () => clearTimeout(timer);
    }
  }, [wakes]);

  const canWalk = useCallback((c, r) => {
    if (c < 0 || c >= MAP_COLS || r < 0 || r >= MAP_ROWS) return false;
    if (c === 9 && r === 22) return false; // Saad NPC grounded beside home-to-village path
    
    if (!isSailing && (SHOP_TILES.has(`${c},${r}`) || PROP_TILES.has(`${c},${r}`))) return false; // doors & props

    const t = MAP[r][c];
    if (isSailing) {
      return t === 4 || t === 10; // Allow water and bridge while sailing
    } else {
      if (t === 0 || t === 1 || t === 6 || t === 9 || t === 10 || t === 11) return true;
      return false;
    }
  }, [isSailing, boatPos]);

  const sceneCallbacks = {
    library: () => changeScene('library'), lab: () => changeScene('lab'), newsroom: () => changeScene('newsroom'),
    nomadshome: () => changeScene('nomadshome'), musicroom: () => changeScene('musicroom'),
  };

  const initialPos = (() => {
    if (previousScene && SHOPS.some(s => s.scene === previousScene)) {
      const shop = SHOPS.find(s => s.scene === previousScene);
      return { col: shop.col, row: shop.row + 1 };
    }
    return START_POS;
  })();

  const {  pos, setPos, facing, stepping, setPath, tapTarget , triggerAction } = usePlayerMovement({
    sceneId: "village",
    ignoreSavedPos: previousScene !== null,
    initialPos,
    canWalk,
    speedMultiplier,
    isActive: phase === "free" && !isTransitioning,
    isSailing,
    onMove: (nc, nr, dir, pCol, pRow) => {
      if (isSailing) {
        setBoatPos({ col: nc, row: nr });


        if (MAP[nr]?.[nc] === 4 && pCol !== undefined && pRow !== undefined) {
          setWakes(prev => [...prev.slice(-8), { c: pCol, r: pRow, id: Math.random() }]);
        }
        playWoodStep();
      } else {
        const tile = MAP[nr]?.[nc];
        if (tile === 4) playWoodStep();
        else if (tile === 0 || tile === 6) playGrassStep(); // Grass & flowers
        else if (tile === 1 || tile === 9) playDirtStep(); // Trail & stairs
        else if (tile === 10 || tile === 11) playWoodStep(); // Bridge/Dock
      }
      let isNear = null;
      for (const shop of SHOPS) {
        if (!shop.scene) continue;
        const dc = Math.abs(shop.col - nc);
        const dr = Math.abs(shop.row - nr);
        if ((dc + dr) === 1 || (dc === 0 && dr === 0)) {
          isNear = shop;
          break;
        }
      }
      setNearShop(isNear ? isNear.id : null);
      return false; // don't cancel move
    },
    onAction: () => {
      if (!isSailing) {
        const t = MAP[pos.row]?.[pos.col];
        const isOnBoatLocal = pos.row === boatPos.row && Math.abs(pos.col - boatPos.col) <= 1;
        
        if ((t === 11) && !isOnBoatLocal) {
          let targetCol = pos.col, targetRow = pos.row;
          let foundWater = false;
          // Search up to 3 tiles outwards for water (fixes large docks)
          for (let d = 1; d <= 3 && !foundWater; d++) {
            const adjs = [
              {c: pos.col + d, r: pos.row}, {c: pos.col - d, r: pos.row},
              {c: pos.col, r: pos.row + d}, {c: pos.col, r: pos.row - d}
            ];
            for (let adj of adjs) {
              if (MAP[adj.r]?.[adj.c] === 4) {
                targetCol = adj.c;
                targetRow = adj.r;
                foundWater = true;
                break;
              }
            }
          }
          
          if (triggerTransition) {
            triggerTransition(() => {
              setBoatPos({ col: targetCol - 0.5, row: targetRow });
              setPos({ col: targetCol, row: targetRow });
              setIsSailing(true);
              setSailStartTime(Date.now());
            });
          } else {
            setBoatPos({ col: targetCol - 0.5, row: targetRow });
            setPos({ col: targetCol, row: targetRow });
            setIsSailing(true);
            setSailStartTime(Date.now());
          }
          return;
        }

        
        const nx = pos.col + (facing === "right" ? 1 : facing === "left" ? -1 : 0);
        const ny = pos.row + (facing === "down" ? 1 : facing === "up" ? -1 : 0);
        
        if ((nx === 9 && ny === 22) || (Math.abs(pos.col - 9) <= 1 && Math.abs(pos.row - 22) <= 1)) {
          setPhase("intro");
          return;
        }


        if (nearShop) {
          const shop = SHOPS.find(s => s.id === nearShop);
          if (shop && sceneCallbacks[shop.scene]) sceneCallbacks[shop.scene]();
        }
      } else {
        if (Date.now() - sailStartTime < 500) return;
        
        // Drop anchor if next to a dock (Bridge = 10, Dock = 11)
        const adjs = [
          { c: pos.col, r: pos.row - 1 }, { c: pos.col, r: pos.row + 1 },
          { c: pos.col - 1, r: pos.row }, { c: pos.col + 1, r: pos.row },
        ];
        for (const adj of adjs) {
          if (MAP[adj.r]?.[adj.c] === 11) {
            if (triggerTransition) {
              triggerTransition(() => {
                setBoatPos({ col: pos.col - 0.25, row: pos.row });
                setPos({ col: adj.c, row: adj.r }); // Step player onto dock
                setIsSailing(false);
              });
            } else {
              setBoatPos({ col: pos.col - 0.25, row: pos.row });
              setPos({ col: adj.c, row: adj.r }); // Step player onto dock
              setIsSailing(false);
            }
            return;
          }
        }
      }
    },
    onCancel: () => setNearShop(null)
  });

  // Rescue player if they reload the page while stranded on water with isSailing=false
  useEffect(() => {
    const tile = MAP[pos.row]?.[pos.col];
    if (tile === 4) {
      setPos({ col: 28, row: 26 });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Camera uses refs + direct DOM mutation instead of React state to avoid 60fps re-renders
  const camRef = useRef({ x: initialPos.col * TILE + TILE/2 - internalW/2, y: initialPos.row * TILE + TILE/2 - internalH/2 });
  const worldRef = useRef(null);
  const handleWorldTap = useTapToMove(worldRef, pos, canWalk, setPath, MAP_COLS, MAP_ROWS, phase === "free" && !isTransitioning, isSailing);
  // Only triggers React re-render when the visible tile window changes
  const [tileWindow, setTileWindow] = useState({ sc: 0, ec: MAP_COLS, sr: 0, er: MAP_ROWS });



  const musicRef     = useRef({ audioCtx: null, interval: null });
  const containerRef = useRef(null);
  const rafRef       = useRef();
  const { waterCanvasRef, landCanvasRef } = useTerrainCanvas();

  // ---- Synth engine: Richer 16-bit RPG Overworld Theme ----
  const playStep = useCallback((idx, vol, muted, sailing) => {
    if (muted || vol === 0) return;
    try {
      if (!musicRef.current.audioCtx) musicRef.current.audioCtx = getSharedAudioCtx();
      const ctx = musicRef.current.audioCtx;
      if (ctx.state === "suspended") ctx.resume();

      const t = ctx.currentTime;

      if (sailing) {
        // MAJESTIC OCEAN THEME
        // D Major scale
        const dScale = [293.66, 329.63, 369.99, 392.00, 440.00, 493.88, 554.37, 587.33]; 
        // D Major, A Major, B minor, G Major
        const chords = [
          [0, 2, 4],    // D F# A
          [4, 6, 1+7],  // A C# E
          [5, 0+7, 2+7], // B D F#
          [3, 5, 0+7]   // G B D
        ];
        const chordIdx = Math.floor(idx / 12) % chords.length;
        const chord = chords[chordIdx];

        // Sweeping Bass (Sine wave - deep and smooth)
        if (idx % 12 === 0 || idx % 12 === 6) {
          const bass = ctx.createOscillator();
          const bG = ctx.createGain();
          bass.type = "sine"; 
          const rootNote = dScale[chord[0]] / 4; // two octaves down
          bass.frequency.setValueAtTime(rootNote, t);
          bG.gain.setValueAtTime(0, t);
          bG.gain.linearRampToValueAtTime(vol * 0.2, t + 0.2);
          bG.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
          bass.connect(bG); bG.connect(ctx.destination);
          bass.start(t); bass.stop(t + 1.1);
        }

        // Harp-like Arpeggios (Triangle wave)
        if (idx % 2 === 0) {
          const arp = ctx.createOscillator();
          const aG = ctx.createGain();
          arp.type = "triangle";
          
          const arpPattern = [0, 1, 2, 1]; // Up and down the chord
          const noteIndexInChord = arpPattern[(idx / 2) % 4];
          let noteFreq = dScale[chord[noteIndexInChord]] * 2; // one octave up

          arp.frequency.setValueAtTime(noteFreq, t);
          aG.gain.setValueAtTime(vol * 0.1, t);
          aG.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
          arp.connect(aG); aG.connect(ctx.destination);
          arp.start(t); arp.stop(t + 0.4);
        }
        
        // Majestic string pad (Sine wave chords swelling)
        if (idx % 12 === 0) {
           for (let i=0; i<3; i++) {
             const pad = ctx.createOscillator();
             const pG = ctx.createGain();
             pad.type = "sine";
             pad.frequency.setValueAtTime(dScale[chord[i]], t);
             pG.gain.setValueAtTime(0, t);
             pG.gain.linearRampToValueAtTime(vol * 0.04, t + 0.5);
             pG.gain.exponentialRampToValueAtTime(0.001, t + 2.0);
             pad.connect(pG); pG.connect(ctx.destination);
             pad.start(t); pad.stop(t + 2.1);
           }
        }
      } else {
        // ORIGINAL OVERWORLD THEME
        // Cheerful major scale melody (C Major Pentatonic + F & B for passing)
        const scale = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88, 523.25]; // C major

        // Bassline (Triangle wave - warmer, rounder bass)
        if (idx % 4 === 0 || idx % 4 === 2) {
          const bass = ctx.createOscillator();
          const bG = ctx.createGain();
          bass.type = "triangle";
          // Alternating root notes for a walking bass feel
          const roots = [130.81, 130.81, 174.61, 196.00]; // C, C, F, G
          const root = roots[Math.floor(idx / 16) % roots.length];
          bass.frequency.setValueAtTime(root, t);
          
          bG.gain.setValueAtTime(vol * 0.15, t);
          bG.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
          bass.connect(bG); bG.connect(ctx.destination);
          bass.start(t); bass.stop(t + 0.35);
        }

        // Arpeggiated Melody (Square wave with lowpass filter for 16-bit "flute/synth" tone)
        if (idx % 2 === 0) {
          const mel = ctx.createOscillator();
          const mG = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          
          mel.type = "square";
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(1200, t); // Cut off harsh high frequencies
          
          // A slightly more complex, cheerful sequence
          const pattern = [0, 2, 4, 7, 4, 5, 2, -1];
          const noteIdx = pattern[(idx / 2) % 8];
          
          if (noteIdx !== -1) {
            // Add some octave variation
            const octave = (idx % 32 > 16) ? 2 : 1.5;
            mel.frequency.setValueAtTime(scale[noteIdx] * octave, t);
            
            mG.gain.setValueAtTime(vol * 0.05, t);
            // Slightly longer decay for smoother melody
            mG.gain.setTargetAtTime(0.001, t + 0.1, 0.05);
            
            mel.connect(filter); filter.connect(mG); mG.connect(ctx.destination);
            mel.start(t); mel.stop(t + 0.25);
          }
        }
        
        // Counter-melody (Sine wave for a glassy pad sound)
        if (idx % 8 === 0) {
          const pad = ctx.createOscillator();
          const pG = ctx.createGain();
          pad.type = "sine";
          const padNote = scale[Math.floor(idx / 16) % scale.length];
          pad.frequency.setValueAtTime(padNote * 2, t); // High register
          
          pG.gain.setValueAtTime(0, t);
          pG.gain.linearRampToValueAtTime(vol * 0.03, t + 0.2);
          pG.gain.linearRampToValueAtTime(0, t + 0.6);
          
          pad.connect(pG); pG.connect(ctx.destination);
          pad.start(t); pad.stop(t + 0.65);
        }
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    if (!musicPlaying) {
      if (musicRef.current.interval) clearInterval(musicRef.current.interval);
      return;
    }
    let step = 0;
    const ms = Math.round(180 / speedMultiplier); // faster, upbeat tempo
    musicRef.current.interval = setInterval(() => {
      playStep(step++, musicVolume, musicMuted, isSailing);
    }, ms);
    return () => { if (musicRef.current.interval) clearInterval(musicRef.current.interval); };
  }, [musicPlaying, musicVolume, musicMuted, speedMultiplier, isSailing, playStep]);


  useEffect(() => {
    const resume = () => {
      if (!musicRef.current.audioCtx) musicRef.current.audioCtx = getSharedAudioCtx();
      if (musicRef.current.audioCtx.state === "suspended") musicRef.current.audioCtx.resume();
    };
    const onIntroDismiss = (e) => {
      if ((e.key === " " || e.key === "Enter")) {
        if (phase === "intro") {
          e.preventDefault();
          setPhase("free");
        } else if (showComingSoon) {
          e.preventDefault();
          setShowComingSoon(false);
        }
      }
    };

    window.addEventListener("keydown", resume);
    window.addEventListener("click", resume);
    window.addEventListener("touchstart", resume);
    window.addEventListener("pointerdown", resume);
    window.addEventListener("keydown", onIntroDismiss);

    return () => {
      window.removeEventListener("keydown", resume);
      window.removeEventListener("click", resume);
      window.removeEventListener("touchstart", resume);
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", onIntroDismiss);
    };
  }, [phase, showComingSoon]);

  const isFirstFrame = useRef(true);

  // Smooth Camera Lerp — uses direct DOM mutation, NOT React state
  useEffect(() => {
    let lastTime = performance.now();
    const updateCam = (time) => {
      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;
      
      const targetX = pos.col * TILE + TILE / 2 - internalW / 2;
      const targetY = pos.row * TILE + TILE / 2 - internalH / 2;
      
      const clampedTX = Math.max(0, Math.min(Math.max(0, MAP_COLS * TILE - internalW), targetX));
      const clampedTY = Math.max(0, Math.min(Math.max(0, MAP_ROWS * TILE - internalH), targetY));

      const cam = camRef.current;
      
      if (isFirstFrame.current) {
        cam.x = clampedTX;
        cam.y = clampedTY;
        isFirstFrame.current = false;
      } else {
        const lerpFactor = 1.0 - Math.pow(0.001, dt * speedMultiplier);
        cam.x = cam.x + (clampedTX - cam.x) * lerpFactor;
        cam.y = cam.y + (clampedTY - cam.y) * lerpFactor;
      }

      // Direct DOM mutation — no React re-render
      if (worldRef.current) {
        worldRef.current.style.transform = `translate(${-Math.round(cam.x)}px, ${-Math.round(cam.y)}px)`;
      }

      // Only trigger React re-render when the visible tile window actually changes
      const sc = Math.max(0, Math.floor(cam.x / TILE) - 2);
      const ec = Math.min(MAP_COLS, Math.floor((cam.x + internalW) / TILE) + 3);
      const sr = Math.max(0, Math.floor(cam.y / TILE) - 2);
      const er = Math.min(MAP_ROWS, Math.floor((cam.y + internalH) / TILE) + 3);
      setTileWindow(prev => {
        if (prev.sc !== sc || prev.ec !== ec || prev.sr !== sr || prev.er !== er) {
          return { sc, ec, sr, er };
        }
        return prev;
      });

      rafRef.current = requestAnimationFrame(updateCam);
    };
    rafRef.current = requestAnimationFrame(updateCam);
    return () => cancelAnimationFrame(rafRef.current);
  }, [pos, speedMultiplier, internalW, internalH]);

  // Virtualization — driven by tileWindow state (updates ~every 32px of movement, not every frame)
  const { sc: startCol, ec: endCol, sr: startRow, er: endRow } = tileWindow;

  // Pre-compute cartographic parchment-scroll minimap tile rects once (MAP never changes)
  const minimapTiles = useMemo(() => {
    return MAP.map((row, ry) => row.map((t, cx) => {
      let fill;
      if (t === 0 || t === 6) fill = "rgba(104, 168, 76, 0.9)";
      else if (t === 1) fill = "rgba(226, 198, 132, 0.95)";
      else if (t === 2 || t === 5 || t === 7) fill = "rgba(48, 104, 52, 0.92)";
      else if (t === 3) fill = "rgba(118, 94, 78, 0.9)";
      else if (t === 4) fill = "rgba(176, 148, 102, 0.34)";
      else if (t === 8) fill = "rgba(116, 82, 52, 0.92)";
      else if (t === 9) fill = "rgba(148, 138, 120, 0.9)";
      else if (t === 10 || t === 11) fill = "rgba(154, 96, 48, 0.95)";
      else fill = "rgba(176, 148, 102, 0.34)";
      return <rect key={`${ry}-${cx}`} x={cx} y={ry} width={1} height={1} fill={fill} />;
    }));
  }, []); // MAP is static, compute once

  const activeShop = SHOPS.find(s => s.id === nearShop);
  const isOnBoat = !isSailing && pos.row === boatPos.row && Math.abs(pos.col - boatPos.col) <= 1;
  const isStandingOnDock = !isSailing && (MAP[pos.row]?.[pos.col] === 11);
  const isNearDockWhileSailing = isSailing && [
    { c: pos.col, r: pos.row - 1 }, { c: pos.col, r: pos.row + 1 },
    { c: pos.col - 1, r: pos.row }, { c: pos.col + 1, r: pos.row },
  ].some(adj => MAP[adj.r]?.[adj.c] === 11);

  const getBoatSpriteProps = () => {
    // AI-generated Zelda wooden sailboat layers (back hull/sail + foreground gunwale mask)
    // locked inside floatBoat so vessel and seated hero rock 1:1 in sync.
    if (!isSailing) {
      return { back: "shipSide", front: "shipSideFront", flipX: false, seatLeft: 10 };
    }
    if (facing === "up") return { back: "shipUp", front: "shipUpFront", flipX: false, seatLeft: 16 };
    if (facing === "down") return { back: "shipDown", front: "shipDownFront", flipX: false, seatLeft: 16 };
    if (facing === "right") return { back: "shipSide", front: "shipSideFront", flipX: true, seatLeft: 22 };
    return { back: "shipSide", front: "shipSideFront", flipX: false, seatLeft: 10 };
  };
  const boatSprite = getBoatSpriteProps();

  // Precompute contiguous horizontal bridge spans so bridge caps stay intact regardless of scroll window
  const bridgeSpans = useMemo(() => {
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
  }, []);

  // Memoize viewport-culled cohesive pixel-art trees & environmental props
  const staticEnvNodes = useMemo(() => {
    const nodes = [];
    for (let r = startRow; r < endRow; r++) {
      for (let c = startCol; c < endCol; c++) {
        const tile = MAP[r][c];
        const h = hash(r, c);

        if (tile === 2 || tile === 5 || tile === 7) {
          let sheet = "treeOak";
          let w = 56;
          if (tile === 5) {
            sheet = h % 5 === 0 ? "treeOak" : "treePine";
            w = sheet === "treePine" ? 48 : 56;
          } else if (tile === 7) {
            sheet = h % 4 === 0 ? "treeOak" : "treeAutumn";
          } else {
            sheet = h % 7 === 0 ? "treePine" : "treeOak";
            w = sheet === "treePine" ? 48 : 56;
          }
          const { ox, oy } = getTreeOffset(r, c);
          const treeBlight = getLabTreeBlight(r, c);
          const blightFilter =
            treeBlight === 2
              ? "saturate(0.32) hue-rotate(-32deg) brightness(0.76) contrast(1.12)"
              : treeBlight === 1
                ? "saturate(0.58) hue-rotate(16deg) brightness(0.87)"
                : undefined;
          nodes.push(
            <div
              key={`tree-${r}-${c}`}
              style={{
                position: "absolute",
                left: c * TILE + Math.round((TILE - w) / 2) + ox,
                top: r * TILE - 32 + oy,
                width: w,
                height: 64,
                zIndex: r * 10 + 2 + (oy > 1 ? 1 : 0),
                filter: blightFilter,
                pointerEvents: "none",
              }}
            >
              <PixelSprite sheet={sheet} sx={0} sy={0} sw={w} sh={64} scale={1} flipX={h % 2 === 0} />
            </div>
          );
        }
      }
    }

    VILLAGE_PROPS.forEach((p, idx) => {
      if (p.col < startCol || p.col >= endCol || p.row < startRow || p.row >= endRow) return;
      const w = p.w || TILE;
      const h = p.h || TILE;
      nodes.push(
        <div
          key={`prop-${idx}`}
          style={{
            position: "absolute",
            left: p.col * TILE + Math.round((TILE - w) / 2),
            top: p.row * TILE + (TILE - h),
            width: w,
            height: h,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            overflow: "visible",
            zIndex: p.row * 10 + 2,
            pointerEvents: "none",
          }}
        >
          <PixelSprite name={p.sprite} scale={1} />
        </div>
      );
    });

    return nodes;
  }, [startCol, endCol, startRow, endRow]);

  const bridgeNodes = bridgeSpans
    .filter(({ r, startCol: sc, count }) => r >= startRow && r < endRow && sc + count >= startCol && sc < endCol)
    .flatMap(({ r, startCol: sc, count }) => {
      const underBridge = isSailing && Math.abs(pos.row - r) <= 1 && pos.col >= sc - 1 && pos.col <= sc + count;
      const renderSlices = (sy, sh) =>
        Array.from({ length: count }, (_, i) => {
          const sliceX = i === 0 ? 0 : i === count - 1 ? 64 : 32;
          return (
            <PixelSprite
              key={i}
              sheet="bridgeWood"
              sx={sliceX}
              sy={sy}
              sw={32}
              sh={sh}
              scale={1}
            />
          );
        });

      return [
        // Bridge back railing & plank deck behind the player walking on row r
        <div
          key={`br-${r}-${sc}`}
          style={{
            position: "absolute",
            left: sc * TILE,
            top: r * TILE - 4,
            width: count * TILE,
            height: 40,
            display: "flex",
            zIndex: underBridge ? 260 : r * 10 + 3,
            pointerEvents: "none",
          }}
        >
          {renderSlices(0, 40)}
        </div>,
        // Foreground front bridge railing rendered in front of hero's legs/boots when crossing
        <div
          key={`br-rail-${r}-${sc}`}
          style={{
            position: "absolute",
            left: sc * TILE,
            top: r * TILE + 24,
            width: count * TILE,
            height: 12,
            display: "flex",
            zIndex: underBridge ? 260 : r * 10 + 8,
            pointerEvents: "none",
          }}
        >
          {renderSlices(28, 12)}
        </div>,
      ];
    });

  const isNearNpc = Math.abs(9 - pos.col) <= 1 && Math.abs(22 - pos.row) <= 1;
  const saadNpcNode = (9 >= startCol && 9 < endCol && 22 >= startRow && 22 < endRow) ? (
    <div key="saad-npc" style={{
      position: "absolute", left: 9 * TILE, top: 22 * TILE,
      width: TILE, height: TILE, zIndex: 22 * 10 + 3, pointerEvents: "none",
    }}>
      <div style={{
        position: "absolute", bottom: 0, left: 0,
        filter: isNearNpc && phase === "free" ? "drop-shadow(0 0 6px rgba(255,235,140,0.85))" : "none",
      }}>
        <SaadSprite direction="down" />
      </div>
    </div>
  ) : null;

  // Keep player seated clearly inside the boat deck; bridges lift to zIndex=260 above both while passing underneath.
  const bRow = isSailing ? pos.row : boatPos.row;
  const boatHullZ = Math.floor(bRow) * 10 + 4;
  const playerZ   = pos.row * 10 + 6;
  const moveDurSec = (MOVE_COOLDOWN / 1000 / speedMultiplier).toFixed(3);
  const sailDurSec = (MOVE_COOLDOWN / 1000 / (speedMultiplier * 1.5)).toFixed(3);

  return (
    <div ref={containerRef} style={{
      position: "fixed", inset: 0,
      display: "flex", flexDirection: isLandscape ? "row" : "column",  
      background: "#000",
      fontFamily: "'Micro 5', monospace", userSelect: "none",
      
      boxSizing: "border-box", height: "100dvh", width: "100dvw", }}>
      <title>Village Hub | Saad Ibra</title>
      <meta name="description" content="Explore the village hub of Nomadsland. Find the Library, Chemistry Lab, Newsroom, and my Home." />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", paddingBottom: isConsoleMinimized ? 64 : 0 }}>
      <style>{`
        @keyframes dialogBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes dialogSlideIn { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes keycapGlow { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.4); } }
        @keyframes beaconFlash { 0%,49%{opacity:1;box-shadow:0 0 8px 4px rgba(255,204,0,0.9)} 50%,100%{opacity:0.15;box-shadow:none} }
        @keyframes glowPulse { from { opacity: 0.5; transform: translateX(-50%) scale(1); } to { opacity: 1; transform: translateX(-50%) scale(1.1); } }
        @keyframes fireflyFloat {
          0%, 100% { transform: translate3d(0px, 0px, 0); opacity: 0.25; }
          35%      { transform: translate3d(5px, -6px, 0); opacity: 0.95; }
          70%      { transform: translate3d(-4px, -2px, 0); opacity: 0.55; }
        }
        @keyframes moonShimmer {
          0%, 100% { opacity: 0.22; transform: scaleX(0.92); }
          50%      { opacity: 0.68; transform: scaleX(1.08); }
        }
        @keyframes floatBoatIdle {
          0%, 100% { transform: translate3d(0px, 0px, 0) rotate(-1.5deg); }
          25%      { transform: translate3d(0px, -2px, 0) rotate(0deg); }
          50%      { transform: translate3d(0px, -2px, 0) rotate(1.5deg); }
          75%      { transform: translate3d(0px, 0px, 0) rotate(0deg); }
        }
        @keyframes floatBoatSail {
          0%, 100% { transform: translate3d(0px, 0px, 0) rotate(-2deg); }
          25%      { transform: translate3d(0px, -2px, 0) rotate(0deg); }
          50%      { transform: translate3d(0px, -3px, 0) rotate(2deg); }
          75%      { transform: translate3d(0px, -1px, 0) rotate(0deg); }
        }
      `}</style>

      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        transform: `scale(${scale})`, transformOrigin: "center",
        imageRendering: "pixelated",
      }}>

        {/* ── GAME VIEWPORT ── */}
        <div style={{
          position: "relative", width: internalW, height: internalH,
          overflow: "hidden", background: isNight ? "#061329" : "#0b8ea8",
          boxShadow: isNight ? "0 0 0 4px #101d2d" : "0 0 0 4px #1f3328",
          imageRendering: "pixelated",
        }}>

          {/* Scrolling world layer — positioned by RAF via ref, not React state */}
          <div ref={worldRef} onPointerDown={handleWorldTap} style={{
            position: "absolute",
            width: MAP_COLS * TILE, height: MAP_ROWS * TILE,
            transform: `translate(${-Math.round(camRef.current.x)}px, ${-Math.round(camRef.current.y)}px)`,
            willChange: "transform",
            zIndex: 1
          }}>
            <canvas ref={waterCanvasRef} style={{ position: "absolute", left: 0, top: 0, zIndex: -10, pointerEvents: "none" }} />
            <canvas ref={landCanvasRef} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }} />
            {/* Tap-to-move visual marker */}
            <TapMarker tapTarget={tapTarget} TILE={TILE} isSailing={isSailing} />
            
            {staticEnvNodes}
            {bridgeNodes}
            {saadNpcNode}

            {/* Render Buildings */}
            {SHOPS.map(shop => (
              <Building key={shop.id} shop={shop} isNear={nearShop === shop.id} isNight={isNight} />
            ))}

            {/* Nocturnal world lighting: warm harbor dock lanterns, cyan lab crystal aura, moonlit ocean glints & forest fireflies */}
            {isNight && (
              <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 430 }}>
                {[
                  // Main Harbor Dock & Mini-Dock Warm Lantern Pools
                  { x: 28.5 * TILE, y: 28.2 * TILE, size: 112, color: "rgba(255, 196, 98, 0.36)" },
                  { x: 2.5 * TILE, y: 6.5 * TILE, size: 68, color: "rgba(255, 196, 98, 0.28)" },
                  { x: 34.5 * TILE, y: 6.5 * TILE, size: 68, color: "rgba(255, 196, 98, 0.28)" },
                  { x: 17.5 * TILE, y: 17.5 * TILE, size: 68, color: "rgba(255, 196, 98, 0.28)" },
                  { x: 34.5 * TILE, y: 16.5 * TILE, size: 68, color: "rgba(255, 196, 98, 0.28)" },
                  { x: 2.5 * TILE, y: 29.5 * TILE, size: 68, color: "rgba(255, 196, 98, 0.28)" },
                  // Cyan Crystal near Lab
                  { x: 32.5 * TILE, y: 17.5 * TILE, size: 64, color: "rgba(88, 240, 224, 0.30)" },
                ].map((glow, idx) => (
                  <div
                    key={`nglow-${idx}`}
                    style={{
                      position: "absolute",
                      left: glow.x - glow.size / 2,
                      top: glow.y - glow.size / 2,
                      width: glow.size,
                      height: glow.size,
                      borderRadius: "50%",
                      background: `radial-gradient(circle, ${glow.color} 0%, transparent 72%)`,
                      mixBlendMode: "screen",
                    }}
                  />
                ))}

                {/* Shimmering moonlight reflections on ocean channels */}
                {[
                  [17, 7], [20, 12], [19, 24], [22, 31], [15, 29], [31, 12], [5, 1],
                  [6, 32], [10, 33], [13, 32],
                ].map(([col, row], idx) => (
                  <div
                    key={`mshimmer-${idx}`}
                    style={{
                      position: "absolute",
                      left: col * TILE + 6,
                      top: row * TILE + 14,
                      width: 18,
                      height: 3,
                      background: "linear-gradient(90deg, transparent, rgba(210, 232, 255, 0.72), transparent)",
                      animation: `moonShimmer ${2.2 + (idx % 3) * 0.6}s steps(4, end) ${(idx * 0.4).toFixed(1)}s infinite`,
                    }}
                  />
                ))}

                {/* Drifting pixel fireflies around woodland groves */}
                {[
                  [6, 9], [10, 21], [7, 24], [24, 9], [31, 19], [28, 22], [11, 14], [12, 26],
                ].map(([col, row], idx) => (
                  <div
                    key={`ff-${idx}`}
                    style={{
                      position: "absolute",
                      left: col * TILE + 12,
                      top: row * TILE + 8,
                      width: 3,
                      height: 3,
                      background: idx % 2 === 0 ? "#e8ff9c" : "#ffd684",
                      boxShadow: "0 0 6px 2px rgba(232, 255, 140, 0.65)",
                      animation: `fireflyFloat ${2.8 + (idx % 3) * 0.7}s steps(6, end) ${(idx * 0.35).toFixed(2)}s infinite`,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Player on foot (when sailing, player sits inside Sailboat rocking unit below) */}
            {!isSailing && (
              <div style={{
                position: "absolute", left: 0, top: 0,
                transform: `translate3d(${pos.col * TILE}px, ${pos.row * TILE}px, 0)`,
                transition: isTransitioning ? "none" : `transform ${moveDurSec}s linear`,
                willChange: "transform",
                width: TILE, height: TILE,
                display: "flex", alignItems: "center", justifyContent: "center",
                zIndex: playerZ,
                pointerEvents: "none",
              }}>
                <PlayerSprite direction={facing} stepping={stepping} costume="casual" />
              </div>
            )}
            
            {/* Pixel-art V-wake ripples */}
            {wakes.map((w, i) => {
              const age = wakes.length - i;
              const tileType = MAP[w.r]?.[w.c];
              if (tileType !== 4) return null;
              const rawAlpha = Math.max(0, 0.72 - (age / 8) * 0.72);
              const alpha = Math.round(rawAlpha * 4) / 4;
              return (
                <div key={w.id} style={{
                  position: "absolute", left: w.c * TILE + 6, top: w.r * TILE + 18,
                  width: 20, height: 8,
                  opacity: alpha,
                  zIndex: -2, pointerEvents: "none",
                }}>
                  <div style={{ position: "absolute", left: 2, top: 2, width: 16, height: 2, background: "#dcf8ff" }} />
                  <div style={{ position: "absolute", left: 0, top: 4, width: 4, height: 2, background: "#8be0f8" }} />
                  <div style={{ position: "absolute", left: 16, top: 4, width: 4, height: 2, background: "#8be0f8" }} />
                </div>
              );
            })}

            {/* ── HANDCRAFTED SAILBOAT (boat + seated player rock together as one wave-synced unit) ── */}
            <div style={{
              position: "absolute", left: 0, top: 0,
              transform: `translate3d(${(isSailing ? pos.col - 0.5 : boatPos.col - 0.25) * TILE}px, ${(isSailing ? pos.row - 0.65 : boatPos.row - 0.55) * TILE}px, 0)`,
              transition: isTransitioning ? "none" : `transform ${isSailing ? `${sailDurSec}s steps(4, end)` : `${moveDurSec}s linear`}`,
              willChange: "transform",
              width: 64, height: 64,
              zIndex: isSailing ? Math.max(boatHullZ, playerZ) : boatHullZ,
              pointerEvents: "auto", cursor: "pointer",
            }} onClick={(e) => { 
              e.stopPropagation();
              if (!isSailing) {
                const adjs = [
                  {c: boatPos.col, r: boatPos.row + 1}, {c: boatPos.col, r: boatPos.row - 1},
                  {c: boatPos.col - 1, r: boatPos.row}, {c: boatPos.col + 1, r: boatPos.row},
                  {c: boatPos.col - 2, r: boatPos.row}, {c: boatPos.col + 2, r: boatPos.row}
                ];
                let dockCol = -1, dockRow = -1;
                for (let adj of adjs) {
                  if (MAP[adj.r]?.[adj.c] === 11) {
                    dockCol = adj.c; dockRow = adj.r; break;
                  }
                }
                if (dockCol !== -1) {
                  const path = findPath(pos.col, pos.row, dockCol, dockRow, canWalk, MAP_COLS, MAP_ROWS);
                  if (path.length > 0) setPath(path);
                }
              }
            }}>
              <div style={{
                position: "relative",
                width: 64, height: 64,
                display: "flex", alignItems: "center", justifyContent: "center",
                transformOrigin: "center bottom",
                animation: isSailing ? "floatBoatSail 0.68s steps(1, end) infinite" : "floatBoatIdle 1.4s steps(1, end) infinite",
              }}>
                <PixelSprite
                  sheet={boatSprite.back}
                  sx={0}
                  sy={0}
                  sw={64}
                  sh={64}
                  scale={1}
                  flipX={boatSprite.flipX}
                />
                {isSailing && (
                  <>
                    {/* Seated player tucked inside cockpit: head/hat unclipped, legs/waist behind front hull rim */}
                    <div style={{
                      position: "absolute",
                      left: boatSprite.seatLeft,
                      top: -6,
                      width: TILE,
                      height: 60,
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "flex-end",
                      justifyContent: "center",
                      zIndex: 2,
                      pointerEvents: "none",
                    }}>
                      <PlayerSprite direction={facing} stepping={false} costume="casual" disableIdle />
                    </div>
                    {/* Foreground wooden boat hull wall rendered over player's lower torso */}
                    <div style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      width: 64,
                      height: 64,
                      zIndex: 3,
                      pointerEvents: "none",
                    }}>
                      <PixelSprite
                        sheet={boatSprite.front}
                        sx={0}
                        sy={0}
                        sw={64}
                        sh={64}
                        scale={1}
                        flipX={boatSprite.flipX}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

          </div>

          {isNight && (
            <>
              {/* Deep sapphire nocturnal multiply veil with soft hero lantern illumination cutout */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "radial-gradient(circle 125px at 50% 50%, rgba(16, 28, 66, 0.34) 0%, rgba(8, 15, 42, 0.72) 100%)",
                  mixBlendMode: "multiply",
                  pointerEvents: "none",
                  zIndex: 448,
                }}
              />
              {/* Cool moonlit rim + ambient depth vignette + gentle starry glints */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "radial-gradient(circle 90px at 50% 50%, rgba(255, 212, 132, 0.08) 0%, transparent 72%), radial-gradient(ellipse at center, transparent 48%, rgba(4, 8, 22, 0.56) 100%)",
                  pointerEvents: "none",
                  zIndex: 450,
                }}
              />
            </>
          )}

          <SceneNavButtons />

          {/* ── COMPACT HORIZONTAL PAPER SCROLL MINIMAP ── */}
          {phase === "free" && (
            <div style={{
              position: "absolute", top: 6, right: 6, zIndex: 5000,
              width: 84, height: 64,
              backgroundImage: "url(/assets/ui/minimap_scroll.png)",
              backgroundSize: "100% 100%",
              imageRendering: "pixelated",
              filter: "drop-shadow(2px 3px 0 rgba(0,0,0,0.42))",
              pointerEvents: "auto",
            }}>
              <svg
                width={60} height={54}
                viewBox={`0 0 ${MAP_COLS} ${MAP_ROWS}`}
                style={{
                  position: "absolute",
                  left: 12,
                  top: 5,
                  display: "block",
                  imageRendering: "pixelated",
                  outline: "1px solid rgba(72, 48, 28, 0.45)",
                }}
              >
                {/* Map tiles — pre-computed once, never changes */}
                {minimapTiles}
                {/* Building markers — clickable */}
                {SHOPS.map(shop => {
                  const colors = {
                    newsroom: "#8C7050", library: "#BD5E50",
                    musicroom: "#9F4A80", lab: "#5B9F6C",
                    nomadshome: "#DAAA44", dock: "#C17D3A",
                  };
                  // Music room is now unlocked and colored
                  const isLocked = false;
                  return (
                    <rect
                      key={shop.id}
                      x={shop.col - 2} y={shop.row - 2}
                      width={5} height={3}
                      fill={isLocked ? "#554422" : (colors[shop.id] || "#fff")}
                      stroke={isLocked ? "#886633" : "#fff"} strokeWidth={0.3}
                      strokeDasharray={isLocked ? "1 0.5" : undefined}
                      style={{ cursor: "pointer", opacity: isLocked ? 0.65 : 1 }}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        const teleport = () => {
                          if (isSailing) {
                            setIsSailing(false);
                            setBoatPos({ col: 28, row: 30 });
                          }
                          if (shop.id === "dock") {
                            setPos({ col: 29, row: 29 });
                          } else {
                            setPos({ col: shop.col, row: shop.row + 1 });
                          }
                          setNearShop(shop.id === "dock" ? null : shop.id);
                        };
                        
                        if (triggerTransition) {
                          triggerTransition(teleport);
                        } else {
                          teleport();
                        }
                      }}
                    />
                  );
                })}
                {/* Player dot */}
                <circle cx={pos.col + 0.5} cy={pos.row + 0.5} r={0.8} fill="#fff" stroke="#000" strokeWidth={0.3} />
              </svg>
            </div>
          )}

          {/* Proximity prompt */}
          {phase === "free" && (activeShop || isOnBoat || isNearDockWhileSailing || (isStandingOnDock && !isOnBoat) || (Math.abs(pos.col - 9) <= 1 && Math.abs(pos.row - 22) <= 1)) && (
            <div 
              onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); triggerAction(); }}
              style={{
              position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)", padding: "3px 10px",
              ...rpgFrameStyle("slab", { compact: true }),
              zIndex: 6000, pointerEvents: "auto", cursor: "pointer", display: "flex", gap: 8, alignItems: "center",
              whiteSpace: "nowrap", color: "#f3efe4"
            }}>
              <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 11, color: "#f3efe4", textShadow: "1px 1px 0 #171a20" }}>
                {(Math.abs(pos.col - 9) <= 1 && Math.abs(pos.row - 22) <= 1) && <span>TALK TO SAAD</span>}
                {(! (Math.abs(pos.col - 9) <= 1 && Math.abs(pos.row - 22) <= 1)) && activeShop && <><DoorOpen size={8} /><span>ENTER {activeShop.label}</span></>}
                {(! (Math.abs(pos.col - 9) <= 1 && Math.abs(pos.row - 22) <= 1)) && isOnBoat && <span>SAIL BOAT</span>}
                {(! (Math.abs(pos.col - 9) <= 1 && Math.abs(pos.row - 22) <= 1)) && isNearDockWhileSailing && <span>DROP ANCHOR</span>}
                {(! (Math.abs(pos.col - 9) <= 1 && Math.abs(pos.row - 22) <= 1)) && isStandingOnDock && !isOnBoat && <span>BOARD BOAT</span>}
              </div>
              <div style={{ fontSize: 10, color: "#f6e09a", background: "#272b33", border: "1px solid #121418", boxShadow: "inset 1px 1px 0 #707887", padding: "1px 5px" }}>SPACE/A</div>
            </div>
          )}

          {/* Intro dialogue */}
          {phase !== "free" && (
            <div style={{
              position: "absolute", top: 16, left: 8, right: 8,
              ...rpgFrameStyle("slab"),
              padding: "5px 9px 4px",
              zIndex: 6000
            }}>
              <StoneCornerBolts />
              <div style={{
                position: "absolute", top: -21, left: 40, background: "#2c313a", border: "2px solid #14161b",
                boxShadow: "inset 1px 1px 0 #8f98a8, inset -1px -1px 0 #1b1e24, 0 2px 0 #090a0d",
                padding: "1px 8px", fontSize: 13, color: "#cde8b5", textShadow: "1px 1px 0 #14161b",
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
                  <div style={{ fontSize: 16, lineHeight: 2.1, minHeight: 28, color: "#f3efe4", textShadow: "1px 1px 0 #171a20" }}>
                    This is the village. Each building leads to a different part of my work. Walk up to any door and press{' '}
                    <span style={{ display: "inline-block", background: "#272b33", border: "1px solid #121418", borderBottomWidth: 2, boxShadow: "inset 1px 1px 0 #707887", padding: "1px 5px", fontFamily: "'Micro 5', monospace", fontSize: 13, lineHeight: 1.15, verticalAlign: "middle", color: "#f6e09a", margin: "0 2px", whiteSpace: "nowrap", textShadow: "none" }}>SPACE</span>
                    {' '}to step inside.
                    <span style={{ animation: "dialogBlink 0.5s step-end infinite" }}>&#x258A;</span>
                  </div>
                  <div style={{ marginTop: 6, display: "flex", justifyContent: "flex-end" }}>
                    <button onClick={() => setPhase("free")} onPointerDown={(e) => { e.preventDefault(); setPhase("free"); }} style={{
                      fontFamily: "'Micro 5', monospace", fontSize: 13, background: "#333944", color: "#f6ecd2",
                      border: "2px solid #14161b", boxShadow: "inset 1px 1px 0 #8d96a6, inset -1px -1px 0 #1e222a, 0 2px 0 #0a0b0e",
                      padding: "4px 10px", cursor: "pointer",
                      display: "flex", alignItems: "center",
                    }}>
                      <span style={{ fontSize: 9, color: "#f0d486", marginRight: 6, background: "#1f232a", padding: "1px 4px" }}>SPACE/A</span>
                      GOT IT
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      </div>
      <ControlBar />
    </div>
  );
}
