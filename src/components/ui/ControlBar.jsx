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
  const [hovered, setHovered] = useState(false);
  return (
    <button
      type="button"
      aria-label="Open Field Guide and Credits"
      title="Field Guide & Credits"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setPressed(false); }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => setPressed(false)}
      style={{
        width: 28,
        height: 28,
        padding: 0,
        background: hovered
          ? "linear-gradient(180deg, #3c485e 0%, #262e3e 100%)"
          : "linear-gradient(180deg, #2d3646 0%, #1d232f 100%)",
        border: "2px solid #0e1218",
        outline: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        WebkitUserSelect: "none",
        userSelect: "none",
        WebkitTouchCallout: "none",
        WebkitTapHighlightColor: "transparent",
        boxShadow: pressed
          ? "inset 0 2px 0 #141922, 0 0 0 1px #525f76"
          : "inset 0 1px 0 #6c7c98, inset 0 -2px 0 #131820, 0 2px 0 rgba(0,0,0,0.45)",
        transform: pressed ? "translateY(1px)" : "translateY(0)",
        cursor: "pointer",
        touchAction: "none",
        transition: "transform 0.05s, background 0.12s",
        imageRendering: "pixelated",
      }}
    >
      <svg width="10" height="16" viewBox="0 0 5 8" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="2" y="0" width="2" height="2" fill="#f2cf7e" />
        <rect x="1" y="3" width="3" height="1" fill="#f5ecd6" />
        <rect x="2" y="4" width="2" height="3" fill="#f5ecd6" />
        <rect x="1" y="7" width="4" height="1" fill="#f5ecd6" />
      </svg>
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

const PixelKeyCap = ({ children, accent = "#f0cc78" }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#161c25",
      border: "1px solid #0a0d12",
      borderBottomWidth: 2,
      boxShadow: "inset 0 1px 0 #3f4b61",
      color: accent,
      fontFamily: "'Micro 5', monospace",
      fontSize: 15,
      lineHeight: 1,
      letterSpacing: "0.4px",
      padding: "3px 6px",
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </span>
);

const GuideTileLink = ({ label, sublabel, url, icon, onClick, external = true }) => {
  const [hover, setHover] = useState(false);
  const sharedStyle = {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "7px 9px",
    background: hover
      ? "linear-gradient(180deg, #2e394d 0%, #202836 100%)"
      : "linear-gradient(180deg, #222a38 0%, #171d27 100%)",
    border: `2px solid ${hover ? "#e6c373" : "#0b0e14"}`,
    boxShadow: hover
      ? "inset 0 1px 0 #5b6e8e, 0 0 10px rgba(230,195,115,0.18)"
      : "inset 0 1px 0 #3b475c, inset 0 -1px 0 #0f141c",
    color: hover ? "#fff7e4" : "#e6dfd0",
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
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#121720",
          border: "1px solid #354155",
          color: hover ? "#f2cf7e" : "#9db0cc",
          flexShrink: 0,
        }}
      >
        {icon}
      </span>
      <span style={{ minWidth: 0, flex: 1 }}>
        <span style={{ display: "block", fontFamily: "'Micro 5', monospace", fontSize: 17, lineHeight: 0.95, letterSpacing: "0.4px" }}>
          {label}
        </span>
        {sublabel && (
          <span style={{ display: "block", fontFamily: "'Micro 5', monospace", fontSize: 12, lineHeight: 1, color: "#909fb5", marginTop: 1 }}>
            {sublabel}
          </span>
        )}
      </span>
      {external && <ArrowUpRight size={12} style={{ color: hover ? "#f2cf7e" : "#677790", flexShrink: 0 }} />}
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
    fontSize: 18,
    letterSpacing: "0.8px",
    padding: "6px 10px",
    cursor: "pointer",
    background: active
      ? "linear-gradient(180deg, #323e52 0%, #242d3d 100%)"
      : "#141922",
    color: active ? "#f5d484" : "#8998ae",
    border: `2px solid ${active ? "#e6c373" : "#0b0e14"}`,
    borderBottom: active ? "none" : "2px solid #0b0e14",
    boxShadow: active ? "inset 0 1px 0 #627594" : "none",
    textShadow: active ? "1px 1px 0 #0a0d12" : "none",
  });

  return (
    <div
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(6, 8, 12, 0.78)",
        backdropFilter: "blur(3px)",
        WebkitBackdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 14,
        zIndex: 99999,
      }}
    >
      <style>{`.fg-scroll { scrollbar-width: thin; scrollbar-color: #46546d #121720; } .fg-scroll::-webkit-scrollbar { width: 6px; } .fg-scroll::-webkit-scrollbar-track { background: #121720; } .fg-scroll::-webkit-scrollbar-thumb { background: #46546d; }`}</style>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Nomad's Land Field Guide and Credits"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          width: 440,
          maxWidth: "100%",
          maxHeight: "88dvh",
          display: "flex",
          flexDirection: "column",
          background: "#1a212c",
          border: "3px solid #0b0e14",
          boxShadow: "inset 0 2px 0 #48566f, inset 0 -2px 0 #0f131a, 0 0 0 2px #2c3547, 0 18px 46px rgba(0,0,0,0.75)",
          color: "#ebe2d2",
          overflow: "hidden",
          imageRendering: "pixelated",
        }}
      >
        {/* Carved stone header */}
        <div
          style={{
            padding: "10px 14px",
            background: "linear-gradient(180deg, #2b3547 0%, #1f2735 100%)",
            borderBottom: "3px solid #0b0e14",
            boxShadow: "inset 0 1px 0 #5b6c88",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* Crisp 2x pixel adventure journal icon */}
            <div
              style={{
                width: 30,
                height: 30,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#141923",
                border: "2px solid #0b0e14",
                boxShadow: "inset 0 1px 0 #3f4d64",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
                <rect x="1" y="0" width="6" height="8" fill="#8f5932" />
                <rect x="1" y="0" width="1" height="8" fill="#593218" />
                <rect x="2" y="1" width="4" height="6" fill="#ebe2d2" />
                <rect x="3" y="2" width="2" height="1" fill="#c94b45" />
                <rect x="3" y="4" width="2" height="1" fill="#6b563c" />
                <rect x="6" y="0" width="1" height="8" fill="#e6c373" />
              </svg>
            </div>
            <div>
              <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 24, lineHeight: 0.9, letterSpacing: "0.8px", color: "#fbf2de", textShadow: "1px 1px 0 #0a0d12" }}>
                FIELD GUIDE
              </div>
              <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 13, lineHeight: 1, letterSpacing: "1px", color: "#9eb0c9", marginTop: 1 }}>
                NOMAD&apos;S LAND · SAAD IBRA
              </div>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close Field Guide"
            onClick={onClose}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              fontFamily: "'Micro 5', monospace",
              fontSize: 18,
              lineHeight: 1,
              width: 28,
              height: 28,
              background: "linear-gradient(180deg, #b53a3a 0%, #822222 100%)",
              color: "#fff4e2",
              border: "2px solid #0b0e14",
              boxShadow: "inset 0 1px 0 #e67d7d, 0 2px 0 #260a0a",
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

        {/* Tab Switcher */}
        <div style={{ display: "flex", gap: 6, padding: "8px 14px 0", background: "#141922", flexShrink: 0 }}>
          <button type="button" onClick={() => setTab("guide")} style={tabBtnStyle(tab === "guide")}>
            GUIDE
          </button>
          <button type="button" onClick={() => setTab("credits")} style={tabBtnStyle(tab === "credits")}>
            CREDITS
          </button>
        </div>

        {/* Body */}
        <div
          className="fg-scroll"
          style={{
            padding: "14px",
            background: "#171d27",
            borderTop: "2px solid #0b0e14",
            overflowY: "auto",
            flex: 1,
            minHeight: 0,
          }}
        >
          {tab === "guide" ? (
            <>
              {/* Controls section */}
              <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 15, letterSpacing: "1px", color: "#e6c373", marginBottom: 8 }}>
                CONTROLS
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7, marginBottom: 16 }}>
                {[
                  { keys: "WASD / ↑↓←→", desc: "Walk & steer", accent: "#f0cc78" },
                  { keys: "SPACE / A", desc: "Interact / open", accent: "#f59d95" },
                  { keys: "ESC / B", desc: "Close / go back", accent: "#9cc2f5" },
                  { keys: "TAP / CLICK", desc: "Pathfind there", accent: "#9de6c0" },
                ].map((c) => (
                  <div
                    key={c.keys}
                    style={{
                      background: "#11161f",
                      border: "1px solid #2b3546",
                      padding: "7px 8px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: 4,
                    }}
                  >
                    <PixelKeyCap accent={c.accent}>{c.keys}</PixelKeyCap>
                    <span style={{ fontFamily: "'Micro 5', monospace", fontSize: 14, color: "#b6c2d6", letterSpacing: "0.3px" }}>
                      {c.desc}
                    </span>
                  </div>
                ))}
              </div>

              {/* Destinations */}
              <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 15, letterSpacing: "1px", color: "#e6c373", marginBottom: 8 }}>
                PLACES &amp; LINKS
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                <GuideTileLink label="Portfolio" sublabel="Main site" url="/" icon={<Home size={13} />} external={false} />
                <GuideTileLink label="Gazette" sublabel="Essays & notes" url="/blogs/" icon={<Newspaper size={13} />} />
                <GuideTileLink label="Relatrix" sublabel="3D knowledge base" url="/relatrix/" icon={<Sparkles size={13} />} />
                <GuideTileLink label="Contact" sublabel="Send a message" url="/contact/" icon={<Mail size={13} />} />
                <GuideTileLink label="GitHub" sublabel="@saad-ibra" url="https://github.com/saad-ibra" icon={<GitBranch size={13} />} />
                <GuideTileLink label="LinkedIn" sublabel="Profile" url="https://linkedin.com/in/saadibrahimkhan" icon={<Briefcase size={13} />} />
                <GuideTileLink label="Goodreads" sublabel="Reading shelf" url="https://www.goodreads.com/user/show/198640001" icon={<BookOpen size={13} />} />
                <GuideTileLink label="Credits" sublabel="Art & licenses" icon={<ScrollText size={13} />} onClick={() => setTab("credits")} external={false} />
              </div>
            </>
          ) : (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <span style={{ fontFamily: "'Micro 5', monospace", fontSize: 15, letterSpacing: "0.8px", color: "#b8c4d6" }}>
                  ASSET &amp; FONT ATTRIBUTIONS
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
                    fontSize: 14,
                    color: "#f5d484",
                    background: "#352618",
                    border: "1px solid #d4a652",
                    padding: "2px 7px",
                    textDecoration: "none",
                    whiteSpace: "nowrap",
                  }}
                >
                  /credits/ <ArrowUpRight size={11} />
                </a>
              </div>

              {ASSET_CREDITS.map((section) => (
                <div key={section.group} style={{ marginBottom: 12 }}>
                  <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 14, color: "#e6c373", letterSpacing: "0.6px", marginBottom: 5 }}>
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
                            padding: "5px 8px",
                            background: "#11161f",
                            border: "1px solid #263040",
                          }}
                        >
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 14, lineHeight: 1.05, color: "#f0e7d4" }}>
                              {item.title}
                            </div>
                            <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 12, lineHeight: 1.1, color: "#8e9eb5" }}>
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
                                color: item.license === "CC0" ? "#9be8c2" : "#f2cf7e",
                                border: `1px solid ${item.license === "CC0" ? "rgba(155,232,194,0.4)" : "rgba(242,207,126,0.4)"}`,
                                padding: "1px 5px",
                                textDecoration: "none",
                                whiteSpace: "nowrap",
                                flexShrink: 0,
                              }}
                            >
                              {item.license}
                            </a>
                          ) : (
                            <span style={{ fontFamily: "'Micro 5', monospace", fontSize: 12, color: "#9eb0c9", border: "1px solid #354155", padding: "1px 5px", whiteSpace: "nowrap", flexShrink: 0 }}>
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

        {/* Stone footer bar */}
        <div
          style={{
            padding: "7px 14px",
            background: "#11161f",
            borderTop: "2px solid #0b0e14",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            fontFamily: "'Micro 5', monospace",
            fontSize: 13,
            color: "#8e9db5",
            flexShrink: 0,
          }}
        >
          <span>SELF-HOSTED FONTS · NO COOKIES</span>
          <a
            href="/credits/"
            onClick={(e) => e.stopPropagation()}
            style={{ color: "#e6c373", textDecoration: "none", whiteSpace: "nowrap" }}
          >
            CREDITS · ESC/B
          </a>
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
