"use client";
import { useState, useEffect, useRef } from "react";
import { rpgFrameStyle, StoneCornerBolts } from "./DialogueBox";

/* ─── Game-Matched Zelda Overworld Loading Screen ─────────────────────
   Uses Nomad's Land's actual tilesets, cottage, trees, mini dock, sailboat,
   hero sprite, and carved stone slab UI so loading feels like stepping
   straight onto the island. Driven by real asset preload progress. */

function SafeSprite({ src, style, alt = "" }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <img
      src={src}
      alt={alt}
      aria-hidden={alt === "" ? "true" : undefined}
      draggable={false}
      onLoad={() => setLoaded(true)}
      ref={(el) => {
        if (el && el.complete && el.naturalWidth > 0 && !loaded) {
          setLoaded(true);
        }
      }}
      style={{
        imageRendering: "pixelated",
        pointerEvents: "none",
        userSelect: "none",
        opacity: loaded ? 1 : 0,
        transition: "opacity 0.18s ease-out",
        ...style,
      }}
    />
  );
}

function HeroSpriteFrame({ direction = "right" }) {
  const [loaded, setLoaded] = useState(false);
  const row = direction === "down" ? 0 : direction === "right" ? 1 : direction === "up" ? 2 : 3;

  useEffect(() => {
    const img = new Image();
    img.src = "/assets/sprites/hero_player.png";
    if (img.complete && img.naturalWidth > 0) {
      setLoaded(true);
      return;
    }
    img.onload = () => setLoaded(true);
  }, []);

  return (
    <div
      aria-hidden="true"
      style={{
        width: 32,
        height: 56,
        backgroundImage: "url(/assets/sprites/hero_player.png)",
        backgroundPosition: `0px -${(row * 32 + 2) * 2}px`,
        backgroundSize: `${272 * 2}px ${256 * 2}px`,
        backgroundRepeat: "no-repeat",
        imageRendering: "pixelated",
        opacity: loaded ? 1 : 0,
        transition: "opacity 0.18s ease-out",
        pointerEvents: "none",
      }}
    />
  );
}

/**
 * Renders a crisp miniature island strip directly from the game's actual
 * puny_overworld.png, nature_props.png, and overworld_zelda.png tilesets
 * with the same palette grading used in useTerrainCanvas.js.
 */
function IslandDioramaCanvas() {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const sources = [
      "/assets/tilesets/puny_overworld.png",
      "/assets/tilesets/nature_props.png",
      "/assets/tilesets/overworld_zelda.png",
    ];
    const loadImg = (src) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    Promise.all(sources.map(loadImg))
      .then(([po, np, ow]) => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const W = 256;
        const H = 128;
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = false;

        // 8x4 tile mini island grid (each tile 32x32, grass island spans cols 0..6, rows 1..2)
        // Row 0: clear sky/sea above; Row 1..2: lush island top; Row 3: shallow cliff shoreline
        const blit16 = (img, sx16, sy16, dx, dy) => {
          ctx.drawImage(img, sx16 * 16, sy16 * 16, 16, 16, dx, dy, 32, 32);
        };
        const blit8 = (img, sx16, sy16, qx, qy, dx, dy) => {
          ctx.drawImage(img, sx16 * 16 + qx * 8, sy16 * 16 + qy * 8, 8, 8, dx, dy, 16, 16);
        };

        // 1) Grass plateau (clean silhouette, zero rectangular water boxes around edges)
        const isLandCell = (r, c) => r >= 1 && r <= 2 && c >= 0 && c <= 6 && !(r === 1 && c === 0);

        // 2) Sunlit grass plateau (with subtle grass tile variants matching VillageScene)
        const grassMap = [
          [0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2],
        ];
        for (let r = 1; r <= 2; r++) {
          for (let c = 0; c <= 6; c++) {
            if (!isLandCell(r, c)) continue;
            const [gx, gy] = grassMap[(r * 5 + c * 3) % grassMap.length];
            blit16(po, gx, gy, c * 32, r * 32);
          }
        }

        // 3) Rounded sandstone trail running from the cottage door (col 4, row 2) straight onto the east dock
        for (let c = 3; c <= 6; c++) {
          const r = 2;
          for (let qy = 0; qy < 2; qy++) {
            for (let qx = 0; qx < 2; qx++) {
              const dr = qy === 0 ? -1 : 1;
              const dc = qx === 0 ? -1 : 1;
              const v = c === 4 && dr === -1;
              const hz = (c + dc >= 3 && c + dc <= 7);
              let sx = 8;
              let sy = 1;
              if (v && hz) { sx = 8; sy = 1; }
              else if (!v && !hz) { sx = qx === 0 ? 4 : 6; sy = qy === 0 ? 0 : 2; }
              else if (!v && hz) { sx = 5; sy = qy === 0 ? 0 : 2; }
              else { sx = qx === 0 ? 4 : 6; sy = 1; }
              blit8(po, sx, sy, qx, qy, c * 32 + qx * 16, r * 32 + qy * 16);
            }
          }
        }

        // 4) Handcrafted cliff face along the south rim of the island (trimmed cleanly to stone base)
        for (let c = 0; c <= 6; c++) {
          const cc = c === 0 ? 0 : c === 6 ? 2 : 1;
          blit16(po, cc, 6, c * 32, 3 * 32 - 8);
        }
        // Trim outer cliff base corners cleanly + subtle ocean foam crest right along the stone bottom
        ctx.clearRect(0, 116, W, 12);
        ctx.clearRect(0, 32, 2, 2);
        ctx.clearRect(30, 32, 2, 2);
        ctx.clearRect(222, 32, 2, 2);
        ctx.fillStyle = "rgba(158, 242, 255, 0.72)";
        ctx.fillRect(6, 116, 212, 2);
        ctx.fillStyle = "rgba(90, 212, 238, 0.45)";
        ctx.fillRect(14, 118, 196, 2);

        // 5) Crisp pixel wildflowers on the meadow grass
        ctx.drawImage(np, 128, 32, 16, 16, 18, 72, 16, 16);
        ctx.drawImage(np, 112, 16, 16, 16, 174, 42, 16, 16);
        ctx.drawImage(np, 128, 32, 16, 16, 68, 74, 16, 16);

        // 6) Palette-grade to match VillageScene's lush emerald grass, azure shore & golden path
        const img = ctx.getImageData(0, 0, W, H);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const pr = d[i], pg = d[i + 1], pb = d[i + 2];
          if (pb > pr + 25 && pg > pr + 15) {
            d[i] = Math.min(255, Math.round(pr * 0.9 + 14));
            d[i + 1] = Math.min(255, Math.round(pg * 0.92 + 12));
            d[i + 2] = Math.min(255, Math.round(pb * 1.06 + 18));
          } else if (pg > pr + 18 && pg > pb + 20) {
            d[i] = Math.max(0, Math.round(pr * 0.86));
            d[i + 1] = Math.min(255, Math.round(pg * 1.05 + 6));
            d[i + 2] = Math.min(255, Math.round(pb * 0.92 + 10));
          } else if (pr > pb + 28 && pr >= pg - 10) {
            d[i] = Math.min(255, Math.round(pr * 1.06 + 4));
            d[i + 1] = Math.min(255, Math.round(pg * 1.01 + 2));
            d[i + 2] = Math.max(0, Math.round(pb * 0.92));
          }
        }
        ctx.putImageData(img, 0, 0);

        // 7) Subtle merged canopy shadow + Nomadshome cottage shadow
        ctx.save();
        ctx.fillStyle = "rgba(8, 30, 14, 0.24)";
        ctx.beginPath();
        ctx.ellipse(54, 62, 34, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(134, 64, 34, 9, 0, 0, Math.PI * 2);
        ctx.ellipse(196, 62, 20, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 8) Cozy Nomadshome cottage nestled cleanly on the emerald plateau (exact 80x80 native sprite)
        ctx.drawImage(ow, 6 * 16, 0, 5 * 16, 5 * 16, 94, -4, 80, 80);

        setReady(true);
      })
      .catch(() => {
        // Fallback silently; surrounding stone plaque & ocean backdrop remain complete
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        left: 0,
        bottom: 2,
        width: 256,
        height: 128,
        imageRendering: "pixelated",
        opacity: ready ? 1 : 0,
        transition: "opacity 0.2s ease-out",
        pointerEvents: "none",
      }}
    />
  );
}

function getStatusLabel(progress, ready) {
  if (ready || progress >= 0.99) return "WELCOME ASHORE!";
  if (progress >= 0.7) return "LIGHTING THE LANTERNS...";
  if (progress >= 0.35) return "HOISTING THE SAILS...";
  return "CHARTING THE ISLAND...";
}

function PixelSparkle({ size = 10, color = "#ffd766", style, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 5 5"
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ display: "block", pointerEvents: "none", ...style }}
    >
      <rect x="2" y="0" width="1" height="5" fill={color} />
      <rect x="0" y="2" width="5" height="1" fill={color} />
      <rect x="2" y="2" width="1" height="1" fill="#fff8dc" />
    </svg>
  );
}

const WAVE_DASHES = [
  { left: "6%",  top: "14%", w: 18, dur: "7.5s", delay: "0s" },
  { left: "78%", top: "18%", w: 14, dur: "8.5s", delay: "-2s" },
  { left: "18%", top: "38%", w: 16, dur: "9s",   delay: "-4s" },
  { left: "86%", top: "44%", w: 20, dur: "7s",   delay: "-1s" },
  { left: "10%", top: "74%", w: 22, dur: "8s",   delay: "-3s" },
  { left: "64%", top: "82%", w: 16, dur: "7.8s", delay: "-5s" },
  { left: "34%", top: "90%", w: 18, dur: "9.2s", delay: "-1.5s" },
  { left: "48%", top: "10%", w: 12, dur: "8.2s", delay: "-3.5s" },
  { left: "74%", top: "64%", w: 14, dur: "8.8s", delay: "-2.5s" },
  { left: "22%", top: "60%", w: 12, dur: "7.2s", delay: "-0.8s" },
];

export default function LoadingScreenWrapper({ ready, progress = 0, onDone }) {
  const [fadeOut, setFadeOut] = useState(false);
  const clamped = Math.max(0, Math.min(1, ready ? 1 : progress));
  const pct = Math.round(clamped * 100);
  const statusLabel = getStatusLabel(clamped, ready);

  useEffect(() => {
    if (ready && !fadeOut) {
      const t = setTimeout(() => setFadeOut(true), 280);
      return () => clearTimeout(t);
    }
  }, [ready, fadeOut]);

  useEffect(() => {
    if (fadeOut) {
      const t = setTimeout(() => onDone?.(), 480);
      return () => clearTimeout(t);
    }
  }, [fadeOut, onDone]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px 14px",
        background: "linear-gradient(180deg, #0a4e72 0%, #1078a6 46%, #168ec0 76%, #0c567a 100%)",
        opacity: fadeOut ? 0 : 1,
        transition: "opacity 0.48s ease-out",
        imageRendering: "pixelated",
        pointerEvents: fadeOut ? "none" : "auto",
        overflow: "hidden",
      }}
    >
      <style>{`
        .nl-load-wave {
          opacity: 0.42;
        }
        .nl-load-boat {
          transform-origin: center bottom;
        }
        .nl-load-sparkle {
          opacity: 0.85;
        }
        .nl-load-wake {
          opacity: 0.65;
        }
        @media (prefers-reduced-motion: no-preference) {
          .nl-load-wave {
            animation: nlWaveDrift linear infinite;
          }
          .nl-load-boat {
            animation: nlBoatRock 2.4s ease-in-out infinite;
          }
          .nl-load-sparkle {
            animation: nlSparklePulse 2.6s steps(2, end) infinite;
          }
          .nl-load-wake {
            animation: nlWakePulse 1.6s steps(2, end) infinite;
          }
          .nl-load-status-dot {
            animation: nlDotBlink 1s steps(1, end) infinite;
          }
        }
        @keyframes nlWaveDrift {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(18px); }
        }
        @keyframes nlBoatRock {
          0%, 100% { transform: translateY(0px) rotate(-1.6deg); }
          50% { transform: translateY(-3px) rotate(1.6deg); }
        }
        @keyframes nlSparklePulse {
          0%, 100% { opacity: 0.45; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.15); }
        }
        @keyframes nlWakePulse {
          0%, 100% { opacity: 0.35; transform: scaleX(0.92); }
          50% { opacity: 0.85; transform: scaleX(1.08); }
        }
        @keyframes nlDotBlink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }

        /* Semantic native <progress> styled as a crisp pixel-stepped Zelda meter */
        .nl-load-progress {
          appearance: none;
          border: 0 solid;
          display: block;
          width: 100%;
          height: 16px;
          overflow: clip;
          background: #1b2029;
          box-shadow: inset 2px 2px 0 #101319, inset -2px -2px 0 #313846;
        }
        .nl-load-progress::-webkit-progress-bar {
          background: transparent;
        }
        .nl-load-progress::-webkit-progress-value {
          background:
            repeating-linear-gradient(
              90deg,
              transparent 0,
              transparent 16px,
              rgba(16, 36, 14, 0.35) 16px,
              rgba(16, 36, 14, 0.35) 18px
            ),
            linear-gradient(
              180deg,
              #a9e86e 0%,
              #a9e86e 22%,
              #66b842 22%,
              #66b842 74%,
              #40842a 74%,
              #40842a 100%
            );
          transition: inline-size 0.22s ease-out;
        }
        .nl-load-progress::-moz-progress-bar {
          background:
            repeating-linear-gradient(
              90deg,
              transparent 0,
              transparent 16px,
              rgba(16, 36, 14, 0.35) 16px,
              rgba(16, 36, 14, 0.35) 18px
            ),
            linear-gradient(
              180deg,
              #a9e86e 0%,
              #a9e86e 22%,
              #66b842 22%,
              #66b842 74%,
              #40842a 74%,
              #40842a 100%
            );
        }
      `}</style>

      {/* Sunlit ocean glow & deep coastal vignette */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(124, 224, 255, 0.26) 0%, rgba(14, 80, 118, 0.12) 48%, rgba(4, 24, 40, 0.65) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Pixel water-ripple crests matching VillageScene ocean */}
      {WAVE_DASHES.map((w, i) => (
        <div
          key={i}
          className="nl-load-wave"
          aria-hidden="true"
          style={{
            position: "absolute",
            left: w.left,
            top: w.top,
            width: w.w,
            height: 4,
            pointerEvents: "none",
            animationDuration: w.dur,
            animationDelay: w.delay,
          }}
        >
          <div style={{ width: w.w, height: 2, background: "#a7ecff" }} />
          <div style={{ width: Math.max(6, w.w - 8), height: 2, marginLeft: 4, background: "#5ac6ea" }} />
        </div>
      ))}

      {/* Subtle retro scanlines matching live viewport */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          background:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.055), rgba(0,0,0,0.055) 1px, transparent 1px, transparent 2px)",
          pointerEvents: "none",
        }}
      />

      {/* ═══ CENTERED ISLAND DIORAMA + CARVED STONE TITLE & METER ═══ */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: "min(368px, 94vw)",
        }}
      >
        {/* ── Real-Tileset Island Diorama floating cleanly above the title slab ── */}
        <div
          aria-hidden="true"
          style={{
            position: "relative",
            width: 356,
            height: 146,
            maxWidth: "100%",
            marginBottom: 18,
            pointerEvents: "none",
          }}
        >
          {/* Real puny_overworld + nature_props + overworld_zelda island canvas */}
          <IslandDioramaCanvas />

          {/* Real village trees flanking Nomadshome cottage */}
          <SafeSprite
            src="/assets/village/tree_pine.png"
            style={{ position: "absolute", left: 10, bottom: 60, width: 48, height: 64, zIndex: 2 }}
          />
          <SafeSprite
            src="/assets/village/tree_oak.png"
            style={{ position: "absolute", left: 46, bottom: 54, width: 56, height: 64, zIndex: 3 }}
          />
          <SafeSprite
            src="/assets/village/tree_autumn.png"
            style={{ position: "absolute", left: 170, bottom: 62, width: 56, height: 64, zIndex: 2 }}
          />

          {/* Shadow & real oak mini dock extending east off the sandstone path */}
          <div
            style={{
              position: "absolute",
              left: 222,
              bottom: 32,
              width: 40,
              height: 16,
              background: "rgba(4, 28, 46, 0.3)",
              zIndex: 1,
            }}
          />
          <SafeSprite
            src="/assets/village/mini_dock_r.png"
            style={{ position: "absolute", left: 222, bottom: 34, width: 44, height: 40, zIndex: 4 }}
          />

          {/* Sailboat with seated hero bobbing smoothly off the dock & gliding east with progress */}
          <div
            style={{
              position: "absolute",
              left: 264,
              bottom: 22,
              width: 64,
              height: 64,
              zIndex: 5,
              transform: `translate3d(${Math.round(clamped * 18)}px, 0, 0)`,
              transition: "transform 0.3s ease-out",
            }}
          >
            <div
              className="nl-load-wake"
              style={{
                position: "absolute",
                left: -10,
                bottom: 5,
                width: 20,
                height: 6,
              }}
            >
              <div style={{ width: 16, height: 2, background: "#dcf8ff" }} />
              <div style={{ width: 10, height: 2, marginTop: 2, marginLeft: 3, background: "#82daf6" }} />
            </div>
            <div
              className="nl-load-boat"
              style={{
                position: "relative",
                width: 64,
                height: 64,
              }}
            >
              <SafeSprite
                src="/assets/village/ship_side.png"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: 64,
                  height: 64,
                  transform: "scaleX(-1)",
                  zIndex: 1,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: 22,
                  top: -6,
                  width: 32,
                  height: 60,
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  zIndex: 2,
                }}
              >
                <HeroSpriteFrame direction="right" />
              </div>
              <SafeSprite
                src="/assets/village/ship_side_front.png"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: 64,
                  height: 64,
                  transform: "scaleX(-1)",
                  zIndex: 3,
                }}
              />
            </div>
          </div>

          {/* Crisp pixel sparkles */}
          <PixelSparkle size={10} color="#ffd766" style={{ position: "absolute", left: 6, top: 18 }} className="nl-load-sparkle" />
          <PixelSparkle size={8} color="#fff2b8" style={{ position: "absolute", right: 24, top: 12, animationDelay: "-1.2s" }} className="nl-load-sparkle" />
        </div>

        {/* ── Carved Granite Stone Slab Title Plaque (matching DialogueBox.jsx) ── */}
        <div
          style={{
            position: "relative",
            width: "100%",
            padding: "18px 20px 18px",
            textAlign: "center",
            ...rpgFrameStyle("slab"),
            zIndex: 6,
          }}
        >
          <StoneCornerBolts />

          {/* Top engraved nameplate */}
          <div
            style={{
              position: "absolute",
              top: -15,
              left: "50%",
              transform: "translateX(-50%)",
              background: "#2c313a",
              border: "2px solid #14161b",
              boxShadow: "inset 1px 1px 0 #8f98a8, inset -1px -1px 0 #1b1e24, 0 2px 0 #090a0d",
              padding: "2px 12px",
              fontFamily: "'Micro 5', monospace",
              fontSize: 16,
              letterSpacing: 2,
              color: "#ffe49c",
              whiteSpace: "nowrap",
              textShadow: "1px 1px 0 #14161b",
            }}
          >
            SAAD-IBRA&apos;S
          </div>

          {/* Extruded pixel title */}
          <div
            style={{
              fontFamily: "'Micro 5', monospace",
              fontSize: 52,
              lineHeight: 0.94,
              letterSpacing: 3,
              color: "#fff8e6",
              textShadow:
                "2px 2px 0 #14161b, -1px -1px 0 #14161b, 1px -1px 0 #14161b, -1px 1px 0 #14161b, " +
                "0 3px 0 #9a7020, 0 4px 0 #6e4e14, 0 5px 0 #3f2c0a",
              marginTop: 4,
            }}
          >
            NOMAD&apos;S LAND
          </div>

          {/* Engraved subtitle */}
          <div
            style={{
              fontFamily: "'Micro 5', monospace",
              fontSize: 16,
              letterSpacing: 2.2,
              color: "#c8d0dc",
              textShadow: "1px 1px 0 #181b22",
              marginTop: 6,
            }}
          >
            2D ISLAND PORTFOLIO
          </div>

          {/* Semantic native <progress> bar recessed in a dark carved trough */}
          <div
            style={{
              marginTop: 14,
              padding: 3,
              background: "#262b33",
              border: "2px solid #14161b",
              boxShadow: "inset 1px 1px 0 #14161b, 0 2px 0 rgba(0,0,0,0.4)",
            }}
          >
            <progress
              className="nl-load-progress"
              max={1}
              value={clamped}
              aria-label="Loading Nomad's Land"
            />
          </div>

          {/* Polite status line + percent readout */}
          <div
            role="status"
            aria-live="polite"
            style={{
              marginTop: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontFamily: "'Micro 5', monospace",
              fontSize: 17,
              letterSpacing: 1.4,
              color: "#f3efe4",
              textShadow: "1px 1px 0 #171a20",
            }}
          >
            <span>
              {statusLabel}
              {!ready && (
                <span className="nl-load-status-dot" aria-hidden="true" style={{ marginLeft: 3, color: "#a9e86e" }}>
                  ▮
                </span>
              )}
            </span>
            <span style={{ color: "#f6e09a" }}>{pct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
