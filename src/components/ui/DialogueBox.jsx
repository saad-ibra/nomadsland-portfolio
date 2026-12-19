import React, { useState, useEffect, useCallback } from "react";
import { renderControlText } from "../../utils/renderControls";
import PixelSprite from "../sprites/PixelSprite";

/**
 * Retro carved stone slab UI frame helper (replaces blurry 9-slice plastic skins).
 * Accepts optional skin/slice arguments for backwards compatibility while styling
 * every box and prompt pill as a chiseled 16-bit granite/slate tablet.
 */
export function rpgFrameStyle(_skinPath, sliceOrOptions = 8, borderW = 10) {
  const compact =
    typeof sliceOrOptions === "object"
      ? Boolean(sliceOrOptions.compact)
      : Number(borderW) <= 7;
  const radius = 0;

  return {
    backgroundColor: "#464c56",
    backgroundImage:
      "repeating-conic-gradient(#4b515c 0% 25%, #414750 0% 50%)",
    backgroundSize: "4px 4px",
    borderStyle: "solid",
    borderWidth: compact ? 2 : 3,
    borderColor: "#14161b",
    borderRadius: radius,
    boxShadow: compact
      ? "inset 2px 2px 0 #9aa3b2, inset -2px -2px 0 #262a32, 0 3px 0 #090a0d"
      : "inset 2px 2px 0 #a3acb9, inset -2px -2px 0 #242830, inset 4px 4px 0 #2f343e, inset -4px -4px 0 #666e7b, 0 5px 0 #090a0d",
    imageRendering: "pixelated",
    color: "#f3efe4",
  };
}

/** Chiseled pixel rivets placed on the 4 corners of full stone slab dialogue panels */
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
      <span style={{ ...boltBase, top: 4, left: 4 }} />
      <span style={{ ...boltBase, top: 4, right: 4 }} />
      <span style={{ ...boltBase, bottom: 4, left: 4 }} />
      <span style={{ ...boltBase, bottom: 4, right: 4 }} />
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
          padding: "10px 14px 8px",
          ...rpgFrameStyle(t.skin, t.slice, t.borderW),
          zIndex: 650,
          animation: "dialogStepIn 0.18s steps(3)",
        }}
      >
        <StoneCornerBolts />
        {speaker && (
          <div
            style={{
              position: "absolute",
              top: -17,
              left: portrait ? 46 : 8,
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
        borderRadius: 5,
        borderWidth: 1.5,
        boxShadow: "inset 1px 1px 0 #9aa3b2, inset -1px -1px 0 #262a32, 0 2px 0 #090a0d",
        overflow: "hidden",
        fontFamily: "'Micro 5', monospace",
        fontSize: 12,
        lineHeight: 1,
        padding: "4px 9px",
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
