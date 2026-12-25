import React, { useEffect, useState, memo } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  GitBranch,
  Home,
  Mail,
  Newspaper,
  ScrollText,
  Sparkles,
} from "lucide-react";
import { toggleSfxMuted, getSfxMuted } from "../../engine/sfx";
import { useGame } from "../../context/GameContext.jsx";
import { ASSET_CREDITS, LICENSE_URLS } from "../../data/credits.js";

const simulateKey = (key, type) => {
  const e = new KeyboardEvent(type, {
    key: key,
    code: key === " " ? "Space" : key,
    bubbles: true,
    cancelable: true
  });
  window.dispatchEvent(e);
};

const handlePress = (e, keyName) => {
  e.preventDefault();
  if (e.currentTarget.dataset.active === "true") return;
  e.currentTarget.dataset.active = "true";
  simulateKey(keyName, "keydown");
};

const handleRelease = (e, keyName) => {
  e.preventDefault();
  if (e.currentTarget.dataset.active === "true") {
    e.currentTarget.dataset.active = "false";
    simulateKey(keyName, "keyup");
  }
};

const DpadBtn = ({ gridArea, keyName }) => {
  const [pressed, setPressed] = useState(false);
  
  const press = (e) => {
    handlePress(e, keyName);
    setPressed(true);
  };
  const release = (e) => {
    handleRelease(e, keyName);
    setPressed(false);
  };

  return (
    <button
      onPointerDown={press}
      onPointerEnter={(e) => { if (e.buttons > 0) press(e); }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onTouchStart={press}
      onTouchEnd={release}
      onTouchCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        gridArea,
        background: "#1c1c1c",
        border: "none",
        outline: "none",
        color: "#1c1c1c",
        cursor: "pointer", touchAction: "none",
        WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none", WebkitTapHighlightColor: "transparent",
        borderTopLeftRadius: gridArea === "top" || gridArea === "left" ? 8 : 0,
        borderTopRightRadius: gridArea === "top" || gridArea === "right" ? 8 : 0,
        borderBottomLeftRadius: gridArea === "bottom" || gridArea === "left" ? 8 : 0,
        borderBottomRightRadius: gridArea === "bottom" || gridArea === "right" ? 8 : 0,
        boxShadow: pressed ? "inset 0 4px 6px rgba(0,0,0,0.8)" : "inset 0 2px 4px rgba(255,255,255,0.1), 0 2px 4px rgba(0,0,0,0.4)",
        filter: pressed ? "brightness(0.8)" : "none",
        transition: "all 0.05s"
      }}
    />
  );
};

const ActionBtn = ({ label, keyName }) => {
  const [pressed, setPressed] = useState(false);
  
  const press = (e) => {
    handlePress(e, keyName);
    setPressed(true);
  };
  const release = (e) => {
    handleRelease(e, keyName);
    setPressed(false);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <button
        onPointerDown={press}
        onPointerEnter={(e) => { if (e.buttons > 0) press(e); }}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onTouchStart={press}
        onTouchEnd={release}
        onTouchCancel={release}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "#9a2a3e",
          border: "none",
          outline: "none",
          WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none", WebkitTapHighlightColor: "transparent",
          boxShadow: pressed 
            ? "inset 2px 4px 8px rgba(0,0,0,0.6), 0 1px 2px rgba(0,0,0,0.2)"
            : "inset -2px -4px 6px rgba(0,0,0,0.3), inset 2px 4px 6px rgba(255,255,255,0.2), 0 4px 6px rgba(0,0,0,0.4)",
          transform: pressed ? "translateY(2px)" : "translateY(0)",
          cursor: "pointer", touchAction: "none",
          transition: "all 0.05s"
        }}
      />
      <span style={{ fontFamily: "sans-serif", fontWeight: "bold", fontSize: 11, color: "#8a867c", letterSpacing: 1 }}>{label}</span>
    </div>
  );
};

const PillBtn = ({ label, onClick, active }) => {
  const [pressed, setPressed] = useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, transform: "rotate(-15deg)" }}>
      <button
        onClick={onClick}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onTouchStart={() => setPressed(true)}
        onTouchEnd={() => setPressed(false)}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: 48, height: 16,
          borderRadius: 8,
          background: active ? "#5a5a5a" : "#7a7a7a",
          border: "none",
          outline: "none",
          boxShadow: (active || pressed) ? "inset 0 4px 6px rgba(0,0,0,0.7)" : "inset 0 2px 4px rgba(255,255,255,0.4), 0 2px 4px rgba(0,0,0,0.3)",
          transform: pressed ? "translateY(1px)" : "translateY(0)",
          cursor: "pointer", touchAction: "none",
          WebkitTapHighlightColor: "transparent",
          transition: "all 0.05s"
        }}
      />
      <span style={{ fontFamily: "sans-serif", fontWeight: "bold", fontSize: 10, color: "#8a867c", letterSpacing: 1 }}>{label}</span>
    </div>
  );
};

const InfoButton = ({ onClick }) => {
  const [pressed, setPressed] = useState(false);
  return (
    <button
      type="button"
      aria-label="Open Field Guide and Credits"
      title="Field Guide & Credits"
      onClick={onClick}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => setPressed(false)}
      style={{
        width: 24, height: 24,
        borderRadius: "50%",
        background: "#2a5aa0",
        border: "none",
        outline: "none",
        display: "flex", alignItems: "center", justifyContent: "center",
        WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none", WebkitTapHighlightColor: "transparent",
        boxShadow: pressed 
          ? "inset 1px 2px 4px rgba(0,0,0,0.6), 0 1px 1px rgba(0,0,0,0.2)"
          : "inset -1px -2px 3px rgba(0,0,0,0.3), inset 1px 2px 3px rgba(255,255,255,0.2), 0 2px 4px rgba(0,0,0,0.4)",
        transform: pressed ? "translateY(1px)" : "translateY(0)",
        cursor: "pointer", touchAction: "none",
        transition: "all 0.05s"
      }}
    >
      <span style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: "italic", fontWeight: "bold", fontSize: 22, color: "#fff", textShadow: "0 1px 1px rgba(0,0,0,0.4)", marginTop: -1 }}>
        i
      </span>
    </button>
  );
};

const MinimizeButton = ({ isMinimized, onClick }) => {
  const [pressed, setPressed] = useState(false);
  return (
    <button
      onClick={onClick}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => setPressed(false)}
      style={{
        width: 24, height: 24,
        borderRadius: "50%",
        background: "#808080", // Gray button
        border: "none",
        outline: "none",
        display: "flex", alignItems: "center", justifyContent: "center",
        WebkitUserSelect: "none", userSelect: "none", WebkitTouchCallout: "none", WebkitTapHighlightColor: "transparent",
        boxShadow: pressed 
          ? "inset 1px 2px 4px rgba(0,0,0,0.6), 0 1px 1px rgba(0,0,0,0.2)"
          : "inset -1px -2px 3px rgba(0,0,0,0.3), inset 1px 2px 3px rgba(255,255,255,0.2), 0 2px 4px rgba(0,0,0,0.4)",
        transform: pressed ? "translateY(1px)" : "translateY(0)",
        cursor: "pointer", touchAction: "none",
        transition: "all 0.05s",
        padding: 0
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginTop: isMinimized ? -1 : 1 }}>
        {isMinimized ? (
          <>
            <polyline points="18 17 12 11 6 17" />
            <polyline points="18 11 12 5 6 11" />
          </>
        ) : (
          <>
            <polyline points="6 7 12 13 18 7" />
            <polyline points="6 13 12 19 18 13" />
          </>
        )}
      </svg>
    </button>
  );
};

const PalmKeyCap = ({ children, accent = "#7ef7d4" }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      background: "rgba(18, 42, 36, 0.92)",
      border: `1px solid ${accent}`,
      boxShadow: `inset 0 0 8px rgba(126, 247, 212, 0.12), 0 0 6px rgba(126, 247, 212, 0.12)`,
      borderRadius: 3,
      color: accent,
      fontFamily: "'Micro 5', monospace",
      fontSize: 15,
      lineHeight: 1,
      letterSpacing: "0.5px",
      padding: "2px 6px",
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </span>
);

const PalmAppTile = ({ label, sublabel, url, icon, onClick, external = true }) => {
  const [hover, setHover] = useState(false);
  const sharedStyle = {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "6px 8px",
    background: hover ? "rgba(126, 247, 212, 0.14)" : "rgba(12, 29, 25, 0.78)",
    border: `1px solid ${hover ? "#7ef7d4" : "rgba(110, 214, 184, 0.28)"}`,
    borderRadius: 4,
    boxShadow: hover ? "0 0 10px rgba(126, 247, 212, 0.16), inset 0 0 8px rgba(126, 247, 212, 0.08)" : "none",
    color: hover ? "#eafff7" : "#b9efe0",
    textDecoration: "none",
    cursor: "pointer",
    width: "100%",
    boxSizing: "border-box",
    textAlign: "left",
    transition: "background 0.12s, border-color 0.12s, box-shadow 0.12s",
  };

  const inner = (
    <>
      <span
        style={{
          width: 24,
          height: 24,
          borderRadius: 3,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: hover ? "rgba(126, 247, 212, 0.18)" : "rgba(7, 19, 17, 0.85)",
          border: `1px solid ${hover ? "rgba(126, 247, 212, 0.55)" : "rgba(110, 214, 184, 0.25)"}`,
          color: hover ? "#8effde" : "#6fd9ba",
          flexShrink: 0,
        }}
      >
        {icon}
      </span>
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={{ display: "block", fontFamily: "'Micro 5', monospace", fontSize: 17, lineHeight: 0.95, letterSpacing: "0.5px" }}>
          {label}
        </span>
        {sublabel && (
          <span style={{ display: "block", fontFamily: "'Micro 5', monospace", fontSize: 12, lineHeight: 1, color: hover ? "#99e4cf" : "#62a392", marginTop: 1 }}>
            {sublabel}
          </span>
        )}
      </span>
      {external && <ArrowUpRight size={12} style={{ color: hover ? "#8effde" : "#559482", flexShrink: 0 }} />}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={sharedStyle}
      >
        {inner}
      </button>
    );
  }

  return (
    <a
      href={url}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={sharedStyle}
    >
      {inner}
    </a>
  );
};

const InfoPanel = ({ onClose }) => {
  const [tab, setTab] = useState("guide");

  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      if (k === "escape" || k === "b") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [onClose]);

  const tabBtnStyle = (active) => ({
    flex: 1,
    fontFamily: "'Micro 5', monospace",
    fontSize: 17,
    letterSpacing: "0.9px",
    padding: "5px 10px",
    cursor: "pointer",
    borderRadius: "4px 4px 0 0",
    background: active ? "rgba(126, 247, 212, 0.16)" : "rgba(9, 22, 19, 0.85)",
    color: active ? "#8effde" : "#569685",
    border: `1px solid ${active ? "#7ef7d4" : "rgba(110, 214, 184, 0.24)"}`,
    borderBottom: active ? "none" : "1px solid rgba(110, 214, 184, 0.24)",
    textShadow: active ? "0 0 8px rgba(126, 247, 212, 0.45)" : "none",
  });

  return (
    <div
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(5, 8, 10, 0.78)",
        backdropFilter: "blur(3px)",
        WebkitBackdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 12,
        zIndex: 99999,
      }}
    >
      <style>{`
        .palm-scroll { scrollbar-width: thin; scrollbar-color: #46a88d #081210; }
        .palm-scroll::-webkit-scrollbar { width: 5px; }
        .palm-scroll::-webkit-scrollbar-track { background: #081210; }
        .palm-scroll::-webkit-scrollbar-thumb { background: #3b8f78; border-radius: 3px; }
      `}</style>

      {/* Molded future-retro palm-top chassis (matches handheld bezel shell) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Nomad's Land Palm-Top Field Guide and Credits"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          width: 452,
          maxWidth: "100%",
          maxHeight: "90dvh",
          display: "flex",
          flexDirection: "column",
          borderRadius: 16,
          padding: "10px 12px 12px",
          background: "linear-gradient(170deg, #dadbd0 0%, #c1c2b4 48%, #a2a495 100%)",
          border: "2px solid #2b2d29",
          boxShadow:
            "inset 0 2px 2px rgba(255,255,255,0.68), inset 0 -3px 5px rgba(0,0,0,0.28), 0 22px 54px rgba(0,0,0,0.78)",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {/* Top molded deck bar: IR comms lens, power LED, model badge & hardware eject button */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 4px 8px",
            gap: 8,
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {/* Status LED */}
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: "#58ffaa",
                border: "1px solid #1e4230",
                boxShadow: "0 0 8px rgba(88, 255, 170, 0.9)",
              }}
            />
            {/* Engraved model plate */}
            <span
              style={{
                fontFamily: "'Micro 5', monospace",
                fontSize: 15,
                letterSpacing: "1.1px",
                color: "#383a34",
                textShadow: "0 1px 0 rgba(255,255,255,0.6)",
              }}
            >
              NOMAD-PALM // MK.II
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {/* Dark IR transceiver lens pill */}
            <span
              aria-hidden="true"
              style={{
                width: 24,
                height: 7,
                borderRadius: 4,
                background: "linear-gradient(180deg, #3c1720 0%, #17080c 100%)",
                border: "1px solid rgba(0,0,0,0.35)",
                boxShadow: "inset 0 1px 1px rgba(255,120,140,0.28)",
              }}
            />
            {/* Tactile physical X close key */}
            <button
              type="button"
              aria-label="Close Palm-Top"
              onClick={onClose}
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                fontFamily: "'Micro 5', monospace",
                fontSize: 16,
                lineHeight: 1,
                width: 26,
                height: 22,
                borderRadius: 5,
                background: "linear-gradient(180deg, #c24b4b 0%, #8f2d2d 100%)",
                color: "#fff7ea",
                border: "1px solid #401414",
                boxShadow: "inset 0 1px 0 rgba(255,200,200,0.45), 0 2px 0 rgba(0,0,0,0.35)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: 0,
              }}
            >
              X
            </button>
          </div>
        </div>

        {/* Recessed dark graphite LCD bezel */}
        <div
          style={{
            background: "linear-gradient(180deg, #272b2e 0%, #191c1f 100%)",
            borderRadius: 9,
            padding: "8px 8px 9px",
            border: "2px solid #121417",
            boxShadow: "inset 0 2px 4px rgba(0,0,0,0.72), 0 1px 0 rgba(255,255,255,0.5)",
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minHeight: 0,
          }}
        >
          {/* Backlit Phosphor LCD Screen */}
          <div
            style={{
              backgroundColor: "#081412",
              backgroundImage:
                "repeating-linear-gradient(0deg, rgba(126, 247, 212, 0.03) 0px, rgba(126, 247, 212, 0.03) 1px, transparent 1px, transparent 3px), radial-gradient(ellipse 90% 65% at 50% 0%, rgba(72, 198, 162, 0.14) 0%, transparent 72%)",
              border: "2px solid #040a09",
              borderRadius: 5,
              boxShadow: "inset 0 0 18px rgba(0,0,0,0.8)",
              display: "flex",
              flexDirection: "column",
              flex: 1,
              minHeight: 0,
              overflow: "hidden",
              color: "#bdf5e4",
            }}
          >
            {/* LCD OS Header & Battery/Signal Strip */}
            <div
              style={{
                padding: "7px 10px 6px",
                borderBottom: "1px solid rgba(110, 214, 184, 0.25)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                flexShrink: 0,
              }}
            >
              <div>
                <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 22, lineHeight: 0.9, letterSpacing: "0.9px", color: "#9effe2", textShadow: "0 0 8px rgba(126, 247, 212, 0.38)" }}>
                  FIELD GUIDE
                </div>
                <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 12, color: "#5fa895", letterSpacing: "0.8px" }}>
                  SAAD IBRA · NOMAD&apos;S LAND
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: "'Micro 5', monospace", fontSize: 13, color: "#ffd275" }}>
                <span>OS v2.0</span>
                {/* Mini pixel battery glyph */}
                <span style={{ display: "inline-flex", alignItems: "center", gap: 1, border: "1px solid #66cbb0", padding: "1px 2px" }}>
                  <span style={{ width: 3, height: 6, background: "#7ef7d4" }} />
                  <span style={{ width: 3, height: 6, background: "#7ef7d4" }} />
                  <span style={{ width: 3, height: 6, background: "#7ef7d4" }} />
                </span>
              </div>
            </div>

            {/* LCD Tab Bar */}
            <div style={{ display: "flex", gap: 5, padding: "6px 10px 0", background: "rgba(4, 12, 10, 0.55)", flexShrink: 0 }}>
              <button type="button" onClick={() => setTab("guide")} style={tabBtnStyle(tab === "guide")}>
                [1] GUIDE
              </button>
              <button type="button" onClick={() => setTab("credits")} style={tabBtnStyle(tab === "credits")}>
                [2] CREDITS
              </button>
            </div>

            {/* LCD Scrollable Viewport */}
            <div
              className="palm-scroll"
              style={{
                padding: "11px 10px 10px",
                borderTop: "1px solid rgba(110, 214, 184, 0.28)",
                overflowY: "auto",
                flex: 1,
                minHeight: 0,
              }}
            >
              {tab === "guide" ? (
                <>
                  <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 14, letterSpacing: "0.9px", color: "#ffd275", marginBottom: 6 }}>
                    // INPUT MAPPING
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 13 }}>
                    {[
                      { keys: "WASD / ↑↓←→", desc: "Walk & steer", accent: "#ffd275" },
                      { keys: "SPACE / A", desc: "Interact / open", accent: "#ff9b92" },
                      { keys: "ESC / B", desc: "Close / go back", accent: "#88c9ff" },
                      { keys: "TAP / CLICK", desc: "Pathfind there", accent: "#7ef7d4" },
                    ].map((c) => (
                      <div
                        key={c.keys}
                        style={{
                          background: "rgba(12, 29, 25, 0.72)",
                          border: "1px solid rgba(110, 214, 184, 0.24)",
                          borderRadius: 4,
                          padding: "6px 8px",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-start",
                          gap: 4,
                        }}
                      >
                        <PalmKeyCap accent={c.accent}>{c.keys}</PalmKeyCap>
                        <span style={{ fontFamily: "'Micro 5', monospace", fontSize: 14, color: "#9fd6c7" }}>
                          {c.desc}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 14, letterSpacing: "0.9px", color: "#ffd275", marginBottom: 6 }}>
                    // DIRECTORY
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    <PalmAppTile label="Portfolio" sublabel="Main site" url="/" icon={<Home size={13} />} external={false} />
                    <PalmAppTile label="Gazette" sublabel="Essays & notes" url="/blogs/" icon={<Newspaper size={13} />} />
                    <PalmAppTile label="Relatrix" sublabel="3D knowledge base" url="/relatrix/" icon={<Sparkles size={13} />} />
                    <PalmAppTile label="Contact" sublabel="Send a message" url="/contact/" icon={<Mail size={13} />} />
                    <PalmAppTile label="GitHub" sublabel="@saad-ibra" url="https://github.com/saad-ibra" icon={<GitBranch size={13} />} />
                    <PalmAppTile label="LinkedIn" sublabel="Profile" url="https://linkedin.com/in/saadibrahimkhan" icon={<Briefcase size={13} />} />
                    <PalmAppTile label="Goodreads" sublabel="Reading shelf" url="https://www.goodreads.com/user/show/198640001" icon={<BookOpen size={13} />} />
                    <PalmAppTile label="Credits" sublabel="Art & licenses" icon={<ScrollText size={13} />} onClick={() => setTab("credits")} external={false} />
                  </div>
                </>
              ) : (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <span style={{ fontFamily: "'Micro 5', monospace", fontSize: 14, letterSpacing: "0.8px", color: "#8ad4c0" }}>
                      // ASSET &amp; FONT CREDITS
                    </span>
                    <a
                      href="/credits/"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontFamily: "'Micro 5', monospace",
                        fontSize: 13,
                        color: "#ffd275",
                        background: "rgba(255, 210, 117, 0.1)",
                        border: "1px solid rgba(255, 210, 117, 0.5)",
                        borderRadius: 3,
                        padding: "2px 6px",
                        textDecoration: "none",
                        whiteSpace: "nowrap",
                      }}
                    >
                      /credits/ <ArrowUpRight size={11} />
                    </a>
                  </div>

                  {ASSET_CREDITS.map((section) => (
                    <div key={section.group} style={{ marginBottom: 10 }}>
                      <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 13.5, color: "#ffd275", letterSpacing: "0.6px", marginBottom: 4 }}>
                        {section.group.toUpperCase()}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {section.items.map((item) => {
                          const licUrl = LICENSE_URLS[item.license];
                          return (
                            <div
                              key={`${item.author}-${item.title}`}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 8,
                                padding: "5px 7px",
                                background: "rgba(12, 29, 25, 0.72)",
                                border: "1px solid rgba(110, 214, 184, 0.22)",
                                borderRadius: 3,
                              }}
                            >
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 14, lineHeight: 1.05, color: "#d6fff3" }}>
                                  {item.title}
                                </div>
                                <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 12, lineHeight: 1.1, color: "#68ab99" }}>
                                  {item.author} · {item.source}
                                </div>
                              </div>
                              {licUrl ? (
                                <a
                                  href={licUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  style={{
                                    fontFamily: "'Micro 5', monospace",
                                    fontSize: 12,
                                    color: item.license === "CC0" ? "#7ef7d4" : "#ffd275",
                                    border: `1px solid ${item.license === "CC0" ? "rgba(126,247,212,0.45)" : "rgba(255,210,117,0.45)"}`,
                                    borderRadius: 2,
                                    padding: "1px 5px",
                                    textDecoration: "none",
                                    whiteSpace: "nowrap",
                                    flexShrink: 0,
                                  }}
                                >
                                  {item.license}
                                </a>
                              ) : (
                                <span style={{ fontFamily: "'Micro 5', monospace", fontSize: 12, color: "#8ad4c0", border: "1px solid rgba(110,214,184,0.3)", borderRadius: 2, padding: "1px 5px", whiteSpace: "nowrap", flexShrink: 0 }}>
                                  {item.license}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* LCD bottom prompt strip */}
            <div
              style={{
                padding: "5px 10px",
                background: "rgba(4, 12, 10, 0.72)",
                borderTop: "1px solid rgba(110, 214, 184, 0.25)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                fontFamily: "'Micro 5', monospace",
                fontSize: 12.5,
                color: "#6ab39f",
                flexShrink: 0,
              }}
            >
              <span>READY // PALM-LINK</span>
              <a
                href="/credits/"
                onClick={(e) => e.stopPropagation()}
                style={{ color: "#ffd275", textDecoration: "none", whiteSpace: "nowrap" }}
              >
                CREDITS · ESC/B CLOSE
              </a>
            </div>
          </div>
        </div>

        {/* Bottom molded hardware chin: speaker vents + function label */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 6px 0",
            flexShrink: 0,
          }}
        >
          {/* Slotted speaker grille */}
          <div aria-hidden="true" style={{ display: "flex", gap: 3 }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                style={{
                  width: 3,
                  height: 11,
                  borderRadius: 2,
                  background: "#68695f",
                  boxShadow: "inset 0 1px 1px rgba(0,0,0,0.45), 0 1px 0 rgba(255,255,255,0.4)",
                }}
              />
            ))}
          </div>

          <span
            style={{
              fontFamily: "'Micro 5', monospace",
              fontSize: 13,
              letterSpacing: "1px",
              color: "#4d4f46",
              textShadow: "0 1px 0 rgba(255,255,255,0.5)",
            }}
          >
            SAAD IBRA HANDHELD TELEMETRY
          </span>

          <button
            type="button"
            onClick={onClose}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              fontFamily: "'Micro 5', monospace",
              fontSize: 13,
              letterSpacing: "0.6px",
              padding: "2px 9px",
              borderRadius: 999,
              background: "linear-gradient(180deg, #5d6058 0%, #3d3f39 100%)",
              color: "#f2f1e8",
              border: "1px solid #242621",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.28), 0 1px 2px rgba(0,0,0,0.35)",
              cursor: "pointer",
            }}
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};

function ControlBarInner() {
  const { speedMultiplier, setSpeedMultiplier, musicPlaying, setMusicPlaying, musicMuted, setMusicMuted, isConsoleMinimized, setIsConsoleMinimized } = useGame();
  const [sfxMuted, setSfxMuted] = useState(() => getSfxMuted());
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [isDesktopLandscape, setIsDesktopLandscape] = useState(window.innerWidth > window.innerHeight && window.innerWidth >= 1024);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      setIsDesktopLandscape(window.innerWidth > window.innerHeight && window.innerWidth >= 1024);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Removed components to top-level scope

  // Per-button stagger for the diagonal A/B layout
  const stagger = isMobile ? 14 : 18;

  return (
    <div style={{
      position: isConsoleMinimized ? "absolute" : "relative",
      bottom: isConsoleMinimized ? 0 : "auto",
      left: 0,
      width: isConsoleMinimized ? "100%" : (isDesktopLandscape ? "320px" : "100%"),
      height: isConsoleMinimized ? "64px" : (isDesktopLandscape ? "100dvh" : (isMobile ? "40dvh" : "33.33dvh")),
      flexShrink: 0,
      background: isConsoleMinimized ? "rgba(208, 208, 192, 0.9)" : "#d0d0c0",
      borderTop: (isConsoleMinimized || !isDesktopLandscape) ? "4px solid #b0b0a0" : "none",
      borderLeft: (!isConsoleMinimized && isDesktopLandscape) ? "4px solid #b0b0a0" : "none",
      boxShadow: isConsoleMinimized ? "none" : "inset 0 8px 12px rgba(255,255,255,0.5)",
      display: "flex", flexDirection: "column",
      padding: isConsoleMinimized ? "0" : (isDesktopLandscape ? "48px 32px" : (isMobile ? "24px 16px" : "32px 64px")),
      boxSizing: "border-box",
      zIndex: 10000,
      overflow: "visible",
      userSelect: "none",
      WebkitUserSelect: "none",
      WebkitTouchCallout: "none",
      touchAction: "none",
      backdropFilter: isConsoleMinimized ? "blur(4px)" : "none",
    }}>
      
      {/* Info button — top-left of the entire console */}
      <div style={{ position: "absolute", top: isConsoleMinimized ? 12 : 20, right: 20, zIndex: 20 }}>
        <InfoButton onClick={() => setShowInfo(true)} />
      </div>
      <div style={{ position: "absolute", top: isConsoleMinimized ? 12 : 20, left: isConsoleMinimized ? 20 : 20, zIndex: 20 }}>
        <MinimizeButton 
          isMinimized={isConsoleMinimized} 
          onClick={() => setIsConsoleMinimized(!isConsoleMinimized)} 
        />
      </div>

      {!isConsoleMinimized && (
        <>
          {/* Decorative Speaker Lines — always bottom-right, like a real Gameboy */}
          <div style={{
            position: "absolute",
            bottom: isDesktopLandscape ? 32 : (isMobile ? 12 : 24),
            right: isDesktopLandscape ? 32 : (isMobile ? 16 : 24),
            display: "flex", gap: 6,
            transform: "rotate(-15deg)",
            pointerEvents: "none",
            zIndex: 1,
          }}>
            {[1,2,3,4,5,6].map(i => (
              <div key={i} style={{ width: 4, height: 48, background: "#a0a090", borderRadius: 2, boxShadow: "inset 1px 1px 2px rgba(0,0,0,0.3)" }} />
            ))}
          </div>

          <div style={{ 
            display: "flex", 
            flexDirection: isDesktopLandscape ? "column" : "row",
            justifyContent: isDesktopLandscape ? "space-evenly" : "space-between", 
            alignItems: "center", 
            flex: 1, position: "relative", zIndex: 10 
          }}>
        
        {/* D-PAD */}
        <div style={{ position: "relative", flexShrink: 0 }}>
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gridTemplateRows: "1fr 1fr 1fr",
            width: isMobile ? 120 : 160,
            height: isMobile ? 120 : 160,
            gridTemplateAreas: `
              ". top ."
              "left center right"
              ". bottom ."
            `,
            filter: "drop-shadow(0 6px 4px rgba(0,0,0,0.2))"
          }}>
            <DpadBtn gridArea="top" keyName="ArrowUp" />
            <DpadBtn gridArea="left" keyName="ArrowLeft" />
            <div style={{ gridArea: "center", background: "#1c1c1c" }} />
            <DpadBtn gridArea="right" keyName="ArrowRight" />
            <DpadBtn gridArea="bottom" keyName="ArrowDown" />
          </div>
        </div>

        {/* Start / Select Settings */}
        <div style={{ 
          display: "flex", gap: isMobile ? 16 : 16, 
          position: isMobile ? "absolute" : "static",
          bottom: isMobile ? -10 : "auto",
          left: isMobile ? "50%" : "auto",
          transform: isMobile ? "translateX(-50%)" : "none",
          alignSelf: isDesktopLandscape ? "center" : "flex-end", 
          paddingBottom: isDesktopLandscape ? 0 : (isMobile ? 0 : 16)
        }}>
          <PillBtn 
            label={musicMuted || !musicPlaying ? "AUDIO:OFF" : "AUDIO:ON"} 
            onClick={() => {
              const audioWasOff = musicMuted || !musicPlaying;
              musicPlaying ? setMusicMuted(!musicMuted) : setMusicPlaying(true);
              if (audioWasOff && sfxMuted) {
                 setSfxMuted(toggleSfxMuted());
              } else if (!audioWasOff && !sfxMuted) {
                 setSfxMuted(toggleSfxMuted());
              }
            }} 
            active={musicPlaying && !musicMuted}
          />
          <PillBtn 
            label={`SPD:${speedMultiplier}X`} 
            onClick={() => setSpeedMultiplier(speedMultiplier === 1 ? 1.5 : speedMultiplier === 1.5 ? 2 : 1)}
            active={speedMultiplier > 1}
          />
        </div>

        {/* A / B Buttons — each button rotated individually, no container rotation */}
        <div style={{ 
          display: "flex", gap: isMobile ? 16 : 20,
          alignSelf: isDesktopLandscape ? "center" : "center", 
          flexShrink: 0
        }}>
          <div style={{ transform: `translateY(${stagger}px) rotate(-15deg)` }}>
            <ActionBtn label="B" keyName="Escape" />
          </div>
          <div style={{ transform: `translateY(-${stagger}px) rotate(-15deg)` }}>
            <ActionBtn label="A" keyName=" " />
          </div>
        </div>
      </div>
      </>
      )}

      {/* Info Panel Overlay */}
      {showInfo && createPortal(<InfoPanel onClose={() => setShowInfo(false)} />, document.body)}
    </div>
  );
}

const ControlBar = memo(ControlBarInner);
export default ControlBar;
