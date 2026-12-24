"use client";
import React, { useState, useEffect, useRef, useCallback, memo } from "react";
import { useSmoothPixelGrid } from '../hooks/useSmoothPixelGrid.js';
import { useViewport } from '../hooks/useViewport.js';
import { getSharedAudioCtx } from '../engine/sfx.js';
import { Library, BookOpen, Clock, CheckCircle, XCircle } from "lucide-react";
import ControlBar from "../components/ui/ControlBar";
import PlayerSprite from "../components/sprites/PlayerSprite";
import SaadSprite from "../components/sprites/SaadSprite";
import ExitDoor from "../components/sprites/ExitDoor";
import PixelSprite from "../components/sprites/PixelSprite";
import InteriorTilemapCanvas, { paintZeldaWall } from "../components/ui/InteriorTilemapCanvas";
import DialogueBox, { rpgFrameStyle, SceneNavButtons } from "../components/ui/DialogueBox";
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
const SHELF_TOPPER_BY_TYPE = {
  grass: "libPlant",
  fire: "libCandle",
  psychic: "libCrystal",
  poison: "libPotion",
  normal: "libOpenBook",
};

const SHELF_SHORT_LABEL = {
  all: "ALL",
  "currently-reading": "READING",
  "want-to-read": "QUEUE",
  read: "READ",
  "did-not-finish": "DNF",
};

/** Handcrafted pixel-art oak bookcase with color-coded book spines, crown molding & grounded topper */
function PixelShelf({ shelf, isNear, onClick }) {
  const [hovered, setHovered] = useState(false);
  const active = isNear || hovered;
  const colors = TYPE_COLORS[shelf.type] || TYPE_COLORS.normal;
  const spines = BOOK_SPINE_PALETTES[shelf.type] || BOOK_SPINE_PALETTES.normal;
  const topperSprite = SHELF_TOPPER_BY_TYPE[shelf.type] || "libOpenBook";
  const topperScale = topperSprite === "libPlant" ? 0.95 : 1.05;
  const shortLabel = SHELF_SHORT_LABEL[shelf.id] || shelf.label.toUpperCase();

  // Three rows of packed varied-height pixel book spines (crisp 36x44 coordinate space)
  const rows = [
    { y: 12, books: [[5,4,9],[9,3,8],[12,4,9],[16,3,7],[19,4,9],[23,3,8],[26,5,9]] },
    { y: 24, books: [[5,5,9],[10,3,8],[13,4,9],[17,4,9],[21,3,7],[24,4,9],[28,3,8]] },
    { y: 36, books: [[5,4,8],[9,4,9],[13,3,7],[16,5,9],[21,4,8],[25,3,9],[28,3,8]] },
  ];

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "absolute",
        left: shelf.col * TILE - 2,
        top: shelf.row * TILE - 22,
        width: 36,
        height: 54,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
        cursor: "pointer",
        filter: active
          ? `brightness(1.12) drop-shadow(0 0 6px ${colors.primary})`
          : "drop-shadow(0 3px 0 rgba(0,0,0,0.45))",
        transition: "filter 0.14s ease",
        zIndex: shelf.row * 10 + 1,
      }}
    >
      {/* Floating compact wooden nameplate when standing near or hovering */}
      {active && (
        <div
          style={{
            position: "absolute",
            top: -15,
            left: "50%",
            transform: "translateX(-50%)",
            background: "#26180f",
            border: `1px solid ${colors.primary}`,
            boxShadow: "0 2px 0 #120b07",
            padding: "0px 4px",
            fontSize: 9,
            lineHeight: 1.15,
            letterSpacing: "0.4px",
            color: colors.light || "#f6e7c4",
            whiteSpace: "nowrap",
            pointerEvents: "none",
            zIndex: 6,
          }}
        >
          {shortLabel}
        </div>
      )}

      <div style={{ position: "relative", width: 36, height: 48 }}>
        {/* Grounded shelf topper prop resting cleanly on top crown molding */}
        <PixelSprite
          name={topperSprite}
          scale={topperScale}
          style={{
            position: "absolute",
            top: topperSprite === "libPlant" ? -14 : -8,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 4,
            pointerEvents: "none",
          }}
        />

        {/* Grounded oak bookcase pixel SVG */}
        <svg
          width="36"
          height="48"
          viewBox="0 0 36 48"
          shapeRendering="crispEdges"
          style={{ display: "block", imageRendering: "pixelated" }}
          aria-hidden="true"
        >
          {/* Outer ink silhouette */}
          <rect x="0" y="3" width="36" height="4" fill="#180e08" />
          <rect x="2" y="7" width="32" height="40" fill="#180e08" />

          {/* Sunlit carved crown molding */}
          <rect x="1" y="4" width="34" height="2" fill="#8b5a34" />
          <rect x="1" y="4" width="34" height="1" fill="#b37a4c" />
          <rect x="2" y="6" width="32" height="1" fill="#4f301a" />

          {/* Side vertical timber stiles */}
          <rect x="3" y="7" width="2" height="38" fill="#704526" />
          <rect x="3" y="7" width="1" height="38" fill="#9a653c" />
          <rect x="31" y="7" width="2" height="38" fill="#59351c" />
          <rect x="32" y="7" width="1" height="38" fill="#432714" />

          {/* Recessed dark wood back panel */}
          <rect x="5" y="7" width="26" height="37" fill="#23140c" />

          {/* Shelf category accent brass bar inset in top apron */}
          <rect x="13" y="4" width="10" height="2" fill={colors.primary} />
          <rect x="13" y="4" width="10" height="1" fill={colors.light || colors.primary} />

          {/* Three packed book rows with subtle horizontal grain + highlights */}
          {rows.map((row, ri) => (
            <g key={ri}>
              {row.books.map(([bx, bw, bh], bi) => {
                const fill = spines[(ri * 3 + bi) % spines.length];
                const by = row.y - bh + 5;
                return (
                  <g key={bi}>
                    <rect x={bx} y={by} width={bw} height={bh} fill={fill} />
                    {/* Left sunlit spine edge */}
                    <rect x={bx} y={by} width="1" height={bh} fill="rgba(255,248,224,0.28)" />
                    {/* Right shadow seam between books */}
                    <rect x={bx + bw - 1} y={by} width="1" height={bh} fill="rgba(16,8,4,0.45)" />
                    {/* Gold foil spine band */}
                    <rect x={bx + 1} y={by + 2} width={Math.max(1, bw - 2)} height="1" fill="rgba(246,220,148,0.65)" />
                  </g>
                );
              })}
              {/* Solid wooden shelf plank */}
              <rect x="4" y={row.y + 5} width="28" height="3" fill="#6b4123" />
              <rect x="4" y={row.y + 5} width="28" height="1" fill="#a67044" />
              <rect x="5" y={row.y + 8} width="26" height="1" fill="rgba(0,0,0,0.45)" />
            </g>
          ))}

          {/* Base plinth / stubby carved feet */}
          <rect x="2" y="44" width="32" height="3" fill="#4f301a" />
          <rect x="2" y="44" width="32" height="1" fill="#825330" />
          <rect x="3" y="46" width="4" height="2" fill="#180e08" />
          <rect x="29" y="46" width="4" height="2" fill="#180e08" />
        </svg>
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
//  Dynamic Cover Palette Extraction (cached across shelves)
// ============================================================
const BOOK_PALETTE_CACHE = new Map();

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${((1 << 24) + (clamp(r) << 16) + (clamp(g) << 8) + clamp(b)).toString(16).slice(1)}`;
}

function hexToRgb(hex) {
  const clean = (hex || "#6e4b3a").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [110, 75, 58];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shadeRgb([r, g, b], factor) {
  return [r * factor, g * factor, b * factor];
}

function tintRgb([r, g, b], amount) {
  return [r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount];
}

function luminance([r, g, b]) {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function rgbDist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function buildPaletteFromRgb(primaryRgb, accentRgb) {
  const lum = luminance(primaryRgb);
  const darkRgb = shadeRgb(primaryRgb, 0.62);
  const deepRgb = shadeRgb(primaryRgb, 0.42);
  const hiRgb = tintRgb(primaryRgb, 0.24);
  // Pick crisp readable spine ink against primary cloth color
  const textHex = lum > 0.58 ? "#24160e" : "#fbf3e0";
  const textShadow = lum > 0.58 ? "0 1px 0 rgba(255,250,235,0.45)" : "0 1px 0 rgba(12,6,3,0.68)";
  const accentHex = rgbToHex(accentRgb[0], accentRgb[1], accentRgb[2]);
  const accentLum = luminance(accentRgb);
  return {
    primary: rgbToHex(primaryRgb[0], primaryRgb[1], primaryRgb[2]),
    dark: rgbToHex(darkRgb[0], darkRgb[1], darkRgb[2]),
    deep: rgbToHex(deepRgb[0], deepRgb[1], deepRgb[2]),
    highlight: rgbToHex(hiRgb[0], hiRgb[1], hiRgb[2]),
    accent: accentHex,
    accentSoft: luminance(accentRgb) > 0.85 ? "#d9c28a" : accentHex,
    text: textHex,
    textShadow,
    bandBorder: accentLum > 0.5 ? "rgba(28,16,8,0.35)" : "rgba(255,244,214,0.28)",
    isLight: lum > 0.58,
  };
}

function makeFallbackPalette(spineHex, darkHex) {
  const p = hexToRgb(spineHex);
  const d = hexToRgb(darkHex || "#2e1a12");
  const accent = luminance(p) > 0.52 ? shadeRgb(p, 0.52) : tintRgb(d, 0.58);
  return buildPaletteFromRgb(p, accent);
}

/** Extract dominant cloth + distinct accent palette directly from a book's cover image */
function extractBookPalette(coverUrl, fallbackPalette) {
  if (!coverUrl) return Promise.resolve(fallbackPalette);
  if (BOOK_PALETTE_CACHE.has(coverUrl)) {
    return Promise.resolve(BOOK_PALETTE_CACHE.get(coverUrl));
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    let settled = false;
    const finish = (pal) => {
      if (settled) return;
      settled = true;
      BOOK_PALETTE_CACHE.set(coverUrl, pal);
      resolve(pal);
    };
    const timer = setTimeout(() => finish(fallbackPalette), 4500);
    img.onload = () => {
      clearTimeout(timer);
      try {
        const w = 32;
        const h = 48;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);

        // Quantized RGB histogram (16-step bins) with mild saturation weighting
        const bins = new Map();
        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Avoid pure scanner border pixels dominating the whole spine
          const px = (i / 4) % w;
          const py = Math.floor(i / 4 / w);
          const isEdge = px === 0 || px === w - 1 || py === 0 || py === h - 1;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

          const qR = Math.min(255, Math.round(r / 20) * 20);
          const qG = Math.min(255, Math.round(g / 20) * 20);
          const qB = Math.min(255, Math.round(b / 20) * 20);
          const key = `${qR},${qG},${qB}`;
          const prev = bins.get(key) || { score: 0, count: 0, rSum: 0, gSum: 0, bSum: 0 };

          // Prefer authentic cover hues over extreme near-white edges, while still allowing cream/white books to stay cream/white
          let wgt = 1 + sat * 1.15;
          if (isEdge && lum > 0.94) wgt *= 0.25;
          prev.score += wgt;
          prev.count += 1;
          prev.rSum += r;
          prev.gSum += g;
          prev.bSum += b;
          bins.set(key, prev);
        }

        const sorted = Array.from(bins.values())
          .filter((b) => b.count > 0)
          .map((b) => ({
            score: b.score,
            rgb: [b.rSum / b.count, b.gSum / b.count, b.bSum / b.count],
          }))
          .sort((a, b) => b.score - a.score);

        if (sorted.length === 0) {
          finish(fallbackPalette);
          return;
        }

        const primaryRgb = sorted[0].rgb;
        // Find a distinct secondary hue/tone for foil bands & spine accents
        let accentEntry = sorted.find((e) => rgbDist(e.rgb, primaryRgb) >= 58);
        if (!accentEntry) {
          accentEntry = {
            rgb: luminance(primaryRgb) > 0.5 ? shadeRgb(primaryRgb, 0.55) : tintRgb(primaryRgb, 0.55),
          };
        }
        finish(buildPaletteFromRgb(primaryRgb, accentEntry.rgb));
      } catch {
        finish(fallbackPalette);
      }
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(fallbackPalette);
    };
    img.src = coverUrl;
  });
}

function useBookPalette(coverUrl, fallbackHex, fallbackDark) {
  const fallback = React.useMemo(
    () => makeFallbackPalette(fallbackHex, fallbackDark),
    [fallbackHex, fallbackDark]
  );
  const [palette, setPalette] = useState(() =>
    coverUrl && BOOK_PALETTE_CACHE.has(coverUrl) ? BOOK_PALETTE_CACHE.get(coverUrl) : fallback
  );

  useEffect(() => {
    let active = true;
    if (!coverUrl) {
      setPalette(fallback);
      return undefined;
    }
    if (BOOK_PALETTE_CACHE.has(coverUrl)) {
      setPalette(BOOK_PALETTE_CACHE.get(coverUrl));
      return undefined;
    }
    setPalette(fallback);
    extractBookPalette(coverUrl, fallback).then((pal) => {
      if (active) setPalette(pal);
    });
    return () => {
      active = false;
    };
  }, [coverUrl, fallback]);

  return palette;
}

/** Tiny 2x chunky pixel potted sprout bookend matching overworld/room pixel density */
function ShelfSproutBookend() {
  return (
    <svg width="20" height="28" viewBox="0 0 10 14" shapeRendering="crispEdges" aria-hidden="true" style={{ flexShrink: 0, marginRight: 3, marginBottom: -1, filter: "drop-shadow(1px 1px 0 rgba(0,0,0,0.45))" }}>
      <rect x="4" y="5" width="2" height="3" fill="#20130c" />
      <rect x="1" y="2" width="4" height="3" fill="#20130c" />
      <rect x="5" y="1" width="4" height="3" fill="#20130c" />
      <rect x="2" y="3" width="2" height="1" fill="#7ad46b" />
      <rect x="2" y="4" width="2" height="1" fill="#469e4a" />
      <rect x="6" y="2" width="2" height="1" fill="#8ce87c" />
      <rect x="6" y="3" width="2" height="1" fill="#469e4a" />
      <rect x="4" y="5" width="1" height="3" fill="#63b859" />
      <rect x="5" y="5" width="1" height="3" fill="#3a803e" />
      {/* Terracotta mini pot */}
      <rect x="1" y="8" width="8" height="2" fill="#20130c" />
      <rect x="2" y="10" width="6" height="4" fill="#20130c" />
      <rect x="2" y="8" width="6" height="1" fill="#d97b52" />
      <rect x="3" y="9" width="4" height="1" fill="#b55939" />
      <rect x="3" y="10" width="4" height="3" fill="#c76844" />
      <rect x="3" y="10" width="1" height="3" fill="#e8946e" />
      <rect x="6" y="10" width="1" height="3" fill="#8f3f26" />
    </svg>
  );
}

/** Tiny 2x chunky pixel candle lantern bookend for warm cozy shelf vibe */
function ShelfCandleBookend() {
  return (
    <svg width="16" height="24" viewBox="0 0 8 12" shapeRendering="crispEdges" aria-hidden="true" style={{ flexShrink: 0, marginLeft: 3, marginBottom: -1, filter: "drop-shadow(0 0 6px rgba(255,204,106,0.55))" }}>
      <rect x="3" y="0" width="2" height="2" fill="#ffe89c" />
      <rect x="3" y="2" width="2" height="1" fill="#f7a440" />
      <rect x="2" y="3" width="4" height="6" fill="#20130c" />
      <rect x="3" y="4" width="2" height="4" fill="#f5e6c8" />
      <rect x="3" y="4" width="1" height="4" fill="#fffaf0" />
      <rect x="1" y="9" width="6" height="3" fill="#20130c" />
      <rect x="2" y="10" width="4" height="1" fill="#d4a04c" />
      <rect x="3" y="9" width="2" height="1" fill="#f0c975" />
    </svg>
  );
}

/** Crisp 2x pixel chevron arrow (replaces flaky Micro 5 triangle glyphs) */
function PixelChevron({ dir = "left" }) {
  return (
    <svg width="8" height="12" viewBox="0 0 4 6" shapeRendering="crispEdges" aria-hidden="true" style={{ transform: dir === "right" ? "scaleX(-1)" : "none" }}>
      <rect x="3" y="0" width="1" height="1" fill="currentColor" />
      <rect x="2" y="1" width="2" height="1" fill="currentColor" />
      <rect x="1" y="2" width="3" height="2" fill="currentColor" />
      <rect x="2" y="4" width="2" height="1" fill="currentColor" />
      <rect x="3" y="5" width="1" height="1" fill="currentColor" />
    </svg>
  );
}

// ============================================================
//  Spine-First Retro Bookshelf Modal (hover never scrolls!)
// ============================================================
function PhysicalBookItem({ book, typeColors, spineColor, idx, isSelected, isHovered, onHover, onSelect, itemRef }) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = useBookPalette(book.coverUrl, spineColor, typeColors.dark);
  const showCover = Boolean(book.coverUrl) && !imgFailed;

  // Cute organic shelf skyline: varied heights & spine widths by book title length/index
  const titleLen = (book.title || "").length;
  const spineWidth = 18 + ((titleLen + idx * 3) % 5);
  const baseHeight = 76 + ((idx * 11 + titleLen) % 13);
  const openWidth = 64;
  const openHeight = 92;

  const shortTitle = (book.title || "").split(":")[0].trim();
  const displaySpineTitle = shortTitle.length > 19 ? `${shortTitle.slice(0, 18).trim()}…` : shortTitle;
  const authorSurname = (book.author || "").trim().split(/\s+/).slice(-1)[0] || "";
  const spineStyleVariant = idx % 3;

  const handleClick = (e) => {
    e.stopPropagation();
    if (isSelected) {
      if (book.link) {
        window.open(book.link, "_blank", "noopener,noreferrer");
      }
    } else {
      onSelect(idx);
    }
  };

  return (
    <button
      ref={itemRef}
      type="button"
      onClick={handleClick}
      onMouseEnter={() => onHover(idx)}
      onMouseLeave={() => onHover(null)}
      aria-label={isSelected ? `Open ${book.title} on Goodreads` : `Show cover for ${book.title} by ${book.author}`}
      aria-pressed={isSelected}
      title={`${book.title} — ${book.author}`}
      style={{
        position: "relative",
        width: isSelected ? openWidth : spineWidth,
        height: isSelected ? openHeight : baseHeight,
        flexShrink: 0,
        padding: 0,
        cursor: "pointer",
        outline: "none",
        borderRadius: "2px 2px 1px 1px",
        background: `linear-gradient(90deg, ${palette.highlight} 0%, ${palette.primary} 22%, ${palette.primary} 76%, ${palette.dark} 100%)`,
        border: `2px solid ${isSelected ? "#f6e0a2" : isHovered ? palette.accentSoft : "#150c07"}`,
        boxShadow: isSelected
          ? `0 -4px 14px rgba(255, 224, 146, 0.42), 0 4px 10px rgba(0,0,0,0.75)`
          : isHovered
            ? `0 -3px 8px rgba(255, 232, 178, 0.25), 2px 2px 0 rgba(0,0,0,0.55)`
            : `inset 1px 0 0 rgba(255,250,232,0.22), inset -1px 0 0 rgba(0,0,0,0.34), 2px 2px 0 rgba(0,0,0,0.52)`,
        transform: isSelected
          ? "translateY(-8px)"
          : isHovered
            ? "translateY(-4px)"
            : "translateY(0)",
        transformOrigin: "bottom center",
        transition:
          "width 0.24s cubic-bezier(0.22, 1, 0.36, 1), height 0.24s cubic-bezier(0.22, 1, 0.36, 1), transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.14s ease, box-shadow 0.18s ease",
        zIndex: isSelected ? 10 : isHovered ? 5 : 2,
        overflow: "hidden",
      }}
    >
      {/* Top tiny cream page edge peeking out */}
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 1,
          right: 1,
          top: 0,
          height: 2,
          background: "rgba(250, 240, 214, 0.48)",
          zIndex: 4,
          pointerEvents: "none",
        }}
      />

      {/* ── SPINE VIEW (default, smoothly fades out when cover is revealed) ── */}
      <div
        aria-hidden={isSelected}
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "5px 1px 4px",
          opacity: isSelected ? 0 : 1,
          transition: "opacity 0.16s ease",
          pointerEvents: "none",
          background:
            "repeating-linear-gradient(180deg, transparent 0px, transparent 2px, rgba(0,0,0,0.06) 2px, rgba(0,0,0,0.06) 3px)",
        }}
      >
        {/* Top decorative foil band pulled directly from cover accent color */}
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1.5,
            flexShrink: 0,
          }}
        >
          <span
            style={{
              width: "100%",
              height: spineStyleVariant === 0 ? 3 : 2,
              background: palette.accentSoft,
              borderTop: `1px solid ${palette.bandBorder}`,
              borderBottom: `1px solid ${palette.bandBorder}`,
            }}
          />
          {spineStyleVariant !== 2 && (
            <span
              style={{
                width: 4,
                height: 2,
                background: palette.accentSoft,
                opacity: 0.85,
              }}
            />
          )}
        </div>

        {/* Vertical book spine lettering */}
        <div
          style={{
            writingMode: "vertical-rl",
            transform: "rotate(180deg)",
            fontFamily: "'Micro 5', monospace",
            fontSize: 9.5,
            lineHeight: 0.9,
            letterSpacing: "0.2px",
            color: palette.text,
            textShadow: palette.textShadow,
            maxHeight: baseHeight - 26,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            padding: "1px 0",
          }}
        >
          {displaySpineTitle}
        </div>

        {/* Bottom spine motif + author initial badge */}
        <div
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1.5,
            flexShrink: 0,
          }}
        >
          {authorSurname && (
            <span
              style={{
                fontFamily: "'Micro 5', monospace",
                fontSize: 7,
                lineHeight: 1,
                color: palette.text,
                opacity: 0.82,
                textShadow: palette.textShadow,
              }}
            >
              {authorSurname.slice(0, 2).toUpperCase()}
            </span>
          )}
          <span
            style={{
              width: "100%",
              height: 2,
              background: palette.accentSoft,
              opacity: 0.9,
            }}
          />
          <span
            style={{
              width: "100%",
              height: 1,
              background: palette.deep,
              opacity: 0.55,
            }}
          />
        </div>
      </div>

      {/* ── FULL COVER VIEW (smoothly revealed only when selected) ── */}
      <div
        aria-hidden={!isSelected}
        style={{
          position: "absolute",
          inset: 0,
          opacity: isSelected ? 1 : 0,
          transform: isSelected ? "scale(1)" : "scale(0.92)",
          transition: "opacity 0.2s ease 0.06s, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)",
          pointerEvents: "none",
          background: palette.dark,
        }}
      >
        {showCover ? (
          <img
            src={book.coverUrl}
            alt={`${book.title} by ${book.author}`}
            onError={() => setImgFailed(true)}
            draggable={false}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
              imageRendering: "auto",
            }}
          />
        ) : (
          <div
            style={{
              position: "absolute",
              inset: "6px 5px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              alignItems: "center",
              textAlign: "center",
              color: palette.text,
              textShadow: palette.textShadow,
              fontFamily: "'Micro 5', monospace",
              fontSize: 9,
              lineHeight: 1.05,
              border: `1px solid ${palette.accentSoft}`,
              padding: "4px 2px",
            }}
          >
            <span>{book.title.slice(0, 26)}</span>
            <span style={{ fontSize: 7.5, opacity: 0.85 }}>{authorSurname}</span>
          </div>
        )}
        {/* Realistic cloth hinge crease on revealed cover */}
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            left: 3,
            top: 0,
            bottom: 0,
            width: 1,
            background: "rgba(0,0,0,0.45)",
            boxShadow: "1px 0 0 rgba(255,255,255,0.25)",
          }}
        />
      </div>
    </button>
  );
}

function PhysicalBookshelfModal({ shelf, onClose }) {
  const scrollRef = useRef(null);
  const itemRefs = useRef([]);
  const books = shelf.books || [];
  const colors = TYPE_COLORS[shelf.type] || TYPE_COLORS.normal;
  const spines = BOOK_SPINE_PALETTES[shelf.type] || BOOK_SPINE_PALETTES.normal;

  // Spine-first default: start with NO book pulled out so only spines show initially!
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const selectedBook = selectedIdx !== null ? books[selectedIdx] || null : null;
  const previewBook = selectedBook || (hoveredIdx !== null ? books[hoveredIdx] || null : null);
  const previewIdx = selectedIdx !== null ? selectedIdx : hoveredIdx;
  const previewFallback = makeFallbackPalette(
    spines[(previewIdx ?? 0) % spines.length],
    colors.dark
  );
  const previewPalette = useBookPalette(previewBook?.coverUrl, previewFallback.primary, colors.dark);

      // Reset selection only when switching to a different shelf ID (not on parent re-renders)
  useEffect(() => {
    setSelectedIdx(null);
    setHoveredIdx(null);
  }, [shelf?.id]);

  // Helper to scroll ONLY on explicit keyboard/paddle navigation (never on hover!)
  const revealInViewport = useCallback((idx) => {
    requestAnimationFrame(() => {
      const el = itemRefs.current[idx];
      const scroller = scrollRef.current;
      if (!el || !scroller) return;
      const targetLeft = el.offsetLeft - scroller.clientWidth / 2 + el.offsetWidth / 2;
      scroller.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    });
  }, []);

  const stepBook = useCallback((delta) => {
    if (books.length === 0) return;
    setSelectedIdx((prev) => {
      const next = prev === null
        ? (delta > 0 ? 0 : books.length - 1)
        : (prev + delta + books.length) % books.length;
      revealInViewport(next);
      return next;
    });
  }, [books.length, revealInViewport]);

  // Clicking a spine toggles its cover open WITHOUT yanking the shelf scroll
  const handleSelectBook = useCallback((idx) => {
    setSelectedIdx(idx);
    // Only gently nudge scroll if the expanded book would clip past container edge
    requestAnimationFrame(() => {
      const el = itemRefs.current[idx];
      const scroller = scrollRef.current;
      if (!el || !scroller) return;
      const leftPad = 14;
      const rightPad = 24;
      const elLeft = el.offsetLeft;
      const elRight = elLeft + 68;
      if (elLeft < scroller.scrollLeft + leftPad) {
        scroller.scrollTo({ left: Math.max(0, elLeft - leftPad), behavior: "smooth" });
      } else if (elRight > scroller.scrollLeft + scroller.clientWidth - rightPad) {
        scroller.scrollTo({ left: elRight - scroller.clientWidth + rightPad, behavior: "smooth" });
      }
    });
  }, []);

  // Full D-pad / Keyboard navigation (capture: true works with on-screen ControlBar too)
  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      if (k === "arrowleft" || k === "a") {
        e.preventDefault();
        e.stopPropagation();
        stepBook(-1);
      } else if (k === "arrowright" || k === "d") {
        e.preventDefault();
        e.stopPropagation();
        stepBook(1);
      } else if (k === "arrowdown" || k === "s") {
        e.preventDefault();
        e.stopPropagation();
        setSelectedIdx(null);
      } else if (k === " " || k === "enter") {
        e.preventDefault();
        e.stopPropagation();
        if (selectedBook?.link) {
          window.open(selectedBook.link, "_blank", "noopener,noreferrer");
        } else if (books.length > 0) {
          setSelectedIdx(0);
          revealInViewport(0);
        }
      } else if (k === "escape" || k === "b") {
        e.preventDefault();
        e.stopPropagation();
        if (selectedIdx !== null) {
          setSelectedIdx(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [stepBook, selectedBook, selectedIdx, books.length, revealInViewport, onClose]);

  const navBtnStyle = {
    fontFamily: "'Micro 5', monospace",
    width: 19,
    alignSelf: "stretch",
    background: "linear-gradient(180deg, #5f3a20 0%, #3c2211 100%)",
    color: "#f7dfb0",
    border: "none",
    borderLeft: "1px solid #160c07",
    borderRight: "1px solid #160c07",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 0,
    flexShrink: 0,
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "absolute",
        inset: 0,
        background: "rgba(8, 6, 4, 0.84)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 6,
        zIndex: 700,
        imageRendering: "pixelated",
      }}
    >
      <style>{`.lib-shelf-scroll { scrollbar-width: none; -ms-overflow-style: none; } .lib-shelf-scroll::-webkit-scrollbar { display: none; }`}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 344,
          maxWidth: "calc(100% - 12px)",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          background: "#3b2314",
          border: "3px solid #160c07",
          boxShadow: "inset 0 2px 0 #94613b, inset 0 -2px 0 #241309, 0 0 0 2px #5d381e, 0 12px 30px rgba(0,0,0,0.9)",
          overflow: "hidden",
        }}
      >
        {/* Carved timber crown header */}
        <div
          style={{
            padding: "5px 9px",
            background: "linear-gradient(180deg, #734727 0%, #4e2e18 100%)",
            borderBottom: "3px solid #160c07",
            boxShadow: "inset 0 1px 0 #b0794d",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
            <span
              style={{
                width: 8,
                height: 8,
                background: colors.primary,
                border: "1px solid #160c07",
                boxShadow: `inset 1px 1px 0 ${colors.light || colors.primary}`,
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: 14, color: "#f9ecd0", textShadow: "1px 1px 0 #160c07", letterSpacing: "0.5px", whiteSpace: "nowrap" }}>
              {shelf.label.toUpperCase()}
            </span>
            <span style={{ fontSize: 9.5, color: "#f0d486", background: "rgba(18,10,5,0.58)", border: "1px solid #2b180c", padding: "0px 4px", whiteSpace: "nowrap" }}>
              {books.length > 0
                ? selectedIdx !== null
                  ? `${selectedIdx + 1}/${books.length}`
                  : `${books.length} BOOKS`
                : "0"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bookshelf"
            style={{
              fontFamily: "'Micro 5', monospace",
              fontSize: 11,
              lineHeight: 1,
              background: "#9e2d2d",
              color: "#fff4e2",
              border: "2px solid #160c07",
              boxShadow: "inset 1px 1px 0 #e06a6a, 0 2px 0 #260a0a",
              padding: "2px 5px",
              cursor: "pointer",
            }}
          >
            X
          </button>
        </div>

        {/* Single continuous horizontal oak bookshelf with cozy lamp lighting */}
        <div
          style={{
            display: "flex",
            alignItems: "stretch",
            position: "relative",
            background: "radial-gradient(ellipse 80% 75% at 50% 10%, rgba(255, 214, 146, 0.14) 0%, transparent 72%), repeating-linear-gradient(180deg, #1a1009 0px, #1a1009 5px, #23150c 5px, #23150c 10px)",
            overflow: "hidden",
          }}
        >
          {books.length > 1 && (
            <button
              type="button"
              onClick={() => stepBook(-1)}
              aria-label="Previous book"
              style={navBtnStyle}
            >
              <PixelChevron dir="left" />
            </button>
          )}

          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
            <div
              ref={scrollRef}
              onClick={() => setSelectedIdx(null)}
              className="lib-shelf-scroll"
              style={{
                position: "relative",
                display: "flex",
                flexDirection: "row",
                alignItems: "flex-end",
                justifyContent: books.length === 0 ? "center" : "flex-start",
                gap: 3,
                padding: "18px 10px 0",
                minHeight: 114,
                overflowX: "auto",
                overflowY: "hidden",
              }}
            >
              {books.length === 0 ? (
                <div style={{ fontSize: 12, color: "#9c8568", paddingBottom: 28, textShadow: "1px 1px 0 #0e0804" }}>
                  No books on this shelf yet.
                </div>
              ) : (
                <>
                  <ShelfSproutBookend />
                  {books.map((book, bi) => (
                    <PhysicalBookItem
                      key={`${book.title}-${bi}`}
                      itemRef={(el) => { itemRefs.current[bi] = el; }}
                      book={book}
                      typeColors={colors}
                      spineColor={spines[bi % spines.length]}
                      idx={bi}
                      isSelected={selectedIdx === bi}
                      isHovered={hoveredIdx === bi}
                      onHover={setHoveredIdx}
                      onSelect={handleSelectBook}
                    />
                  ))}
                  <ShelfCandleBookend />
                </>
              )}
            </div>

            {/* Thick beveled oak shelf plank */}
            <div
              aria-hidden="true"
              style={{
                height: 11,
                background: "linear-gradient(180deg, #ab7345 0%, #704424 38%, #472914 100%)",
                borderTop: "1px solid #d6a06e",
                borderBottom: "2px solid #140b06",
                boxShadow: "0 4px 6px rgba(0,0,0,0.55)",
              }}
            />
          </div>

          {books.length > 1 && (
            <button
              type="button"
              onClick={() => stepBook(1)}
              aria-label="Next book"
              style={navBtnStyle}
            >
              <PixelChevron dir="right" />
            </button>
          )}
        </div>

        {/* Bottom brass/parchment inspection plaque */}
        <div
          style={{
            padding: "6px 9px",
            background: "#26160d",
            borderTop: "3px solid #160c07",
            boxShadow: "inset 0 1px 0 #6b4326",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            flexShrink: 0,
            minHeight: 40,
          }}
        >
          {previewBook ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0, flex: 1 }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: 6,
                    height: 22,
                    background: `linear-gradient(180deg, ${previewPalette.accentSoft} 0%, ${previewPalette.accentSoft} 18%, ${previewPalette.primary} 18%, ${previewPalette.primary} 82%, ${previewPalette.dark} 82%)`,
                    border: "1px solid #120904",
                    flexShrink: 0,
                  }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 12.5, lineHeight: 1.1, color: "#fbf0d6", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {previewBook.title}
                  </div>
                  <div style={{ fontSize: 9.5, lineHeight: 1.15, color: "#c9b18e", marginTop: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {previewBook.author}{!selectedBook ? " · CLICK TO PULL" : ""}
                  </div>
                </div>
              </div>
              {selectedBook ? (
                <a
                  href={selectedBook.link || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontFamily: "'Micro 5', monospace",
                    fontSize: 10,
                    lineHeight: 1,
                    color: "#fff3cc",
                    background: "#4a321a",
                    border: "1px solid #d1a34b",
                    boxShadow: "0 2px 0 #120b06",
                    padding: "3px 6px",
                    textDecoration: "none",
                    whiteSpace: "nowrap",
                    flexShrink: 0,
                  }}
                >
                  READ ↗
                </a>
              ) : (
                <span style={{ fontSize: 8.5, color: "#a89275", whiteSpace: "nowrap", flexShrink: 0 }}>
                  L/R BROWSE
                </span>
              )}
            </>
          ) : (
            <>
              <div style={{ fontSize: 10.5, color: "#c9b18e" }}>
                Click or press L/R to pull a book off the shelf.
              </div>
              <span style={{ fontSize: 8.5, color: "#9c8568", whiteSpace: "nowrap" }}>
                ESC/B CLOSE
              </span>
            </>
          )}
        </div>
      </div>
    </div>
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

    {/* Grand Triple-Bay Illuminated Library Window fitted strictly to the 32px wall height (cols 5.5..8.5, x=176..272) */}
    <div style={{
      position: "absolute",
      left: 5.5 * TILE,
      top: TILE,
      width: 3 * TILE,
      height: TILE,
      display: "flex",
      zIndex: 15,
      pointerEvents: "none",
      filter: "drop-shadow(0 1px 0 rgba(0,0,0,0.4))",
    }}>
      <PixelSprite sheet="interior16" sx={136} sy={2} sw={32} sh={39} width={32} height={32} />
      <PixelSprite sheet="interior16" sx={136} sy={2} sw={32} sh={39} width={32} height={32} />
      <PixelSprite sheet="interior16" sx={136} sy={2} sw={32} sh={39} width={32} height={32} />
      {/* Plush red velvet side drapes fitted to the 32px wall height */}
      <PixelSprite sheet="interior16" sx={126} sy={78} sw={11} sh={44} width={11} height={32} style={{ position: "absolute", left: -4, top: 0, zIndex: 2 }} />
      <PixelSprite sheet="interior16" sx={165} sy={78} sw={11} sh={44} width={11} height={32} style={{ position: "absolute", right: -4, top: 0, zIndex: 2 }} />
    </div>

    {/* Three crisp sunlit window-pane beams pouring straight down from the window sill (x=176..272, y=62) */}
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
                onClick={() => { if (phase === "free") setOpenShelf(s.id); }}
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

          <SceneNavButtons onBackToVillage={() => changeScene('village')} />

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
            <DialogueBox
              lines={[currentLine]}
              lineIndex={0}
              instant={phase === "touring"}
              onDismiss={phase === "touring" ? endTour : skipIntro}
              speaker="SAAD IBRA"
              theme="library"
              lastButtonLabel="GOT IT"
              extraAction={phase === "touring" ? (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); endTour(); }}
                  style={{
                    fontFamily: "'Micro 5', monospace",
                    fontSize: 12,
                    background: "transparent",
                    color: "#f6cf82",
                    border: "none",
                    padding: "2px 0",
                    cursor: "pointer",
                    textDecoration: "underline",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <span style={{ fontSize: 9, color: "#ffe38f", background: "#1f232a", border: "1px solid #0d0f14", padding: "1px 3px" }}>ESC</span>
                  skip tour &gt;
                </button>
              ) : null}
            />
          )}

          {/* Physical Retro Bookshelf Modal */}
          {modalShelf && (
            <PhysicalBookshelfModal shelf={modalShelf} onClose={() => setOpenShelf(null)} />
          )}
        </div>
      </div>

      </div>
      {/* ── CONTROL BAR ── */}
      <ControlBar />
    </div>
  );
}
