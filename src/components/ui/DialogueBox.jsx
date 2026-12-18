import React, { useState, useEffect, useCallback } from "react";
import { renderControlText } from "../../utils/renderControls";
import PixelSprite from "../sprites/PixelSprite";

/**
 * 9-slice handcrafted RPG window border helper using downloaded PNG UI skins.
 */
export function rpgFrameStyle(skinPath = "/assets/ui/dialog_wood.png", slice = 8, borderW = 10) {
  return {
    borderStyle: "solid",
    borderWidth: borderW,
    borderImageSource: `url(${skinPath})`,
    borderImageSlice: `${slice} fill`,
    borderImageRepeat: "stretch",
    imageRendering: "pixelated",
    backgroundColor: "transparent",
  };
}

export const THEMES = {
  home: {
    skin: "/assets/ui/dialog_wood.png",
    slice: 8,
    borderW: 10,
    badgeBg: "#4a2408",
    badgeBorder: "2px solid #f4d078",
    badgeColor: "#ffe49c",
    textColor: "#fff8e6",
    btnBg: "#3d1e06",
    btnColor: "#fff8e6",
    btnBorder: "2px solid #d4a448",
    hintBg: "#241002",
    hintColor: "#f4d078",
    keyBg: "#2c1404",
    keyColor: "#f8d878",
    keyBorder: "#8c5c20",
  },
  village: {
    skin: "/assets/ui/nine_path_panel.png",
    slice: 6,
    borderW: 12,
    badgeBg: "#2d5a2e",
    badgeBorder: "2px solid #f4e8d0",
    badgeColor: "#fff8e0",
    textColor: "#1d1208",
    btnBg: "#4a2810",
    btnColor: "#fff8e0",
    btnBorder: "2px solid #241004",
    hintBg: "#2a1406",
    hintColor: "#f4d078",
    keyBg: "#3c2210",
    keyColor: "#fff",
    keyBorder: "#1c0e06",
  },
  library: {
    skin: "/assets/ui/dialog_parchment.png",
    slice: 6,
    borderW: 10,
    badgeBg: "#4a2c1c",
    badgeBorder: "2px solid #f4e8d0",
    badgeColor: "#ffe49c",
    textColor: "#1f1810",
    btnBg: "#583420",
    btnColor: "#fff8e6",
    btnBorder: "2px solid #2a180c",
    hintBg: "#381c10",
    hintColor: "#f4d078",
    keyBg: "#382414",
    keyColor: "#f4e8d0",
    keyBorder: "#1c1008",
  },
  lab: {
    skin: "/assets/ui/dialog_teal.png",
    slice: 8,
    borderW: 10,
    badgeBg: "#0d3840",
    badgeBorder: "2px solid #60ffc0",
    badgeColor: "#60ffc0",
    textColor: "#e6fff8",
    btnBg: "#0a2a30",
    btnColor: "#60ffc0",
    btnBorder: "2px solid #60ffc0",
    hintBg: "#06181c",
    hintColor: "#b0ffdf",
    keyBg: "#082028",
    keyColor: "#60ffc0",
    keyBorder: "#2a7078",
  },
  newsroom: {
    skin: "/assets/ui/dialog_dark.png",
    slice: 8,
    borderW: 10,
    badgeBg: "#8a2222",
    badgeBorder: "2px solid #f4e8d0",
    badgeColor: "#fff8e6",
    textColor: "#f4f2ec",
    btnBg: "#2c343e",
    btnColor: "#f8d878",
    btnBorder: "2px solid #f4e8d0",
    hintBg: "#181d24",
    hintColor: "#d0d8e0",
    keyBg: "#282e38",
    keyColor: "#f8d878",
    keyBorder: "#68707c",
  },
  music: {
    skin: "/assets/ui/dialog_navy.png",
    slice: 8,
    borderW: 10,
    badgeBg: "#1c2c4c",
    badgeBorder: "2px solid #f4c848",
    badgeColor: "#f4c848",
    textColor: "#f0f4ff",
    btnBg: "#16243c",
    btnColor: "#f4c848",
    btnBorder: "2px solid #7894c8",
    hintBg: "#0c1424",
    hintColor: "#b8d0f8",
    keyBg: "#142038",
    keyColor: "#f4c848",
    keyBorder: "#486498",
  },
};

function keycapStyle(t) {
  return {
    display: "inline-block",
    background: t.keyBg,
    border: `1px solid ${t.keyBorder}`,
    borderBottomWidth: 2,
    padding: "1px 5px",
    fontFamily: "'Micro 5', monospace",
    fontSize: 13,
    lineHeight: 1.15,
    verticalAlign: "middle",
    color: t.keyColor,
    margin: "0 2px",
    whiteSpace: "nowrap",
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
          padding: "8px 10px 6px",
          ...rpgFrameStyle(t.skin, t.slice, t.borderW),
          boxShadow: "0 4px 0 rgba(0,0,0,0.45)",
          zIndex: 650,
          animation: "dialogStepIn 0.18s steps(3)",
        }}
      >
        {speaker && (
          <div
            style={{
              position: "absolute",
              top: -18,
              left: portrait ? 44 : 4,
              background: t.badgeBg,
              border: t.badgeBorder,
              padding: "1px 7px",
              fontSize: 13,
              color: t.badgeColor,
              letterSpacing: "0.5px",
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
                background: "rgba(0,0,0,0.22)",
                border: "2px solid rgba(0,0,0,0.4)",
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
            <div style={{ fontSize: 16, lineHeight: 2.0, minHeight: 30, color: t.textColor }}>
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
                    padding: "4px 10px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    opacity: 0.9,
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
