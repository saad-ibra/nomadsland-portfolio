import React, { useState, useEffect, useCallback } from "react";
import { renderControlText } from "../../utils/renderControls";
import PixelSprite from "../sprites/PixelSprite";

/**
 * Build a crisp 9-slice SVG data URI for a stepped, jagged pixel-art rounded stone frame.
 * Every pixel coordinate is deterministic so corners look authentically pixelated and rounded
 * without smooth CSS curves or sharp 90-degree corners clipping borders.
 */
function buildPixelStoneFrameUri({ size, cutSteps, palette }) {
  const { c0, hi, midHi, lo, f1, f2, innerRim } = palette;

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
        } else if (innerRim && (
          !isInside(x, y - 3) ||
          !isInside(x - 3, y) ||
          !isInside(x, y + 3) ||
          !isInside(x + 3, y)
        )) {
          color = innerRim;
        } else {
          const checker = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0;
          color = checker ? f1 : f2;
        }
      }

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

// Button / compact plaque palette (matches classic chiseled stone MENU/VILLAGE plaques)
const COMPACT_PALETTE = {
  c0: "#14161b",
  hi: "#a3acb9",
  midHi: "#666e7b",
  lo: "#242830",
  f1: "#4b515c",
  f2: "#414750",
};

// Deep high-contrast dark slate dialogue tablet palette (easier to read, richer stone depth)
const TABLET_PALETTE = {
  c0: "#0d0f14",
  hi: "#929dad",
  midHi: "#5b6472",
  lo: "#262b35",
  innerRim: "#13161d",
  f1: "#1d212a",
  f2: "#222731",
};

// Highlighted warm-gold framed tablet used on the Controls onboarding slide
const CONTROLS_TABLET_PALETTE = {
  c0: "#120d08",
  hi: "#f0c96c",
  midHi: "#a37a2b",
  lo: "#5c4116",
  innerRim: "#1b140c",
  f1: "#1e1a15",
  f2: "#252018",
};

const SLAB_STONE_FRAME_URI = buildPixelStoneFrameUri({
  size: 24,
  cutSteps: [4, 2, 1, 1],
  palette: TABLET_PALETTE,
});

const CONTROLS_STONE_FRAME_URI = buildPixelStoneFrameUri({
  size: 24,
  cutSteps: [4, 2, 1, 1],
  palette: CONTROLS_TABLET_PALETTE,
});

const COMPACT_STONE_FRAME_URI = buildPixelStoneFrameUri({
  size: 18,
  cutSteps: [3, 2, 1],
  palette: COMPACT_PALETTE,
});

/**
 * Retro carved stone slab UI frame helper using crisp stepped pixel-art
 * 9-slice SVG borders so every dialogue box and stone button has genuine
 * rounded + jagged pixel corners.
 */
export function rpgFrameStyle(_skinPath, sliceOrOptions = 8, borderW = 10) {
  const isObj = typeof sliceOrOptions === "object" && sliceOrOptions !== null;
  const compact = isObj ? Boolean(sliceOrOptions.compact) : Number(borderW) <= 7;
  const highlight = isObj && Boolean(sliceOrOptions.highlight);

  return {
    backgroundColor: "transparent",
    backgroundImage: "none",
    borderStyle: "solid",
    borderColor: "transparent",
    borderWidth: compact ? 6 : 9,
    borderImageSource: compact
      ? COMPACT_STONE_FRAME_URI
      : highlight
        ? CONTROLS_STONE_FRAME_URI
        : SLAB_STONE_FRAME_URI,
    borderImageSlice: compact ? "6 fill" : "8 fill",
    borderImageWidth: compact ? "6px" : "9px",
    borderImageRepeat: "repeat",
    boxSizing: "border-box",
    filter: compact
      ? "drop-shadow(0 2px 0 #090a0d)"
      : highlight
        ? "drop-shadow(0 0 8px rgba(246, 201, 107, 0.36)) drop-shadow(0 5px 0 rgba(7, 8, 12, 0.85))"
        : "drop-shadow(0 5px 0 rgba(7, 8, 12, 0.8))",
    imageRendering: "pixelated",
    color: "#f7f1e3",
  };
}

/** Chiseled pixel rivets placed inside the 4 inner corners of full stone slab dialogue panels */
export function StoneCornerBolts({ accent = "#8f98a6" }) {
  const boltBase = {
    position: "absolute",
    width: 4,
    height: 4,
    background: "#1c2028",
    boxShadow: `inset 1px 1px 0 ${accent}`,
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

const BASE_THEME = {
  skin: "slab",
  slice: 8,
  borderW: 10,
  roomTag: "",
  accent: "#f6c96b",
  badgeBg: "#262b36",
  badgeBorder: "2px solid #0d0f14",
  badgeShadow: "inset 1px 1px 0 #7e8899, inset -1px -1px 0 #15181f, 0 2px 0 #07080b",
  badgeColor: "#f6ecd2",
  textColor: "#f7f1e3",
  btnBg: "#2e3542",
  btnColor: "#faf4e6",
  btnBorder: "2px solid #0d0f14",
  btnShadow: "inset 1px 1px 0 #8a94a6, inset -1px -1px 0 #1a1e26, 0 2px 0 #08090c",
  hintBg: "#191d25",
  hintColor: "#f6d476",
  keyBg: "#332a18",
  keyColor: "#ffe38f",
  keyBorder: "#0d0f14",
  keyEdge: "#a67f28",
  altKeyBg: "#1f2e3a",
  altKeyColor: "#9ee2ff",
  altKeyEdge: "#3b7699",
  portraitBg: "radial-gradient(circle at 50% 25%, rgba(246, 201, 107, 0.2), #151820 82%)",
};

export const THEMES = {
  home: {
    ...BASE_THEME,
    roomTag: "HOME",
    accent: "#f6c96b",
    badgeColor: "#ffe296",
    hintColor: "#ffd972",
  },
  village: {
    ...BASE_THEME,
    roomTag: "VILLAGE",
    accent: "#82d98e",
    badgeColor: "#c5f0b8",
    hintColor: "#9be8a4",
    portraitBg: "radial-gradient(circle at 50% 25%, rgba(130, 217, 142, 0.22), #151820 82%)",
  },
  library: {
    ...BASE_THEME,
    roomTag: "LIBRARY",
    accent: "#f2be6b",
    badgeColor: "#f8e0b0",
    hintColor: "#f6cf82",
    portraitBg: "radial-gradient(circle at 50% 25%, rgba(242, 190, 107, 0.22), #151820 82%)",
  },
  lab: {
    ...BASE_THEME,
    roomTag: "THE LAB",
    accent: "#6be8c4",
    badgeColor: "#92f7d8",
    hintColor: "#7ff2d0",
    keyBg: "#112b28",
    keyColor: "#8ef7d8",
    keyEdge: "#2d8a72",
    portraitBg: "radial-gradient(circle at 50% 25%, rgba(107, 232, 196, 0.22), #121a1f 82%)",
  },
  newsroom: {
    ...BASE_THEME,
    roomTag: "PRESS",
    accent: "#f29f85",
    badgeColor: "#ffd1c2",
    hintColor: "#f7b59e",
    portraitBg: "radial-gradient(circle at 50% 25%, rgba(242, 159, 133, 0.22), #1a1618 82%)",
  },
  music: {
    ...BASE_THEME,
    roomTag: "STUDIO",
    accent: "#9ec2ff",
    badgeColor: "#c2dbff",
    hintColor: "#b3d1ff",
    keyBg: "#182438",
    keyColor: "#b8d6ff",
    keyEdge: "#4468a6",
    portraitBg: "radial-gradient(circle at 50% 25%, rgba(158, 194, 255, 0.24), #141824 82%)",
  },
};

function keycapStyle(t, emphasis = false) {
  return {
    display: "inline-block",
    background: emphasis ? "#423315" : t.keyBg,
    border: `1px solid ${t.keyBorder}`,
    borderBottom: `2px solid ${emphasis ? "#e8b948" : t.keyEdge}`,
    boxShadow: emphasis
      ? "inset 1px 1px 0 #ffe59c, 0 0 6px rgba(246, 201, 107, 0.35)"
      : "inset 1px 1px 0 rgba(255, 255, 255, 0.22)",
    padding: "0px 3px",
    fontFamily: "'Micro 5', monospace",
    fontSize: 11,
    lineHeight: 1.04,
    verticalAlign: "middle",
    color: emphasis ? "#fff0be" : t.keyColor,
    margin: "0 1px",
    whiteSpace: "nowrap",
    textShadow: "none",
    letterSpacing: "0.25px",
  };
}

function altKeycapStyle(t) {
  return {
    display: "inline-block",
    background: t.altKeyBg,
    border: `1px solid ${t.keyBorder}`,
    borderBottom: `2px solid ${t.altKeyEdge}`,
    boxShadow: "inset 1px 1px 0 rgba(255, 255, 255, 0.2)",
    padding: "0px 3px",
    fontFamily: "'Micro 5', monospace",
    fontSize: 11,
    lineHeight: 1.04,
    verticalAlign: "middle",
    color: t.altKeyColor,
    margin: "0 1px",
    whiteSpace: "nowrap",
    textShadow: "none",
    letterSpacing: "0.25px",
  };
}

/** Crisp 5x5 pixel-art directional arrow chevrons so no font glyph ever breaks in Micro 5 */
function PixelArrowIcon({ dir }) {
  const paths = {
    up:    [[2,0],[1,1],[2,1],[3,1],[0,2],[1,2],[2,2],[3,2],[4,2]],
    down:  [[0,2],[1,2],[2,2],[3,2],[4,2],[1,3],[2,3],[3,3],[2,4]],
    left:  [[0,2],[1,1],[1,2],[1,3],[2,0],[2,1],[2,2],[2,3],[2,4]],
    right: [[2,0],[2,1],[2,2],[2,3],[2,4],[3,1],[3,2],[3,3],[4,2]],
  };
  return (
    <svg width="5" height="5" viewBox="0 0 5 5" shapeRendering="crispEdges" aria-hidden="true" style={{ display: "block" }}>
      {(paths[dir] || paths.up).map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="1" height="1" fill="#fff1c2" />
      ))}
    </svg>
  );
}

/** Tactile single-row pixel keycap strip rendered inside the featured Controls tutorial slide */
function ControlsLegendStrip() {
  const pillStyle = {
    display: "inline-flex",
    alignItems: "center",
    gap: 2,
    background: "#13110e",
    border: "1px solid #4a3a22",
    padding: "2px 4px",
    whiteSpace: "nowrap",
  };
  const capStyle = (bg = "#3e3118", border = "#c89e3c", color = "#fff1c2") => ({
    display: "inline-flex",
    alignItems: "center",
    gap: 2,
    background: bg,
    border: "1px solid #0d0a06",
    borderBottom: `2px solid ${border}`,
    boxShadow: "inset 1px 1px 0 rgba(255,255,255,0.28)",
    color,
    fontSize: 9,
    lineHeight: 1,
    padding: "1px 3px",
    letterSpacing: "0.2px",
  });
  const labelStyle = {
    fontSize: 9,
    lineHeight: 1,
    color: "#d4c4a6",
    letterSpacing: "0.3px",
    marginLeft: 1,
  };

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "nowrap",
        gap: 4,
        marginTop: 4,
        paddingTop: 4,
        borderTop: "1px dashed rgba(246, 201, 107, 0.35)",
        alignItems: "center",
        overflow: "hidden",
      }}
    >
      <div style={pillStyle}>
        <span style={capStyle()}>WASD</span>
        <span style={{ fontSize: 8, color: "#8e816b" }}>/</span>
        <span style={capStyle()}>
          <PixelArrowIcon dir="up" />
          <PixelArrowIcon dir="down" />
          <PixelArrowIcon dir="left" />
          <PixelArrowIcon dir="right" />
        </span>
        <span style={labelStyle}>MOVE</span>
      </div>
      <div style={pillStyle}>
        <span style={capStyle("#173429", "#4ec792", "#b8ffe0")}>SPC</span>
        <span style={{ fontSize: 8, color: "#8e816b" }}>/</span>
        <span style={capStyle("#4a1b1f", "#e05a65", "#ffd1d6")}>A</span>
        <span style={labelStyle}>ACT</span>
      </div>
      <div style={pillStyle}>
        <span style={capStyle("#1c2b3a", "#5ca8d6", "#c4ebff")}>D-PAD</span>
        <span style={labelStyle}>TOUCH</span>
      </div>
    </div>
  );
}

const DIALOG_KEYFRAMES = `
  @keyframes dialogStepIn {
    0% { opacity: 0; transform: translateY(6px); }
    100% { opacity: 1; transform: translateY(0); }
  }
  @keyframes dialogBlink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
  }
  @keyframes chevronBounce {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(2px); }
  }
  @keyframes saadTalkBob {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-1px); }
  }
  @keyframes pipPulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.35; }
  }
`;

function useTypewriter(text, speed = 22) {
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
  extraAction = null,
  instant = false,
  onBlip = null,
  roomLabel = null,
}) {
  const t = THEMES[theme] || THEMES.home;
  const rawEntry = lines[lineIndex] ?? "";
  const isRich = typeof rawEntry === "object" && rawEntry !== null;
  const currentLine = isRich ? rawEntry.text || "" : String(rawEntry);
  const isControlsSlide = isRich && Boolean(rawEntry.highlightControls);
  const effectiveSpeaker = isRich && rawEntry.speaker !== undefined ? rawEntry.speaker : speaker;
  const effectivePortrait = isRich && rawEntry.portrait !== undefined ? rawEntry.portrait : portrait;
  const totalLines = lines.length;
  const isLastLine = lineIndex >= totalLines - 1;

  const { shown, done, skipToEnd } = useTypewriter(instant ? "" : currentLine);
  const displayText = instant ? currentLine : shown;
  const isDone = instant ? true : done;

  const kcStyle = keycapStyle(t, isControlsSlide);
  const altStyle = altKeycapStyle(t);
  const accentColor = isControlsSlide ? "#ffd966" : t.accent;
  const topRightTag = isControlsSlide ? "HOW TO PLAY" : roomLabel || t.roomTag;

  const handleAction = useCallback(() => {
    if (!isDone) {
      skipToEnd();
      return;
    }
    if (isLastLine) {
      if (onDismiss) onDismiss();
    } else if (onAdvance) {
      if (onBlip) onBlip();
      onAdvance();
    }
  }, [isDone, isLastLine, onDismiss, onAdvance, skipToEnd, onBlip]);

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
        role="dialog"
        aria-live="polite"
        onClick={handleAction}
        style={{
          position: "absolute",
          bottom: 6,
          left: 6,
          right: 6,
          ...rpgFrameStyle(t.skin, { highlight: isControlsSlide }),
          padding: "5px 7px 4px",
          zIndex: 650,
          cursor: "pointer",
          animation: "dialogStepIn 0.16s steps(3)",
        }}
      >
        <StoneCornerBolts accent={accentColor} />

        {/* Subtle top-left speaker plaque */}
        {effectiveSpeaker && (
          <div
            style={{
              position: "absolute",
              top: -19,
              left: effectivePortrait ? 44 : 8,
              background: isControlsSlide ? "#2b2110" : t.badgeBg,
              border: `2px solid ${isControlsSlide ? "#120d08" : "#0d0f14"}`,
              boxShadow: isControlsSlide
                ? "inset 1px 1px 0 #f0c96c, inset -1px -1px 0 #5c4116, 0 2px 0 #070604"
                : t.badgeShadow,
              padding: "1px 7px 1px 6px",
              fontSize: 12,
              lineHeight: 1.15,
              color: isControlsSlide ? "#ffe596" : t.badgeColor,
              letterSpacing: "0.6px",
              textShadow: "1px 1px 0 #0d0f14",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 4,
                height: 4,
                background: accentColor,
                display: "inline-block",
                animation: !isDone ? "pipPulse 0.45s steps(2) infinite" : "none",
              }}
            />
            {effectiveSpeaker}
          </div>
        )}

        {/* Top-right context tag + page counter */}
        {(topRightTag || totalLines > 1) && (
          <div
            style={{
              position: "absolute",
              top: -18,
              right: 8,
              display: "flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            {totalLines > 1 && (
              <div
                style={{
                  background: "#161922",
                  border: "2px solid #0d0f14",
                  boxShadow: "inset 1px 1px 0 #555e70, 0 2px 0 #07080b",
                  padding: "1px 5px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 3,
                }}
              >
                {lines.map((_, idx) => (
                  <span
                    key={idx}
                    style={{
                      width: idx === lineIndex ? 6 : 3,
                      height: 3,
                      background: idx === lineIndex ? accentColor : idx < lineIndex ? "#788296" : "#3a404d",
                      display: "inline-block",
                    }}
                  />
                ))}
                <span style={{ fontSize: 10, lineHeight: 1, color: "#cfd6e4", marginLeft: 2 }}>
                  {lineIndex + 1}/{totalLines}
                </span>
              </div>
            )}
            {topRightTag && (
              <div
                style={{
                  background: isControlsSlide ? "#3d2c0e" : "#1c2029",
                  border: `2px solid ${isControlsSlide ? "#120d08" : "#0d0f14"}`,
                  boxShadow: isControlsSlide
                    ? "inset 1px 1px 0 #ffd966, 0 2px 0 #070604"
                    : "inset 1px 1px 0 #5b6476, 0 2px 0 #07080b",
                  padding: "1px 5px",
                  fontSize: 10,
                  lineHeight: 1.1,
                  letterSpacing: "0.6px",
                  color: isControlsSlide ? "#fff0b3" : accentColor,
                }}
              >
                {topRightTag}
              </div>
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: 7, alignItems: "flex-start" }}>
          {/* Expressive close-up character portrait alcove (only when Saad speaks) */}
          {effectivePortrait && (
            <div
              style={{
                width: 32,
                height: 36,
                minWidth: 32,
                background: t.portraitBg,
                border: `2px solid #0d0f14`,
                boxShadow: `inset 2px 2px 0 rgba(0,0,0,0.45), inset -1px -1px 0 ${accentColor}66`,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  animation: !isDone ? "saadTalkBob 0.24s steps(2) infinite" : "none",
                }}
              >
                {effectivePortrait === "/favicon.svg" ? (
                  <PixelSprite sheet="heroZelda" sx={0} sy={2} sw={16} sh={19} scale={1.75} />
                ) : (
                  <img
                    src={effectivePortrait}
                    alt=""
                    draggable={false}
                    style={{ width: 28, height: 28, imageRendering: "pixelated" }}
                  />
                )}
              </div>
            </div>
          )}

          {/* Main dialogue copy + controls legend + footer bar */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 14,
                lineHeight: 1.24,
                letterSpacing: "0.2px",
                minHeight: effectivePortrait ? 20 : 16,
                color: isControlsSlide ? "#fff6dc" : t.textColor,
                textShadow: "1px 1px 0 #0d0f14",
              }}
            >
              {renderControlText(displayText, kcStyle, altStyle)}
              <span
                style={{
                  display: "inline-block",
                  marginLeft: 2,
                  color: accentColor,
                  opacity: isDone ? 0 : 1,
                  animation: "dialogBlink 0.45s step-end infinite",
                }}
              >
                &#x258C;
              </span>
            </div>

            {isControlsSlide && <ControlsLegendStrip />}

            {/* Bottom tactile action bar */}
            <div
              style={{
                marginTop: 4,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {extraAction}
                {!isLastLine && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onDismiss) onDismiss();
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    style={{
                      fontFamily: "'Micro 5', monospace",
                      fontSize: 12,
                      lineHeight: 1,
                      background: "transparent",
                      color: "#b4bccb",
                      border: "none",
                      padding: "2px 2px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 9,
                        color: t.hintColor,
                        background: t.hintBg,
                        border: "1px solid #0d0f14",
                        padding: "1px 3px",
                      }}
                    >
                      ESC
                    </span>
                    SKIP
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAction();
                }}
                onPointerDown={(e) => e.stopPropagation()}
                style={{
                  fontFamily: "'Micro 5', monospace",
                  fontSize: 13,
                  lineHeight: 1,
                  background: isControlsSlide ? "#3f3012" : t.btnBg,
                  color: isControlsSlide ? "#fff2c2" : t.btnColor,
                  border: t.btnBorder,
                  boxShadow: isControlsSlide
                    ? "inset 1px 1px 0 #ffd966, inset -1px -1px 0 #5c4116, 0 2px 0 #080604"
                    : t.btnShadow,
                  padding: "3px 8px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <span
                  style={{
                    fontSize: 9,
                    color: isControlsSlide ? "#ffe596" : t.hintColor,
                    background: isControlsSlide ? "#211909" : t.hintBg,
                    padding: "1px 4px",
                  }}
                >
                  SPACE/A
                </span>
                <span>{isDone && isLastLine ? lastButtonLabel : isDone ? "NEXT" : "FAST"}</span>
                {isDone && (
                  <span
                    aria-hidden="true"
                    style={{
                      display: "inline-block",
                      color: accentColor,
                      fontSize: 9,
                      animation: "chevronBounce 0.7s steps(2) infinite",
                    }}
                  >
                    ▼
                  </span>
                )}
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
