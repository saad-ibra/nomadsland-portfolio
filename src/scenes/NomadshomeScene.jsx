"use client";
import React, { useState, useEffect, useRef, useCallback, useMemo, memo } from "react";
import { useForm, ValidationError } from '@formspree/react';
import { useGame } from '../context/GameContext.jsx';
import { useSmoothPixelGrid } from '../hooks/useSmoothPixelGrid.js';
import { useViewport } from '../hooks/useViewport.js';
import { TILE } from '../engine/constants';
import PlayerSprite from "../components/sprites/PlayerSprite";
import SaadSprite from "../components/sprites/SaadSprite";
import PixelSprite from "../components/sprites/PixelSprite";
import InteriorTilemapCanvas, { paintZeldaWall } from "../components/ui/InteriorTilemapCanvas";
import ControlBar from "../components/ui/ControlBar";
import DialogueBox, { rpgFrameStyle, SceneNavButtons } from "../components/ui/DialogueBox";
import { usePlayerMovement } from "../hooks/usePlayerMovement";
import { useTapToMove, TapMarker } from "../hooks/useTapToMove.jsx";
import { getSharedAudioCtx, playWoodStep, playBlip } from "../engine/sfx";
import { SHEETS } from "../engine/spriteAtlas";
import ExitDoor from "../components/sprites/ExitDoor";

// --- MAP CONFIG ---
const MAP_COLS = 16;
const MAP_ROWS = 12;

const MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1],
];

const START_POS = { col: 7, row: 10 };

const isBedMattressTile = (c, r) => c >= 1 && c <= 3 && r >= 2 && r <= 4;

/** Pixel-art sleeping hero tucked under the quilt on the bed pillow, with floating Zzz */
function SleepingPlayerOnBed() {
  return (
    <div
      style={{
        position: "absolute",
        left: 1 * TILE,
        top: 1 * TILE,
        width: 3 * TILE,
        height: 4 * TILE,
        zIndex: 45,
        pointerEvents: "none",
      }}
    >
      {/* Tucked-in sleeping hero head peeking over the pillow above the real bed quilt */}
      <div
        style={{
          position: "absolute",
          left: 34,
          top: 28,
          width: 28,
          height: 24,
          imageRendering: "pixelated",
        }}
      >
        <svg width="28" height="24" viewBox="0 0 14 12" shapeRendering="crispEdges" aria-hidden="true">
          {/* Green Link-style sleeping cap & hair */}
          <rect x="4" y="1" width="6" height="2" fill="#2b7a3d" />
          <rect x="3" y="2" width="8" height="2" fill="#358e49" />
          <rect x="10" y="3" width="3" height="2" fill="#2b7a3d" />
          <rect x="3" y="4" width="8" height="2" fill="#d89c42" />
          {/* Peaceful sleeping face + shut eyelids */}
          <rect x="3" y="6" width="8" height="4" fill="#f5c694" />
          <rect x="4" y="8" width="2" height="1" fill="#2b1a0e" />
          <rect x="8" y="8" width="2" height="1" fill="#2b1a0e" />
          {/* Crisp folded sheet edge */}
          <rect x="1" y="10" width="12" height="2" fill="#f4efe2" />
        </svg>
      </div>

      {/* Floating pixel Zzz */}
      <span style={{
        position: "absolute", left: 56, top: 14,
        fontFamily: "'Micro 5', monospace", fontSize: 13, color: "#d6e6ff",
        textShadow: "1px 1px 0 #101528",
        animation: "sleepZzz 2.1s steps(6, end) infinite",
      }}>Z</span>
      <span style={{
        position: "absolute", left: 66, top: 6,
        fontFamily: "'Micro 5', monospace", fontSize: 10, color: "#b6d2ff",
        textShadow: "1px 1px 0 #101528",
        animation: "sleepZzz 2.1s steps(6, end) 0.7s infinite",
      }}>z</span>
      <span style={{
        position: "absolute", left: 74, top: 0,
        fontFamily: "'Micro 5', monospace", fontSize: 9, color: "#98bcff",
        textShadow: "1px 1px 0 #101528",
        animation: "sleepZzz 2.1s steps(6, end) 1.4s infinite",
      }}>z</span>
    </div>
  );
}

const FURNITURE = [
  { col: 7, row: 7, type: "resume", label: "My Résumé", w: 1, h: 1, collision: true },
  { col: 1, row: 1, type: "bed", label: "Cozy Bed", w: 3, h: 4, collision: true },
  { col: 4, row: 1, type: "nightstand", label: "Nightstand", w: 1, h: 1, collision: true },
  { col: 1, row: 5, type: "plant", label: "Cactus", w: 1, h: 1, collision: true },
  { col: 10, row: 1, type: "kitchen", label: "Kitchenette", w: 4, h: 2, collision: true },
  { col: 14, row: 1, type: "fridge", label: "Fridge", w: 1, h: 2, collision: true },
  { col: 1, row: 6, type: "aquarium", label: "Aquarium", w: 2, h: 2, collision: true },
  { col: 5, row: 6, type: "rug", w: 6, h: 4, collision: false }, 
  { col: 12, row: 9, type: "pc_desk", label: "Workstation", w: 3, h: 2, collision: true },
  { col: 13, row: 5, type: "bookshelf", label: "Bookshelf", w: 2, h: 2, collision: true },
  { col: 1, row: 9, type: "toilet", label: "Toilet", w: 1, h: 2, collision: true },
];

const INTRO_DIALOGUE = [
  "Hey there Stranjuh. I'm ‘Saad Ibra’. This my home. The whole village outside my portfolio, and you standing roight in the middle of it.",
  {
    text: "Use the arrow keys or WASD to walk. Press SPACE near things to interact. If you are on a phone, the buttons below work the same way.",
    highlightControls: true,
  },
  "Head out the front door to reach the village. Take a look around me home first whenever you ready.",
];

const NPC_POS = { col: 8, row: 7 };

const FurnitureSprite = ({ item }) => {
  const { type } = item;
  if (type === "bed") {
    return (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <PixelSprite name="homeBed" scale={2} />
      </div>
    );
  }
  if (type === "nightstand") {
    return (
      <div style={{ width: "100%", height: "100%", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <PixelSprite name="homeNightstand" scale={2} />
        <div style={{ position: "absolute", top: -10, left: 6 }}>
          <PixelSprite name="libLantern" scale={1.25} />
        </div>
      </div>
    );
  }
  if (type === "pc_desk") {
    return (
      <div style={{ width: "100%", height: "100%", position: "relative", display: "flex", alignItems: "flex-start", justifyContent: "center" }}>
        <PixelSprite name="homePcDesk" scale={2} />
        <div style={{ position: "absolute", bottom: 2, left: 32 }}>
          <PixelSprite sheet="indoorProps" sx={5 * 16} sy={23 * 16} sw={16} sh={16} scale={1.5} />
        </div>
      </div>
    );
  }
  if (type === "kitchen") {
    return (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <PixelSprite name="homeKitchen" scale={2} />
        <PixelSprite sheet="indoorsRpg" sx={14 * 16} sy={0} sw={32} sh={32} scale={1} />
      </div>
    );
  }
  if (type === "toilet") {
    return (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
        <PixelSprite name="homeToilet" scale={2} />
      </div>
    );
  }
  if (type === "fridge") {
    return (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <PixelSprite sheet="indoorProps" sx={4 * 16} sy={22 * 16} sw={16} sh={32} scale={2} />
      </div>
    );
  }
  if (type === "rug") return null; // Pre-rendered onto InteriorTilemapCanvas
  if (type === "aquarium") {
    return (
      <div style={{ width: "100%", height: "100%", position: "relative", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
        <PixelSprite sheet="labFloor" sx={5 * 16} sy={16 * 16} sw={32} sh={32} scale={2} style={{ border: "2px solid #2b2118" }} />
        <div style={{ position: "absolute", top: 14, left: 8, animation: "swimRight 7s infinite linear alternate" }}>
          <PixelSprite sheet="fishes" sx={32} sy={0} sw={32} sh={32} scale={0.7} />
        </div>
        <div style={{ position: "absolute", bottom: 10, right: 8, animation: "swimLeft 5.5s infinite linear alternate" }}>
          <PixelSprite sheet="fishes" sx={64} sy={0} sw={32} sh={32} scale={0.65} />
        </div>
      </div>
    );
  }
  if (type === "bookshelf") {
    return (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 2 }}>
        <PixelSprite name="homeBookshelf" scale={1} />
        <PixelSprite name="homeBookshelf" scale={1} />
      </div>
    );
  }
  if (type === "plant") {
    return (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
        <PixelSprite name="homePlant" scale={2} />
      </div>
    );
  }
  if (type === "resume") {
    return (
      <div style={{ width: "100%", height: "100%", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <PixelSprite sheet="indoorProps" sx={6 * 16} sy={23 * 16} sw={16} sh={16} scale={2} />
        <div style={{ position: "absolute", top: 2, left: 6 }}>
          <PixelSprite name="homeResume" scale={1.25} />
        </div>
      </div>
    );
  }
  return null;
};

// ============================================================
//  RETRO BRASS & OAK COMMS RADIO / TELEGRAPH (Tip Line)
// ============================================================
function TipLinePhone({ isNear }) {
  const [hovered, setHovered] = useState(false);
  const active = isNear || hovered;
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "absolute",
        left: 5 * TILE - 4,
        top: 1 * TILE - 10,
        width: 40,
        height: 44,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        filter: active
          ? "brightness(1.15) drop-shadow(0 0 6px rgba(246, 208, 108, 0.75))"
          : "drop-shadow(0 2px 0 rgba(0,0,0,0.45))",
        zIndex: 14,
      }}
    >
      <style>{`
        @keyframes radioBlink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0.25; }
        }
        @keyframes signalFloat {
          0%, 100% { transform: translateX(-50%) translateY(0px); opacity: 0.9; }
          50% { transform: translateX(-50%) translateY(-2px); opacity: 1; }
        }
      `}</style>

      {/* Chunky pixel radio waves above antenna (2x sprite scale) */}
      <svg
        width="16"
        height="10"
        viewBox="0 0 8 5"
        shapeRendering="crispEdges"
        style={{
          position: "absolute",
          top: -6,
          left: "50%",
          transform: "translateX(-50%)",
          animation: "signalFloat 1.6s steps(2) infinite",
          pointerEvents: "none",
        }}
        aria-hidden="true"
      >
        <rect x="3" y="3" width="2" height="2" fill="#180e08" />
        <rect x="3" y="3" width="1" height="1" fill="#ffe284" />
        <rect x="1" y="1" width="1" height="2" fill="#f2c45a" />
        <rect x="6" y="1" width="1" height="2" fill="#f2c45a" />
      </svg>

      {/* True 2x chunky pixel-art oak radio & Morse key (19x20 grid -> 38x40 world px) */}
      <svg
        width="38"
        height="40"
        viewBox="0 0 19 20"
        shapeRendering="crispEdges"
        style={{ display: "block", imageRendering: "pixelated" }}
        aria-hidden="true"
      >
        {/* Antenna + blinking beacon */}
        <rect x="4" y="0" width="2" height="6" fill="#180e08" />
        <rect x="4" y="1" width="1" height="5" fill="#d9a84a" />
        <rect x="4" y="0" width="2" height="1" fill="#ffe680" style={{ animation: "radioBlink 1.2s step-end infinite" }} />

        {/* Chunky oak radio cabinet */}
        <rect x="2" y="5" width="11" height="9" fill="#180e08" />
        <rect x="3" y="6" width="9" height="7" fill="#704526" />
        <rect x="3" y="6" width="9" height="1" fill="#ad7444" />
        <rect x="3" y="12" width="9" height="1" fill="#472814" />

        {/* Pixel speaker grille (left) */}
        <rect x="4" y="8" width="4" height="4" fill="#21140c" />
        <rect x="4" y="8" width="4" height="1" fill="#cdb382" />
        <rect x="4" y="10" width="4" height="1" fill="#cdb382" />

        {/* Glowing amber dial + green LED (right) */}
        <rect x="9" y="8" width="2" height="2" fill="#f5c058" />
        <rect x="10" y="8" width="1" height="2" fill="#cf3e3e" />
        <rect x="11" y="7" width="1" height="1" fill="#64ffb8" style={{ animation: "radioBlink 1.4s step-end infinite" }} />
        <rect x="9" y="11" width="2" height="1" fill="#e8c062" />

        {/* Chunky brass Morse telegraph paddle */}
        <rect x="13" y="11" width="4" height="3" fill="#180e08" />
        <rect x="14" y="11" width="2" height="1" fill="#e6be62" />
        <rect x="14" y="12" width="2" height="1" fill="#59351c" />

        {/* Chunky oak side table */}
        <rect x="1" y="13" width="17" height="2" fill="#180e08" />
        <rect x="2" y="13" width="15" height="1" fill="#9c663b" />
        <rect x="2" y="15" width="2" height="4" fill="#180e08" />
        <rect x="2" y="15" width="1" height="4" fill="#6b4123" />
        <rect x="15" y="15" width="2" height="4" fill="#180e08" />
        <rect x="15" y="15" width="1" height="4" fill="#543118" />
        <rect x="3" y="17" width="13" height="1" fill="#472814" />
      </svg>
    </div>
  );
}

function TipLineForm({ onClose }) {
  const [state, handleSubmit] = useForm('mljrjbde');
  const [category, setCategory] = useState('tip');
  const formRef = useRef(null);

  const CATEGORIES = [
    { id: 'review', label: '[*] REVIEW', color: '#d4af37' },
    { id: 'comment', label: '[>] COMMENT', color: '#4a90d9' },
    { id: 'complaint', label: '[!] COMPLAINT', color: '#c03030' },
    { id: 'tip', label: '[?] TIP', color: '#228b22' },
  ];

  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeTag = document.activeElement?.tagName;
      const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA";
      
      if (e.key === "Escape" || (!isTyping && e.key.toLowerCase() === "b")) {
        onClose();
      } else if (!isTyping && (e.key === " " || e.key.toLowerCase() === "a")) {
        e.preventDefault();
        if (formRef.current && typeof formRef.current.requestSubmit === "function") {
          formRef.current.requestSubmit();
        } else if (formRef.current) {
          formRef.current.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (state.succeeded) {
    return (
      <div style={{ textAlign: "center", padding: 20 }}>
        <h3 style={{ fontSize: 20, color: "#228b22", marginBottom: 16 }}>SENT!</h3>
        <p style={{ fontSize: 12, color: "#333", marginBottom: 16 }}>Message received loud and clear.</p>
        <button onClick={onClose} style={{ fontFamily: "'Micro 5', monospace", fontSize: 12, background: "#000", color: "#fff", padding: "6px 10px", border: "none", cursor: "pointer" }}>CLOSE</button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 8, textAlign: "left", fontFamily: "'Micro 5', monospace" }}>
      <input type="hidden" name="category" value={category} />
      
      <div>
        <label style={{ display: "block", fontSize: 12, fontWeight: "bold", marginBottom: 2, color: "#111" }}>CATEGORY</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              style={{
                fontFamily: "'Micro 5', monospace", fontSize: 10,
                background: category === cat.id ? cat.color : "#fff",
                color: category === cat.id ? "#fff" : "#111",
                border: "1px solid #111",
                padding: "4px", cursor: "pointer"
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label style={{ display: "block", fontSize: 12, fontWeight: "bold", marginBottom: 2, color: "#111" }}>NAME</label>
        <input name="name" required style={{ width: "100%", padding: 4, boxSizing: "border-box", border: "1px solid #111", background: "#fff", fontFamily: "'Micro 5', monospace", fontSize: 12, color: "#111" }} />
        <ValidationError field="name" prefix="Name" errors={state.errors} style={{ fontSize: 10, color: "#c03030", marginTop: 2, display: "block" }} />
      </div>
      <div>
        <label style={{ display: "block", fontSize: 12, fontWeight: "bold", marginBottom: 2, color: "#111" }}>CONTACT</label>
        <input name="email" required style={{ width: "100%", padding: 4, boxSizing: "border-box", border: "1px solid #111", background: "#fff", fontFamily: "'Micro 5', monospace", fontSize: 12, color: "#111" }} />
        <ValidationError field="email" prefix="Email" errors={state.errors} style={{ fontSize: 10, color: "#c03030", marginTop: 2, display: "block" }} />
      </div>
      <div>
        <label style={{ display: "block", fontSize: 12, fontWeight: "bold", marginBottom: 2, color: "#111" }}>MESSAGE</label>
        <textarea name="message" required rows={3} style={{ width: "100%", padding: 4, boxSizing: "border-box", border: "1px solid #111", background: "#fff", fontFamily: "'Micro 5', monospace", fontSize: 12, resize: "none", color: "#111" }} />
        <ValidationError field="message" prefix="Message" errors={state.errors} style={{ fontSize: 10, color: "#c03030", marginTop: 2, display: "block" }} />
      </div>
      <button type="submit" disabled={state.submitting} style={{ fontFamily: "'Micro 5', monospace", fontSize: 12, background: "#000", color: "#fff", padding: "8px", border: "none", cursor: "pointer", marginTop: 4, boxShadow: "2px 2px 0 rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        {state.submitting ? "SENDING..." : "SUBMIT"}
      </button>
      {state.errors && state.errors.length > 0 && <div style={{ fontSize: 10, color: "#c03030", textAlign: "center" }}>Failed to send. Try again.</div>}
    </form>
  );
}

const HOME_SHEETS = [SHEETS.innerZelda.src, SHEETS.floorsRpg.src, SHEETS.buildingsRpg.src, SHEETS.indoorsRpg.src];

function paintHomeTile(ctx, [inner, floors, br, ir], { r, c, tile, x, y, map, cols, rows }) {
  if (tile === 1) {
    paintZeldaWall(ctx, inner, br, { r, c, map, cols, rows, wallCode: 1 });
    return;
  }
  // Clean warm horizontal oak floorboards (no diamond parquet)
  const fc = 15 + (c % 2);
  const fr = 16 + (r % 2);
  ctx.drawImage(ir, fc * 16, fr * 16, 16, 16, x, y, TILE, TILE);
  if ((r + c) % 2 === 0) {
    ctx.fillStyle = "rgba(82, 46, 26, 0.25)";
    ctx.fillRect(x + ((r * 7 + c * 11) % 20) + 4, y + 10, 2, 10);
  }

  // Cozy rug area (cols 5..10, rows 6..9)
  if (c >= 5 && c <= 10 && r >= 6 && r <= 9) {
    const rc = c === 5 ? 7 : c === 10 ? 10 : 8 + (c % 2);
    const rr = r === 6 ? 9 : r === 9 ? 12 : 10 + (r % 2);
    ctx.drawImage(floors, rc * 16, rr * 16, 16, 16, x, y, TILE, TILE);
  }
}

const StaticWorld = memo(({ isNight }) => (
  <>
    <InteriorTilemapCanvas
      map={MAP}
      cols={MAP_COLS}
      rows={MAP_ROWS}
      sheets={HOME_SHEETS}
      paintTile={paintHomeTile}
    />
    <ExitDoor col={7} row={11} />
    {/* Cozy Cottage 2-Bay & Single Windows (sunlit sky by day, starry moonlit pane at night) */}
    <div style={{ position: "absolute", left: 3.8 * TILE, top: 0, width: TILE, height: TILE, display: "flex", zIndex: 15, pointerEvents: "none" }}>
      {isNight ? (
        <div style={{
          width: 32, height: 32, boxSizing: "border-box",
          border: "3px solid #3c2618", background: "linear-gradient(180deg, #0b132b 0%, #162447 100%)",
          boxShadow: "inset 0 0 0 2px #5c3d28", position: "relative",
        }}>
          <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 2, marginLeft: -1, background: "#3c2618" }} />
          <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 2, marginTop: -1, background: "#3c2618" }} />
          <div style={{ position: "absolute", left: 5, top: 5, width: 2, height: 2, background: "#e8f0ff" }} />
          <div style={{ position: "absolute", right: 6, top: 7, width: 2, height: 2, background: "#b8d0ff" }} />
          <div style={{ position: "absolute", left: 8, bottom: 6, width: 2, height: 2, background: "#f6e8a6" }} />
        </div>
      ) : (
        <PixelSprite sheet="interior16" sx={136} sy={2} sw={32} sh={39} width={32} height={32} />
      )}
    </div>
    <div style={{
      position: "absolute",
      left: 6.5 * TILE,
      top: 0,
      width: 2 * TILE,
      height: TILE,
      display: "flex",
      zIndex: 15,
      pointerEvents: "none",
      filter: "drop-shadow(0 1px 0 rgba(0,0,0,0.4))",
    }}>
      {isNight ? (
        <>
          <div style={{
            width: 32, height: 32, boxSizing: "border-box",
            border: "3px solid #3c2618", borderRightWidth: 1, background: "linear-gradient(180deg, #0b132b 0%, #162447 100%)",
            boxShadow: "inset 0 0 0 2px #5c3d28", position: "relative",
          }}>
            <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 2, marginLeft: -1, background: "#3c2618" }} />
            <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 2, marginTop: -1, background: "#3c2618" }} />
            <div style={{ position: "absolute", left: 6, top: 6, width: 5, height: 5, background: "#f6e8a6", boxShadow: "1px 1px 0 #162447" }} />
            <div style={{ position: "absolute", left: 9, top: 5, width: 3, height: 3, background: "#0b132b" }} />
          </div>
          <div style={{
            width: 32, height: 32, boxSizing: "border-box",
            border: "3px solid #3c2618", borderLeftWidth: 1, background: "linear-gradient(180deg, #0b132b 0%, #162447 100%)",
            boxShadow: "inset 0 0 0 2px #5c3d28", position: "relative",
          }}>
            <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 2, marginLeft: -1, background: "#3c2618" }} />
            <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 2, marginTop: -1, background: "#3c2618" }} />
            <div style={{ position: "absolute", left: 6, top: 7, width: 2, height: 2, background: "#e8f0ff" }} />
            <div style={{ position: "absolute", right: 7, top: 6, width: 2, height: 2, background: "#f6e8a6" }} />
            <div style={{ position: "absolute", right: 6, bottom: 6, width: 2, height: 2, background: "#b8d0ff" }} />
          </div>
        </>
      ) : (
        <>
          <PixelSprite sheet="interior16" sx={136} sy={2} sw={32} sh={39} width={32} height={32} />
          <PixelSprite sheet="interior16" sx={136} sy={2} sw={32} sh={39} width={32} height={32} />
        </>
      )}
      <PixelSprite sheet="interior16" sx={126} sy={78} sw={11} sh={44} width={11} height={32} style={{ position: "absolute", left: -4, top: 0, zIndex: 2 }} />
      <PixelSprite sheet="interior16" sx={165} sy={78} sw={11} sh={44} width={11} height={32} style={{ position: "absolute", right: -4, top: 0, zIndex: 2 }} />
    </div>
    <div style={{ position: "absolute", left: 10.5 * TILE, top: 0, zIndex: 15, pointerEvents: "none" }}>
      <PixelSprite name="innPainting" scale={1} />
    </div>
    {/* Sunlight beams by day; crisp silver-blue moonlit beams by night */}
    <div style={{
      position: "absolute", top: TILE - 3, left: 3.8 * TILE - 8, width: TILE + 16, height: TILE * 4.2,
      background: isNight
        ? "linear-gradient(to bottom, rgba(164, 198, 255, 0.22) 0%, rgba(118, 156, 238, 0.08) 65%, transparent 100%)"
        : "linear-gradient(to bottom, rgba(255, 236, 178, 0.2), transparent)",
      clipPath: "polygon(8px 0, calc(100% - 8px) 0, 100% 100%, 0 100%)",
      pointerEvents: "none", zIndex: 300,
    }} />
    <div style={{
      position: "absolute", top: TILE - 3, left: 6.5 * TILE - 14, width: 2 * TILE + 28, height: TILE * 5.3,
      background: isNight
        ? "linear-gradient(to bottom, rgba(172, 206, 255, 0.26) 0%, rgba(114, 154, 240, 0.11) 58%, transparent 100%)"
        : "linear-gradient(to bottom, rgba(255, 236, 178, 0.24) 0%, rgba(255, 228, 160, 0.12) 55%, transparent 100%)",
      clipPath: "polygon(14px 0, calc(100% - 14px) 0, 100% 100%, 0 100%)",
      pointerEvents: "none", zIndex: 300,
    }}>
      <div style={{ position: "absolute", left: "50%", top: 0, height: "48%", width: 2, background: isNight ? "linear-gradient(to bottom, rgba(12, 18, 38, 0.35), transparent)" : "linear-gradient(to bottom, rgba(22, 14, 8, 0.16), transparent)" }} />
    </div>
  </>
));

export default function NomadshomeScene() {
  const {
    isLandscape,
    changeScene,
    isTransitioning,
    speedMultiplier,
    musicPlaying,
    musicMuted,
    musicVolume,
    isConsoleMinimized,
    isNight,
    setIsNight,
  } = useGame();

  const viewport = useViewport(isLandscape, isConsoleMinimized);
  const { scale, internalW, internalH } = viewport;
  
  const [phase, setPhase] = useState(() => {
    if (sessionStorage.getItem("hasVisitedHome")) return "free";
    sessionStorage.setItem("hasVisitedHome", "true");
    return "intro";
  });
  const [dialogueIndex, setDialogueIndex] = useState(0);
  const [dynamicDialogue, setDynamicDialogue] = useState(null);
  const [openResume, setOpenResume] = useState(false);
  const [openTipLine, setOpenTipLine] = useState(false);
  const [nearPhone, setNearPhone] = useState(false);
  const [isSleeping, setIsSleeping] = useState(false);
  
  const containerRef = useRef(null);
  const resumeScrollRef = useRef(null);



  useEffect(() => {
    if (!openResume) return;
    const handleScroll = (e) => {
      if (!resumeScrollRef.current) return;
      const key = e.key.toLowerCase();
      const scrollAmt = 40;
      if (key === 'arrowdown' || key === 's') {
        resumeScrollRef.current.scrollTop += scrollAmt;
        e.preventDefault();
      } else if (key === 'arrowup' || key === 'w') {
        resumeScrollRef.current.scrollTop -= scrollAmt;
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", handleScroll, { capture: true });
    return () => window.removeEventListener("keydown", handleScroll, { capture: true });
  }, [openResume]);



  useEffect(() => {
    if (containerRef.current) containerRef.current.focus();
  }, [phase]);

  const musicRef = useRef({ audioCtx: null, interval: null });

  // ---- Synth engine: Chill Lofi Electric Piano ----
  const playStep = useCallback((idx, vol, muted) => {
    if (muted || vol === 0) return;
    try {
      if (!musicRef.current.audioCtx) musicRef.current.audioCtx = getSharedAudioCtx();
      const ctx = musicRef.current.audioCtx;
      if (ctx.state === "suspended") ctx.resume();

      const t = ctx.currentTime;
      const si = idx % 16;
      
      // Warm chords (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
      const chordProg = [
        [174.61, 220.00, 261.63, 329.63], // Fmaj7 (F3, A3, C4, E4)
        [164.81, 196.00, 246.94, 293.66], // Em7 (E3, G3, B3, D4)
        [146.83, 174.61, 220.00, 261.63], // Dm7 (D3, F3, A3, C4)
        [130.81, 164.81, 196.00, 246.94], // Cmaj7 (C3, E3, G3, B3)
      ];
      
      const measure = Math.floor(idx / 16) % 4;
      const chord = chordProg[measure];

      // Play chord on beat 1 and slightly syncopated beat 11
      if (si === 0 || si === 10) {
        chord.forEach(freq => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          
          osc.type = "sine"; // smooth e-piano
          osc.frequency.setValueAtTime(freq, t);
          
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(800, t);
          filter.frequency.exponentialRampToValueAtTime(300, t + 1.5);
          
          const v = vol * (si === 0 ? 0.4 : 0.25);
          gain.gain.setValueAtTime(v, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
          
          osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
          osc.start(t); osc.stop(t + 1.6);
        });
      }

      // Gentle lofi vinyl crackle/noise
      if (si % 8 === 0) {
        const bufSize = ctx.sampleRate * 0.1;
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        
        const nFilter = ctx.createBiquadFilter();
        nFilter.type = "lowpass";
        nFilter.frequency.value = 400; // very muffled crackle

        const nG = ctx.createGain();
        nG.gain.setValueAtTime(vol * 0.05, t);
        nG.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        
        noise.connect(nFilter); nFilter.connect(nG); nG.connect(ctx.destination);
        noise.start(t); noise.stop(t + 0.1);
      }

    } catch (e) {}
  }, []);

  useEffect(() => {
    if (!musicPlaying) {
      if (musicRef.current.interval) clearInterval(musicRef.current.interval);
      return;
    }
    let step = 0;
    const ms = Math.round(200 / speedMultiplier);
    musicRef.current.interval = setInterval(() => {
      playStep(step++, musicVolume, musicMuted);
    }, ms);
    return () => { if (musicRef.current.interval) clearInterval(musicRef.current.interval); };
  }, [musicPlaying, musicVolume, musicMuted, speedMultiplier, playStep]);

  const isWalkable = useCallback((targetC, targetR) => {
    if (targetR < 0 || targetR >= MAP_ROWS || targetC < 0 || targetC >= MAP_COLS) return false;
    const tile = MAP[targetR][targetC];
    if (tile === 1) return false;
    if (FURNITURE.some(f => f.collision && targetC >= f.col && targetC < f.col + f.w && targetR >= f.row && targetR < f.row + f.h)) return false;
    return true;
  }, []);

  const enterBedSleep = useCallback(() => {
    setPath([]);
    setIsSleeping(true);
    setIsNight((prev) => !prev);
  }, [setIsNight]);

  const { pos, setPos, facing, setFacing, stepping, setPath, tapTarget, triggerAction } = usePlayerMovement({
    sceneId: "nomadshome_studio",
    initialPos: START_POS,
    isActive: phase === "free" && !isTransitioning && !openResume && !openTipLine && !isSleeping,
    speedMultiplier,
    canWalk: isWalkable,
    onMove: (nc, nr) => {
      playWoodStep();
      setNearPhone(nc >= 4 && nc <= 6 && nr >= 0 && nr <= 2);
      if (MAP[nr]?.[nc] === 2) changeScene('village');
      return false;
    },
    onAction: () => {
      let checkR = pos.row; let checkC = pos.col;
      if (facing === "up") checkR--; else if (facing === "down") checkR++; else if (facing === "left") checkC--; else if (facing === "right") checkC++;
      
      if (nearPhone) {
        playBlip();
        setOpenTipLine(true);
        return;
      }
      
      if (checkC === NPC_POS.col && checkR === NPC_POS.row) {
        playBlip();
        setDynamicDialogue(null);
        setPhase("talking");
        setDialogueIndex(0);
        return;
      }

      const item = FURNITURE.find(f => checkC >= f.col && checkC < f.col + f.w && checkR >= f.row && checkR < f.row + f.h);
      
      if (item) {
        if (item.type === "pc_desk") return;
        playBlip();
        if (item.type === "resume") { setOpenResume(true); return; }
        if (item.type === "bed") { setPos({ col: 2, row: 2 }); enterBedSleep(); return; }
        if (item.type === "kitchen") setDynamicDialogue({ speaker: "KITCHEN", lines: ["A neat little kitchen."] });
        else if (item.type === "toilet") setDynamicDialogue({ speaker: "TOILET", lines: ["Aa my throne.", "This is where I do my most intense debugging."] });
        else if (item.type === "fridge") setDynamicDialogue({ speaker: "FRIDGE", lines: ["Nothing but energy drinks, leftover pizza, and a single happy lemon."] });
        else if (item.type === "aquarium") setDynamicDialogue({ speaker: "AQUARIUM", lines: ["That's Crouton and Quake.", "They are verr gud bois."] });
        else if (item.type === "bookshelf") setDynamicDialogue({ speaker: "BOOKSHELF", lines: ["A bunch of sci-fi novels and old programming textbooks...", "...that I've honestly never read."] });
        else if (item.type === "nightstand") setDynamicDialogue({ speaker: "NIGHTSTAND", lines: ["My most valuable cabinet, code-named 'The Dust-Bin'.", "Has everything i ever need in it"] });
        else if (item.type === "plant") setDynamicDialogue({ speaker: "PLANT", lines: ["Hi Raaj"] });
        else setDynamicDialogue({ speaker: (item.label || "OBJECT").toUpperCase(), lines: [`You look at ${item.label || "object"}.`, "tczo,,, noice"] });
        setPhase("talking");
        setDialogueIndex(0);
        return;
      }
    }
  });
  const worldRef = useRef(null);
  const handleWorldTap = useTapToMove(worldRef, pos, isWalkable, setPath, MAP_COLS, MAP_ROWS, phase === "free" && !isTransitioning && !isSleeping);

  const wakeUpFromBed = useCallback(() => {
    setIsSleeping(false);
    setFacing("right");
    setPos({ col: 4, row: 3 });
  }, [setFacing, setPos]);

  useEffect(() => {
    if (!isSleeping) return;
    const onWakeKey = (e) => {
      const k = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " ", "enter", "escape"].includes(k)) {
        e.preventDefault();
        e.stopPropagation();
        wakeUpFromBed();
      }
    };
    window.addEventListener("keydown", onWakeKey, { capture: true });
    return () => window.removeEventListener("keydown", onWakeKey, { capture: true });
  }, [isSleeping, wakeUpFromBed]);


  const playerRef = useRef(null);
  const playerGlowRef = useRef(null);
  useSmoothPixelGrid({ pos, internalW, internalH, mapCols: MAP_COLS, mapRows: MAP_ROWS, speedMultiplier, worldRef, playerRef, playerGlowRef });

  // Compute what the player is facing for the proximity prompt
  const activePrompt = useMemo(() => {
    if (phase !== "free" || openResume || openTipLine || isSleeping) return null;
    if (nearPhone) return "USE COMMS";
    
    let checkR = pos.row; let checkC = pos.col;
    if (facing === "up") checkR--; else if (facing === "down") checkR++; else if (facing === "left") checkC--; else if (facing === "right") checkC++;
    
    if (checkC === NPC_POS.col && checkR === NPC_POS.row) return "TALK TO SAAD";
    
    const item = FURNITURE.find(f => checkC >= f.col && checkC < f.col + f.w && checkR >= f.row && checkR < f.row + f.h);
    if (item) {
      if (item.type === "resume") return "READ RÉSUMÉ";
      if (item.type === "pc_desk") return null;
      if (item.type === "bed") return "SLEEP IN BED";
      if (item.type === "bookshelf") return "EXAMINE BOOKS";
      if (item.type === "kitchen") return "EXAMINE KITCHEN";
      if (item.type === "fridge") return "EXAMINE FRIDGE";
      if (item.type === "toilet") return "EXAMINE TOILET";
      if (item.type === "aquarium") return "EXAMINE AQUARIUM";
      if (item.type === "nightstand") return "EXAMINE NIGHTSTAND";
      if (item.type === "plant") return "EXAMINE PLANT";
    }
    return null;
  }, [pos, facing, nearPhone, phase, openResume, openTipLine, isSleeping]);

  return (
    <div ref={containerRef} tabIndex={0} style={{ position: "fixed", inset: 0, display: "flex", flexDirection: isLandscape ? "row" : "column", background: "#05050a", overflow: "hidden", margin: 0, padding: 0, fontFamily: "'Micro 5', monospace", color: "#f4e8d0", userSelect: "none", boxSizing: "border-box", height: "100dvh", width: "100dvw", outline: "none" }}>
      <title>Home | Saad Ibra</title>
      <meta name="description" content="Welcome to my cozy home base. View my résumé, learn more about me, and interact with my pixel art apartment." />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", paddingBottom: isConsoleMinimized ? 64 : 0 }}>
        <style>{`@keyframes dialogBlink { 0%,100%{opacity:1} 50%{opacity:0} } @keyframes lampFlicker { 0%,100%{opacity:0.92;transform:scale(1)} 50%{opacity:1;transform:scale(1.04)} } @keyframes dustParticle { 0% { transform: translateY(0) scale(1); opacity: 0; } 50% { opacity: 0.6; } 100% { transform: translateY(-20px) scale(0.5); opacity: 0; } } @keyframes swimRight { 0% { transform: translateX(-5px) scaleX(1); } 100% { transform: translateX(15px) scaleX(1); } } @keyframes swimLeft { 0% { transform: translateX(5px) scaleX(-1); } 100% { transform: translateX(-15px) scaleX(-1); } } @keyframes sleepZzz { 0% { transform: translateY(4px); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(-10px); opacity: 0; } }`}</style>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${scale})`, transformOrigin: "center", imageRendering: "pixelated" }}>
          <div style={{ position: "relative", width: internalW, height: internalH, overflow: "hidden", background: "#000", boxShadow: isConsoleMinimized ? "0 0 30px rgba(0,0,0,1)" : "0 0 0 4px #2a1c11, 0 0 30px rgba(0,0,0,1)", imageRendering: "pixelated", borderRadius: 4 }}>
            {/* CAMERA CONTAINER */}
            <div ref={worldRef} onPointerDown={handleWorldTap} style={{ position: "absolute", width: MAP_COLS * TILE, height: MAP_ROWS * TILE, transform: "translate(0px, 0px)", willChange: "transform", zIndex: 1 }}>
            <TapMarker tapTarget={tapTarget} TILE={TILE} />

              <StaticWorld isNight={isNight} />
              {FURNITURE.map((item, idx) => {
                let isNear = false;
                if (item.type !== "rug") {
                   isNear = pos.col >= item.col - 1 && pos.col <= item.col + item.w && 
                            pos.row >= item.row - 1 && pos.row <= item.row + item.h;
                }
                return (
                  <div key={`furn-${idx}`} style={{ position: "absolute", left: item.col * TILE, top: item.row * TILE, width: item.w * TILE, height: item.h * TILE, zIndex: item.collision ? ((item.row + item.h - 1) * 10 + 1) : 1, pointerEvents: "none", filter: isNear && phase === "free" && !isSleeping ? "drop-shadow(0 0 6px rgba(244,232,208,0.8))" : "none", transition: "filter 0.2s" }}><FurnitureSprite item={item} /></div>
                );
              })}

              {isSleeping && <SleepingPlayerOnBed />}

              <TipLinePhone isNear={nearPhone} />
              
              <div style={{
                position: "absolute",
                left: NPC_POS.col * TILE,
                top: NPC_POS.row * TILE,
                width: TILE, height: TILE,
                display: "flex", alignItems: "center", justifyContent: "center",
                zIndex: NPC_POS.row * 10,
                filter: Math.abs(NPC_POS.col - pos.col) <= 1 && Math.abs(NPC_POS.row - pos.row) <= 1 && phase === "free" && !isSleeping ? "drop-shadow(0 0 6px rgba(244,232,208,0.6))" : "none",
                transition: "filter 0.2s",
              }}>
                <SaadSprite direction="down" />
              </div>

              {!isSleeping && (
                <div ref={playerRef} style={{ position: "absolute", left: 0, top: 0, willChange: "transform", width: TILE, height: TILE, display: "flex", alignItems: "center", justifyContent: "center", zIndex: pos.row * 10 + 5 }}><PlayerSprite direction={facing} stepping={stepping} costume="casual" /></div>
              )}

              {/* Nighttime lighting pass: rich indigo shadow mask with punched-out lantern/window/aquarium/PC pools */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 420,
                  pointerEvents: "none",
                  opacity: isNight ? 1 : 0,
                  transition: "opacity 0.65s ease",
                  mixBlendMode: "multiply",
                  background: [
                    "radial-gradient(circle 135px at 138px 46px, rgba(255, 232, 168, 0.06) 0%, rgba(30, 44, 96, 0.62) 100%)",
                    "radial-gradient(circle 125px at 64px 224px, rgba(176, 245, 255, 0.12) 0%, rgba(30, 44, 96, 0.62) 100%)",
                    "radial-gradient(circle 130px at 432px 304px, rgba(172, 226, 255, 0.12) 0%, rgba(30, 44, 96, 0.62) 100%)",
                    "radial-gradient(ellipse 115px 140px at 240px 140px, rgba(204, 222, 255, 0.18) 0%, rgba(26, 38, 86, 0.64) 100%)",
                  ].join(", "),
                  backgroundColor: "rgba(32, 46, 98, 0.58)",
                }}
              />
              {/* Player-centered warm lantern bloom at night (tracks player smoothly when awake) */}
              <div
                ref={playerGlowRef}
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: TILE,
                  height: TILE,
                  transform: `translate(${pos.col * TILE}px, ${pos.row * TILE}px)`,
                  willChange: "transform",
                  zIndex: 422,
                  pointerEvents: "none",
                  opacity: isNight && !isSleeping ? 1 : 0,
                  transition: "opacity 0.5s ease",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: TILE / 2 - 110,
                    top: TILE / 2 - 110,
                    width: 220,
                    height: 220,
                    background: "radial-gradient(circle 96px at 50% 50%, rgba(255, 212, 132, 0.30) 0%, rgba(255, 168, 72, 0.10) 48%, transparent 76%)",
                    mixBlendMode: "screen",
                    pointerEvents: "none",
                  }}
                />
              </div>

              {/* Additive warm bedside lantern, bioluminescent aquarium & workstation screen bloom */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 421,
                  pointerEvents: "none",
                  opacity: isNight ? 1 : 0,
                  transition: "opacity 0.65s ease",
                  mixBlendMode: "screen",
                  background: [
                    "radial-gradient(circle 92px at 138px 42px, rgba(255, 192, 86, 0.34) 0%, rgba(255, 152, 54, 0.10) 52%, transparent 78%)",
                    "radial-gradient(circle 76px at 64px 224px, rgba(64, 224, 255, 0.24) 0%, rgba(36, 156, 224, 0.08) 58%, transparent 82%)",
                    "radial-gradient(circle 84px at 432px 304px, rgba(96, 192, 255, 0.24) 0%, transparent 78%)",
                    "radial-gradient(ellipse 74px 96px at 240px 116px, rgba(154, 194, 255, 0.18) 0%, transparent 80%)",
                  ].join(", "),
                  animation: isNight ? "lampFlicker 3.4s ease-in-out infinite" : "none",
                }}
              />
            </div>
          </div>

          {/* Sleeping wake-up prompt */}
          {isSleeping && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); wakeUpFromBed(); }}
              style={{
                position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)", padding: "3px 10px",
                ...rpgFrameStyle("slab", { compact: true }),
                zIndex: 6000, pointerEvents: "auto", cursor: "pointer", display: "flex", gap: 8, alignItems: "center",
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ fontSize: 12, color: "#dbe8ff", textShadow: "1px 1px 0 #171a20" }}>
                {isNight ? "NIGHTTIME · SLEEPING IN BED" : "MORNING · SLEEPING IN BED"}
              </span>
              <div style={{ fontSize: 10, color: "#f6e09a", background: "#272b33", border: "1px solid #121418", boxShadow: "inset 1px 1px 0 #707887", padding: "1px 5px" }}>
                MOVE/SPACE TO WAKE
              </div>
            </div>
          )}

          {/* Proximity prompt */}
          {activePrompt && (
            <div 
              onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); triggerAction(); }}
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

          <SceneNavButtons onBackToVillage={() => changeScene('village')} />
          {(phase === "intro" || phase === "talking") && (
            <DialogueBox
              lines={dynamicDialogue ? dynamicDialogue.lines : INTRO_DIALOGUE}
              lineIndex={dialogueIndex}
              onAdvance={() => { playBlip(); setDialogueIndex(i => i + 1); }}
              onDismiss={() => { setPhase("free"); setDynamicDialogue(null); }}
              onBlip={playBlip}
              speaker={dynamicDialogue ? dynamicDialogue.speaker : "SAAD IBRA"}
              portrait={dynamicDialogue ? null : "/favicon.svg"}
              theme="home"
              lastButtonLabel="GOT IT"
            />
          )}

          {openResume && (
            <div
              onClick={() => setOpenResume(false)}
              style={{
                position: "absolute", inset: 0,
                background: "rgba(0,0,0,0.8)",
                display: "flex", alignItems: "center", justifyContent: "center", zIndex: 600,
              }}
            >
              <div
                ref={resumeScrollRef}
                onClick={e => e.stopPropagation()}
                className="resume-scroll"
                style={{
                  background: "#fcfaf5", border: "2px solid #111",
                  width: 480, maxWidth: "95%", maxHeight: internalH - 20,
                  boxShadow: "4px 4px 0 rgba(0,0,0,0.8)",
                  overflow: "auto", display: "flex", flexDirection: "column",
                  fontFamily: "'Micro 5', monospace", padding: "20px",
                  color: "#111", fontSize: "16px", lineHeight: "1.6",
                  textAlign: "left"
                }}
              >
                {/* Header (Left Aligned) */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "1px solid #111", paddingBottom: "8px", marginBottom: "12px", position: "sticky", top: "-20px", background: "#fcfaf5", zIndex: 5 }}>
                  <div>
                    <div style={{ fontSize: "32px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px" }}>Saad Ibra</div>
                    <div style={{ fontSize: "16px", marginTop: "6px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      <a href="https://linkedin.com/in/saadibrahimkhan" target="_blank" rel="noopener noreferrer" style={{background: "#fff", color: "#111", padding: "3px 5px", textDecoration: "none", border: "1px solid #111", boxShadow: "1px 1px 0 rgba(0,0,0,0.2)", letterSpacing: "0.5px"}}>LINKEDIN</a>
                      <a href="https://github.com/saad-ibra" target="_blank" rel="noopener noreferrer" style={{background: "#fff", color: "#111", padding: "3px 5px", textDecoration: "none", border: "1px solid #111", boxShadow: "1px 1px 0 rgba(0,0,0,0.2)", letterSpacing: "0.5px"}}>GITHUB</a>
                      <button onClick={() => { setOpenResume(false); setOpenTipLine(true); }} style={{background: "#fff", color: "#111", padding: "3px 5px", textDecoration: "none", border: "1px solid #111", boxShadow: "1px 1px 0 rgba(0,0,0,0.2)", letterSpacing: "0.5px", fontFamily: "'Micro 5', monospace", fontSize: "16px", cursor: "pointer"}}>REACH OUT</button>
                    </div>
                  </div>
                  <button onClick={() => setOpenResume(false)} style={{ fontFamily: "'Micro 5', monospace", fontSize: 10, background: "#111", color: "#fff", border: "none", padding: "6px 8px", cursor: "pointer", flexShrink: 0, boxShadow: "2px 2px 0 rgba(0,0,0,0.3)" }}>CLOSE</button>
                </div>

                {/* Summary */}
                <div style={{ fontSize: "24px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "4px" }}>Professional Summary</div>
                <div style={{ marginBottom: "12px", textAlign: "left" }}>
                  Cloud and Automation Engineer with experience in Azure integrations, workflow orchestration, and applied AI solutions. Proficient in Azure Functions, Logic Apps, Service Bus, Power Automate, and Dynamics 365 F&O. Delivered enterprise pipelines combining AI-driven validation, anomaly detection, and Teams-based approvals. Full-stack background in Kotlin, Spring Boot, and React.js. Published patent holder and award recipient for Best Project of Social Relevance in DSCE.
                </div>

                {/* Experience */}
                <div style={{ fontSize: "24px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px", borderTop: "1px solid #ddd", paddingTop: "8px", marginBottom: "6px" }}>Experience</div>
                
                <div style={{ marginBottom: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
                    <strong style={{ fontSize: "32px" }}>Cloud &amp; Applied AI Engineering</strong>
                    <span style={{ color: "#555" }}>Bengaluru, India</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "2px" }}>
                    <span style={{ color: "#333", fontStyle: "italic" }}>Azure AI Intern</span>
                    <span style={{ color: "#555" }}>Apr 2025 – Oct 2025</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                    <span style={{ color: "#333", fontStyle: "italic" }}>Software Engineer Trainee – Azure & Applied AI</span>
                    <span style={{ color: "#555" }}>Nov 2025 – May 2026</span>
                  </div>

                  <div style={{ fontWeight: "bold", marginBottom: "2px" }}>D365 F&O Integration with Construction Suite</div>
                  <ul style={{ margin: "0 0 8px 14px", padding: 0 }}>
                    <li style={{ paddingBottom: "3px" }}>Built production bi-directional integration between a construction platform and Dynamics 365 Finance & Operations using <strong>Azure Logic Apps and D365</strong>, handling synchronization of vendor master data, procurement workflows, purchase orders, and project cost structures.</li>
                    <li style={{ paddingBottom: "3px" }}>Implemented schema validation, error handling, and retry logic via <strong>Azure Logic Apps</strong> to ensure data consistency and fault tolerance across both systems.</li>
                  </ul>

                  <div style={{ fontWeight: "bold", marginBottom: "2px" }}>Automated Order Orchestration & Risk Management</div>
                  <ul style={{ margin: "0 0 8px 14px", padding: 0 }}>
                    <li style={{ paddingBottom: "3px" }}>Architected enterprise pipeline for multi-channel order intake (Blob, Outlook, Teams), PDF extraction via <strong>Form Recognizer</strong>, <strong>Azure OpenAI GPT</strong> risk scoring, SLA timers in Azure Tables, and automated <strong>Power Automate</strong> escalation.</li>
                  </ul>

                  <div style={{ fontWeight: "bold", marginBottom: "2px" }}>Marketing Content Automation Pipeline</div>
                  <ul style={{ margin: "0 0 4px 14px", padding: 0 }}>
                    <li style={{ paddingBottom: "3px" }}>Web scraping to SharePoint publishing pipeline using <strong>Azure Functions, Power Automate, and Blob Storage</strong> with AI content/image generation, approval workflows, retry logic, and state tracking.</li>
                  </ul>
                </div>

                {/* Projects */}
                <div style={{ fontSize: "24px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px", borderTop: "1px solid #ddd", paddingTop: "8px", marginBottom: "6px" }}>Projects</div>
                <div style={{ marginBottom: "12px" }}>
                  <div style={{ fontWeight: "bold", marginBottom: "2px" }}>Gray Matter - Knowledge Organization App</div>
                  <ul style={{ margin: "0 0 4px 14px", padding: 0 }}>
                    <li style={{ paddingBottom: "3px" }}>Note-taking and PDF reading, annotation and research Android application using <strong>Kotlin, Jetpack Compose, SQLDelight</strong>, custom PDF rendering, and 3D knowledge graph visualization.</li>
                  </ul>
                </div>

                {/* Skills */}
                <div style={{ fontSize: "24px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px", borderTop: "1px solid #ddd", paddingTop: "8px", marginBottom: "6px" }}>Skills</div>
                <div style={{ marginBottom: "12px", display: "grid", gap: "4px" }}>
                  <div><strong style={{ minWidth: "90px", display: "inline-block" }}>Cloud & Automation:</strong> Azure Functions, Logic Apps, Service Bus, Blob Storage, Azure OpenAI, Form Recognizer, Power Automate, SharePoint, Dynamics 365 F&O, Microsoft Copilot Studio</div>
                  <div><strong style={{ minWidth: "90px", display: "inline-block" }}>Languages:</strong> Python, C#, Java, JavaScript, SQL, Kotlin, C++, HTML/CSS</div>
                </div>

                {/* Education */}
                <div style={{ fontSize: "24px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px", borderTop: "1px solid #ddd", paddingTop: "8px", marginBottom: "6px" }}>Education</div>
                <div style={{ marginBottom: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1px" }}>
                    <strong>Dayananda Sagar College of Engineering</strong>
                    <span style={{ color: "#555" }}>Bengaluru</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#333", fontStyle: "italic" }}>B.E. Computer Science and Design</span>
                    <span style={{ color: "#555" }}>2021 – 2025 | CGPA: 8.43/10</span>
                  </div>
                </div>

                <div style={{ marginBottom: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1px" }}>
                    <strong>Christ Junior College</strong>
                    <span style={{ color: "#555" }}>Bengaluru</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#333", fontStyle: "italic" }}>Pre-University (Science)</span>
                    <span style={{ color: "#555" }}>2019 – 2021 | 84.5%</span>
                  </div>
                </div>

                <div style={{ marginBottom: "12px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1px" }}>
                    <strong>St. Mary's Public School</strong>
                    <span style={{ color: "#555" }}>Bengaluru</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#333", fontStyle: "italic" }}>ICSE</span>
                    <span style={{ color: "#555" }}>2019 | 88.5%</span>
                  </div>
                </div>

                {/* Awards & Patent */}
                <div style={{ fontSize: "24px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px", borderTop: "1px solid #ddd", paddingTop: "8px", marginBottom: "6px" }}>Awards & Patent</div>
                <ul style={{ margin: "0 0 12px 14px", padding: 0 }}>
                  <li style={{ paddingBottom: "3px" }}><strong>Patent:</strong> Sustainable Energy Monitoring System (SEMS), App. No. 202241069889 (Dec 2022) – IoT-based real-time energy monitoring via Raspberry Pi.</li>
                  <li style={{ paddingBottom: "3px" }}><strong>Best Project of Social Relevance</strong>, DSCE 2024 – ML-based mental health diagnostics using Random Forest and cosine similarity.</li>
                </ul>

                {/* Certifications */}
                <div style={{ fontSize: "24px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.5px", borderTop: "1px solid #ddd", paddingTop: "8px", marginBottom: "6px" }}>Certifications</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "8px" }}>
                  <div>
                    <strong style={{ display: "block", marginBottom: "1px" }}>Power Platform & Data</strong>
                    <span style={{ color: "#333" }}>Power Automate Workshop (<em>Pragmatic Works</em>)</span>
                  </div>
                  <div>
                    <strong style={{ display: "block", marginBottom: "1px" }}>Analytics</strong>
                    <span style={{ color: "#333" }}>Big Data Analytics Workshop (<em>DSCE</em>)</span>
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <strong style={{ display: "block", marginBottom: "1px" }}>Software Engineering</strong>
                    <span style={{ color: "#333" }}>Object-Oriented Analysis, Design, and Programming with UML | Java Essentials (<em>Infosys Springboard</em>)</span>
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <strong style={{ display: "block", marginBottom: "1px" }}>Professional Skills</strong>
                    <span style={{ color: "#333" }}>Communication Skills | Dynamic Skills Program | Leadership EQ (<em>CIL-DSCE</em>)</span>
                  </div>
                </div>
              </div>
              <style>{`.resume-scroll::-webkit-scrollbar { width:8px; background: transparent; } .resume-scroll::-webkit-scrollbar-thumb { background: #ccc; border-radius: 4px; }`}</style>
            </div>
          )}

          {openTipLine && (
            <div
              onClick={() => setOpenTipLine(false)}
              style={{
                position: "absolute", inset: 0,
                background: "rgba(0,0,0,0.8)",
                display: "flex", alignItems: "center", justifyContent: "center", zIndex: 600,
              }}
            >
              <div
                onClick={e => e.stopPropagation()}
                style={{
                  position: "absolute", top: 16, bottom: 16, left: 16, right: 16,
                  background: "#f4e8d0", border: "2px solid #111", borderTopWidth: "8px",
                  overflowY: "auto",
                  boxShadow: "4px 4px 0 rgba(0,0,0,0.5)",
                  display: "flex", flexDirection: "column", padding: "16px",
                  textAlign: "center"
                }}
              >
                {/* Spiral notebook rings */}
                <div style={{ position: "absolute", top: -12, left: 16, width: 6, height: 12, background: "silver", borderRadius: 3, border: "1px solid #111" }} />
                <div style={{ position: "absolute", top: -12, left: 36, width: 6, height: 12, background: "silver", borderRadius: 3, border: "1px solid #111" }} />
                <div style={{ position: "absolute", top: -12, left: 56, width: 6, height: 12, background: "silver", borderRadius: 3, border: "1px solid #111" }} />
                
                <button onClick={() => setOpenTipLine(false)} style={{
                  position: "absolute", top: 4, right: 4,
                  fontFamily: "'Micro 5', monospace", fontSize: 20,
                  background: "transparent", color: "#111", border: "none",
                  padding: "4px", cursor: "pointer", zIndex: 10
                }}>✕</button>

                <h2 style={{ fontFamily: "'Micro 5', monospace", fontSize: 16, color: "#111", marginBottom: 8, marginTop: 12, letterSpacing: "-0.5px", borderBottom: "2px solid #000", paddingBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>LEAVE A MESSAGE</span>
                  <button onClick={() => window.open('/contact/', '_blank')} style={{ fontFamily: "'Micro 5', monospace", fontSize: 10, background: "#fff", color: "#111", border: "1px solid #111", padding: "2px 6px", cursor: "pointer", boxShadow: "1px 1px 0 rgba(0,0,0,0.2)", height: "fit-content" }}>OPEN IN BROWSER</button>
                </h2>
                <div style={{ fontSize: 12, color: "#333", marginBottom: 12, fontFamily: "'Micro 5', monospace" }}>I'll get back to you ASAP!</div>
                
                <TipLineForm onClose={() => setOpenTipLine(false)} />
              </div>
            </div>
          )}
        </div>
      </div>

      <ControlBar />
    </div>
  );
}
