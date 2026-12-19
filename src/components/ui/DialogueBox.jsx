import React, { useState, useEffect, useCallback } from "react";
import { renderControlText } from "../../utils/renderControls";
import PixelSprite from "../sprites/PixelSprite";

/**
 * Build a crisp 9-slice SVG data URI for a stepped, jagged pixel-art rounded stone frame.
 * Every pixel coordinate is deterministic so corners look authentically pixelated and rounded
 * without smooth CSS curves or sharp 90-degree corners clipping borders.
 */
function buildPixelStoneFrameUri({ size, cutSteps }) {
  const c0 = "#14161b"; // outer ink outline
  const hi = "#a3acb9"; // top-left chisel light bevel
  const midHi = "#666e7b"; // subtle inner bevel
  const lo = "#242830"; // bottom-right chisel dark bevel
  const f1 = "#4b515c"; // checkerboard stone light
  const f2 = "#414750"; // checkerboard stone dark

  const cutAt = (d) => cutSteps[d] || 0;
  const isInside = (x, y) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return false;
    const dx = Math.min(x, size - 1 - x);
    const dy = Math.min(y, size - 1 - y);
    return dx >= cutAt(dy) && dy >= cutAt(dx);
  };

  const rects = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!isInside(x, y)) continue;
      // 4-connected outline check (and outer bounds) gives continuous pixel staircase
      const onEdge =
        !isInside(x - 1, y) ||
        !isInside(x + 1, y) ||
        !isInside(x, y - 1) ||
        !isInside(x, y + 1);

      let color;
      if (onEdge) {
        color = c0;
      } else {
        const nearTop = !isInside(x, y - 2) || !isInside(x, y - 1);
        const nearLeft = !isInside(x - 2, y) || !isInside(x - 1, y);
        const nearBottom = !isInside(x, y + 2) || !isInside(x, y + 1);
        const nearRight = !isInside(x + 2, y) || !isInside(x + 1, y);
        if (nearTop || nearLeft) {
          color = hi;
        } else if (nearBottom || nearRight) {
          color = lo;
        } else {
          // 2px checkerboard across the center slice (slice is multiple of 2)
          const checker = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0;
          color = checker ? f1 : f2;
        }
      }

      // Subtle corner bevel accent just inside top-left highlight
      if (color === f1 || color === f2) {
        const top3 = !isInside(x, y - 3);
        const left3 = !isInside(x - 3, y);
        if (top3 && left3) color = midHi;
      }

      rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>`);
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${rects.join("")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const SLAB_STONE_FRAME_URI = buildPixelStoneFrameUri({
  size: 24,
  slice: 8,
  cutSteps: [4, 2, 1, 1],
});

const COMPACT_STONE_FRAME_URI = buildPixelStoneFrameUri({
  size: 18,
  slice: 6,
  cutSteps: [3, 2, 1],
});

/**
 * Retro carved stone slab UI frame helper using crisp stepped pixel-art
 * 9-slice SVG borders so every dialogue box and stone button has genuine
 * rounded + jagged pixel corners.
 */
export function rpgFrameStyle(_skinPath, sliceOrOptions = 8, borderW = 10) {
  const compact =
    typeof sliceOrOptions === "object"
      ? Boolean(sliceOrOptions.compact)
      : Number(borderW) <= 7;

  return {
    backgroundColor: "transparent",
    backgroundImage: "none",
    borderStyle: "solid",
    borderColor: "transparent",
    borderWidth: compact ? 6 : 9,
    borderImageSource: compact ? COMPACT_STONE_FRAME_URI : SLAB_STONE_FRAME_URI,
    borderImageSlice: compact ? "6 fill" : "8 fill",
    borderImageWidth: compact ? "6px" : "9px",
    borderImageRepeat: "repeat",
    boxSizing: "border-box",
    filter: compact
      ? "drop-shadow(0 2px 0 #090a0d)"
      : "drop-shadow(0 4px 0 #090a0d)",
    imageRendering: "pixelated",
    color: "#f3efe4",
  };
}

/** Chiseled pixel rivets placed inside the 4 inner corners of full stone slab dialogue panels */
export function StoneCornerBolts() {
  const boltBase = {
    position: "absolute",
    width: 4,
    height: 4,
    background: "#242830",
    boxShadow: "inset 1px 1px 0 #8f98a6",
    pointerEvents: "none",
  };
  return (
    <>
      <span style={{ ...boltBase, top: 2, left: 2 }} />
      <span style={{ ...boltBase, top: 2, right: 2 }} />
      <span style={{ ...boltBase, bottom: 2, left: 2 }} />
      <span style={{ ...boltBase, bottom: 2, right: 2 }} />
    </>
  );
}

const SLAB_STONE_THEME = {
  skin: "slab",
  slice: 8,
  borderW: 10,
  badgeBg: "#2c313a",
  badgeBorder: "2px solid #14161b",
  badgeShadow: "inset 1px 1px 0 #8f98a8, inset -1px -1px 0 #1b1e24, 0 2px 0 #090a0d",
  badgeColor: "#f6ecd2",
  textColor: "#f3efe4",
  btnBg: "#333944",
  btnColor: "#f6ecd2",
  btnBorder: "2px solid #14161b",
  btnShadow: "inset 1px 1px 0 #8d96a6, inset -1px -1px 0 #1e222a, 0 2px 0 #0a0b0e",
  hintBg: "#1f232a",
  hintColor: "#f0d486",
  keyBg: "#272b33",
  keyColor: "#f6e09a",
  keyBorder: "#121418",
};

export const THEMES = {
  home:     { ...SLAB_STONE_THEME, badgeColor: "#ffe49c" },
  village:  { ...SLAB_STONE_THEME, badgeColor: "#cde8b5" },
  library:  { ...SLAB_STONE_THEME, badgeColor: "#f4dfb0" },
  lab:      { ...SLAB_STONE_THEME, badgeColor: "#8cf2ce", hintColor: "#8cf2ce", keyColor: "#8cf2ce" },
  newsroom: { ...SLAB_STONE_THEME, badgeColor: "#f4c8b8" },
  music:    { ...SLAB_STONE_THEME, badgeColor: "#b8d6ff" },
};

function keycapStyle(t) {
  return {
    display: "inline-block",
    background: t.keyBg,
    border: `1px solid ${t.keyBorder}`,
    borderBottomWidth: 2,
    boxShadow: "inset 1px 1px 0 #707887",
    padding: "1px 5px",
    fontFamily: "'Micro 5', monospace",
    fontSize: 13,
    lineHeight: 1.15,
    verticalAlign: "middle",
    color: t.keyColor,
    margin: "0 2px",
    whiteSpace: "nowrap",
    textShadow: "none",
  };
}

const DIALOG_KEYFRAMES = `
  @keyframes dialogStepIn {
    0% { opacity: 0; transform: translateY(-6px); }
    100% { opacity: 1; transform: translateY(0); }
  }
  @keyframes dialogBlink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
  }
`;

function useTypewriter(text, speed = 26) {
  const [shown, setShown] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    setShown("");
    setDone(false);
    if (!text) return;
    let i = 0;
    const id = setInterval(() => {
      i++;
      setShown(text.slice(0, i));
      if (i >= text.length) {
        setDone(true);
        clearInterval(id);
      }
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);

  const skipToEnd = useCallback(() => {
    setShown(text);
    setDone(true);
  }, [text]);

  return { shown, done, skipToEnd };
}

export default function DialogueBox({
  lines,
  lineIndex = 0,
  onAdvance,
  onDismiss,
  speaker = "SAAD IBRA",
  portrait = "/favicon.svg",
  theme = "home",
  lastButtonLabel = "GOT IT",
}) {
  const t = THEMES[theme] || THEMES.home;
  const currentLine = lines[lineIndex] || "";
  const isLastLine = lineIndex >= lines.length - 1;
  const { shown, done, skipToEnd } = useTypewriter(currentLine);
  const kcStyle = keycapStyle(t);

  const handleAction = useCallback(() => {
    if (!done) {
      skipToEnd();
      return;
    }
    if (isLastLine) {
      if (onDismiss) onDismiss();
    } else if (onAdvance) {
      onAdvance();
    }
  }, [done, isLastLine, onDismiss, onAdvance, skipToEnd]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === " " || k === "enter") {
        e.preventDefault();
        e.stopPropagation();
        handleAction();
      } else if (k === "escape") {
        e.preventDefault();
        e.stopPropagation();
        if (onDismiss) onDismiss();
      }
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [handleAction, onDismiss]);

  return (
    <>
      <style>{DIALOG_KEYFRAMES}</style>
      <div
        style={{
          position: "absolute",
          top: 16,
          left: 8,
          right: 8,
          ...rpgFrameStyle(t.skin, t.slice, t.borderW),
          padding: "5px 9px 4px",
          zIndex: 650,
          animation: "dialogStepIn 0.18s steps(3)",
        }}
      >
        <StoneCornerBolts />
        {speaker && (
          <div
            style={{
              position: "absolute",
              top: -21,
              left: portrait ? 40 : 4,
              background: t.badgeBg,
              border: t.badgeBorder,
              boxShadow: t.badgeShadow,
              padding: "1px 8px",
              fontSize: 13,
              color: t.badgeColor,
              letterSpacing: "0.5px",
              textShadow: "1px 1px 0 #14161b",
            }}
          >
            {speaker}
          </div>
        )}

        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          {portrait && (
            <div
              style={{
                width: 32,
                height: 36,
                minWidth: 32,
                background: "#23272f",
                border: "2px solid #14161b",
                boxShadow: "inset 2px 2px 0 #15171c, inset -1px -1px 0 #737c8b",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                marginTop: 2,
              }}
            >
              {portrait === "/favicon.svg" ? (
                <PixelSprite sheet="heroZelda" sx={0} sy={4} sw={16} sh={24} scale={1.5} />
              ) : (
                <img src={portrait} alt="" draggable={false} style={{ width: 28, height: 28, imageRendering: "pixelated" }} />
              )}
            </div>
          )}

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, lineHeight: 2.0, minHeight: 30, color: t.textColor, textShadow: "1px 1px 0 #171a20" }}>
              {renderControlText(shown, kcStyle)}
              <span style={{ opacity: done ? 0 : 1, animation: "dialogBlink 0.5s step-end infinite" }}>&#x258A;</span>
            </div>

            <div style={{ marginTop: 6, display: "flex", justifyContent: "flex-end", gap: 10 }}>
              {!isLastLine && (
                <button
                  onClick={() => { if (onDismiss) onDismiss(); }}
                  onPointerDown={(e) => { e.preventDefault(); if (onDismiss) onDismiss(); }}
                  style={{
                    fontFamily: "'Micro 5', monospace",
                    fontSize: 13,
                    background: t.btnBg,
                    color: t.btnColor,
                    border: t.btnBorder,
                    boxShadow: t.btnShadow,
                    padding: "4px 10px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    opacity: 0.92,
                  }}
                >
                  <span style={{ fontSize: 9, color: t.hintColor, marginRight: 6, background: t.hintBg, padding: "1px 4px" }}>
                    ESC/B
                  </span>
                  SKIP
                </button>
              )}
              <button
                onClick={handleAction}
                onPointerDown={(e) => { e.preventDefault(); handleAction(); }}
                style={{
                  fontFamily: "'Micro 5', monospace",
                  fontSize: 13,
                  background: t.btnBg,
                  color: t.btnColor,
                  border: t.btnBorder,
                  boxShadow: t.btnShadow,
                  padding: "4px 10px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: 9, color: t.hintColor, marginRight: 6, background: t.hintBg, padding: "1px 4px" }}>
                  SPACE/A
                </span>
                {done && isLastLine ? lastButtonLabel : done ? "NEXT" : "FAST"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * Shared chiseled stone navigation button matching the top-left MENU plaque
 * across the overworld wrapper and every interior scene.
 */
export function RpgNavButton({
  children,
  href,
  onClick,
  arrow = "left",
  color = "#f6e09a",
  style = {},
  ...rest
}) {
  const Tag = href ? "a" : "button";
  const arrowEl = arrow ? (
    <svg
      width="6"
      height="7"
      viewBox="0 0 6 7"
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={arrow === "right" ? { transform: "scaleX(-1)" } : undefined}
    >
      <rect x="3" y="0" width="1" height="7" fill={color} />
      <rect x="2" y="1" width="1" height="5" fill={color} />
      <rect x="1" y="2" width="1" height="3" fill={color} />
      <rect x="0" y="3" width="1" height="1" fill={color} />
    </svg>
  ) : null;

  return (
    <Tag
      href={href}
      type={href ? undefined : "button"}
      onClick={onClick}
      style={{
        ...rpgFrameStyle("slab", { compact: true }),
        fontFamily: "'Micro 5', monospace",
        fontSize: 12,
        lineHeight: 1,
        padding: "0px 4px",
        textDecoration: "none",
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        color,
        textShadow: "1px 1px 0 #14161b",
        cursor: "pointer",
        pointerEvents: "auto",
        ...style,
      }}
      {...rest}
    >
      {arrow !== "right" && arrowEl}
      {children}
      {arrow === "right" && arrowEl}
    </Tag>
  );
}

/**
 * Shared game-viewport chrome navigation buttons (MENU on upper-left, optional VILLAGE on upper-right)
 * positioned inside the scene's scaled game frame at zIndex 500 so dialogue boxes (zIndex 650+) always cover them cleanly.
 */
export function SceneNavButtons({ onBackToVillage }) {
  return (
    <>
      <RpgNavButton
        href="/"
        aria-label="Back to main portfolio menu"
        style={{ position: "absolute", top: 8, left: 8, zIndex: 500 }}
      >
        MENU
      </RpgNavButton>
      {onBackToVillage && (
        <RpgNavButton
          onClick={onBackToVillage}
          style={{ position: "absolute", top: 8, right: 8, zIndex: 500 }}
        >
          VILLAGE
        </RpgNavButton>
      )}
    </>
  );
}
