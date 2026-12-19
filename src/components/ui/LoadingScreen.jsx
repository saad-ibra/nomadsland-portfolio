"use client";
import { useState, useEffect, useRef } from "react";

/* ─── AAA 16-Bit Retro CRT Loading Screen ─────────────────────────────
   Rendered on an authentic low-resolution 360x240 pixel buffer upscaled
   with CRT scanlines, phosphor softness, and tube vignette so it matches
   the warm retro feel of the game — zero AI-generated images. */

function getStatusLabel(progress, ready) {
  if (ready || progress >= 0.99) return "ENTERING VILLAGE...";
  if (progress >= 0.7) return "TUNING PIXELS...";
  if (progress >= 0.35) return "LOADING ASSETS...";
  return "WAKING ISLAND...";
}

// 4x4 Bayer matrix for authentic 16-bit SNES ordered sky dithering
const BAYER_4X4 = [
  [0,  8,  2, 10],
  [12, 4, 14,  6],
  [3, 11,  1,  9],
  [15, 7, 13,  5],
];

const SKY_BANDS = [
  [7, 10, 20],   // zenith midnight indigo
  [12, 21, 38],  // deep night slate
  [18, 36, 58],  // twilight navy
  [26, 54, 77],  // misty coastal blue
  [37, 74, 92],  // horizon sea-teal
];

const STARS = [
  { x: 38,  y: 22, phase: 0, bright: true },
  { x: 74,  y: 44, phase: 1, bright: false },
  { x: 112, y: 18, phase: 2, bright: false },
  { x: 158, y: 14, phase: 3, bright: true },
  { x: 204, y: 26, phase: 0, bright: false },
  { x: 244, y: 18, phase: 2, bright: true },
  { x: 318, y: 24, phase: 1, bright: false },
  { x: 52,  y: 68, phase: 3, bright: false },
  { x: 336, y: 58, phase: 0, bright: true },
  { x: 22,  y: 92, phase: 2, bright: false },
  { x: 304, y: 84, phase: 1, bright: false },
  { x: 96,  y: 102, phase: 3, bright: false },
];

function paintRetroVista(ctx, imgs, tick, reducedMotion) {
  const W = 360;
  const H = 240;

  // 1) Dithered 16-bit twilight sky (y: 0..150)
  const skyH = 152;
  for (let y = 0; y < skyH; y++) {
    const t = (y / skyH) * (SKY_BANDS.length - 1);
    const band = Math.min(SKY_BANDS.length - 2, Math.floor(t));
    const frac = t - band;
    const c0 = SKY_BANDS[band];
    const c1 = SKY_BANDS[band + 1];

    for (let x = 0; x < W; x++) {
      const thresh = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
      const col = frac > thresh ? c1 : c0;
      ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // 2) Twinkling pixel stars
  for (const s of STARS) {
    const pulse = reducedMotion ? 1 : (tick + s.phase) % 4;
    if (s.bright && pulse === 0) {
      ctx.fillStyle = "#fff3c4";
      ctx.fillRect(s.x, s.y - 1, 1, 3);
      ctx.fillRect(s.x - 1, s.y, 3, 1);
    } else if (pulse !== 3 || s.bright) {
      ctx.fillStyle = pulse === 1 ? "#ffd778" : "#8ea8c8";
      ctx.fillRect(s.x, s.y, 1, 1);
    }
  }

  // 3) Glowing pixel moon + circular stepped halo in upper-right sky
  const mx = 296;
  const my = 46;
  for (let dy = -15; dy <= 15; dy++) {
    for (let dx = -15; dx <= 15; dx++) {
      const dist = dx * dx + dy * dy;
      if (dist <= 30) {
        ctx.fillStyle = dist > 20 ? "#e8c474" : "#fff4cc";
        ctx.fillRect(mx + dx, my + dy, 1, 1);
      } else if (dist <= 90) {
        ctx.fillStyle = "rgba(255, 226, 148, 0.14)";
        ctx.fillRect(mx + dx, my + dy, 1, 1);
      } else if (dist <= 196 && ((dx + dy) & 1) === 0) {
        ctx.fillStyle = "rgba(255, 222, 136, 0.08)";
        ctx.fillRect(mx + dx, my + dy, 1, 1);
      }
    }
  }

  // 4) Distant jagged SNES mountain silhouette ridge
  ctx.fillStyle = "#102233";
  for (let x = 0; x < W; x++) {
    const ridge =
      138 -
      Math.round(
        Math.max(0, Math.sin(x * 0.022) * 14 + Math.cos(x * 0.055) * 7 + Math.sin(x * 0.09) * 3)
      );
    ctx.fillRect(x, ridge, 1, 154 - ridge);
  }

  // 5) Closer dark conifer island silhouette across the bay
  ctx.fillStyle = "#0a1722";
  for (let x = 0; x < W; x++) {
    const treeTop =
      146 -
      Math.round(Math.abs(Math.sin(x * 0.19)) * 7 + Math.max(0, Math.cos(x * 0.04) * 5));
    ctx.fillRect(x, treeTop, 1, 158 - treeTop);
  }

  // 6) Deep twilight bay water (y: 154..240)
  for (let y = 154; y < H; y++) {
    const depth = (y - 154) / (H - 154);
    const r = Math.round(14 - depth * 6);
    const g = Math.round(42 - depth * 18);
    const b = Math.round(62 - depth * 22);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, W, 1);
  }

  // Shimmering broken moonlight reflection across the bay waves
  const waveShift = reducedMotion ? 0 : tick % 4;
  for (let y = 160; y < H - 10; y += 3) {
    const row = Math.floor((y - 160) / 3);
    const spread = Math.round((y - 156) * 0.14);
    const jitter = ((row * 5 + waveShift * 3) % 7) - 3;
    const len = 6 + ((row * 3) % 5) + spread;
    ctx.fillStyle = y < 182 ? "rgba(255, 236, 170, 0.52)" : "rgba(220, 200, 145, 0.28)";
    if (row % 3 === 0) {
      const half = Math.max(2, Math.floor(len * 0.36));
      ctx.fillRect(mx - Math.floor(len / 2) + jitter, y, half, 1);
      ctx.fillRect(mx + Math.floor(len / 2) - half + jitter + 1, y, half - 1, 1);
    } else {
      ctx.fillRect(mx - Math.floor(len / 2) + jitter, y, len, 1);
    }
  }

  // Subtle horizontal pixel water ripples
  ctx.fillStyle = "rgba(128, 196, 224, 0.25)";
  const ripples = [
    [138, 172, 14], [218, 184, 18], [164, 198, 12],
    [250, 212, 16], [126, 222, 14], [322, 192, 12],
  ];
  for (let i = 0; i < ripples.length; i++) {
    const [rx, ry, rw] = ripples[i];
    const drift = reducedMotion ? 0 : ((tick + i) % 4) - 1;
    ctx.fillRect(rx + drift, ry, rw, 1);
  }

  // 7) Foreground grassy cliff promontory on far left (non-AI tilesets + tapered cliff face)
  const [ow, hero] = imgs;
  // Tapered organic cliff rock wall (x: 0..86, cleanly clear of the centered progress bar)
  const cliffProfile = [
    [176, 68], [180, 74], [184, 78], [189, 82],
    [196, 84], [206, 85], [218, 86], [230, 88],
  ];
  ctx.fillStyle = "#0b141c";
  for (let i = 0; i < cliffProfile.length; i++) {
    const [cy, cw] = cliffProfile[i];
    ctx.fillRect(0, cy, cw, H - cy);
  }

  // Soft grass terrace cap using overworld_zelda.png clipped to tapered headland
  if (ow) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 176);
    ctx.lineTo(64, 176);
    ctx.lineTo(74, 180);
    ctx.lineTo(78, 186);
    ctx.lineTo(76, 194);
    ctx.lineTo(0, 196);
    ctx.closePath();
    ctx.clip();
    for (let cx = 0; cx < 4; cx++) {
      ctx.drawImage(ow, 0, 0, 16, 16, cx * 24, 174, 24, 24);
    }
    ctx.fillStyle = "rgba(8, 20, 26, 0.58)";
    ctx.fillRect(0, 174, 82, 24);
    ctx.restore();
  } else {
    ctx.fillStyle = "#162d1c";
    ctx.fillRect(0, 176, 74, 18);
  }

  // Grass overhang & weathered dark stone facets along the promontory wall
  ctx.fillStyle = "#204026";
  ctx.fillRect(0, 192, 68, 3);
  ctx.fillRect(68, 191, 8, 3);
  ctx.fillStyle = "#172732";
  ctx.fillRect(6, 199, 14, 7);
  ctx.fillRect(28, 203, 18, 8);
  ctx.fillRect(54, 198, 12, 6);
  ctx.fillRect(14, 214, 20, 9);
  ctx.fillRect(46, 212, 16, 8);
  ctx.fillRect(68, 208, 10, 7);

  // Subtle dark shoreline foam right beneath the headland
  ctx.fillStyle = "rgba(130, 205, 224, 0.24)";
  ctx.fillRect(76, 234, 18, 1);
  ctx.fillRect(82, 236, 12, 1);

  // Warm radial pixel campfire / brazier glow (circular, zero sharp box corners)
  const flicker = reducedMotion ? 0 : tick % 2;
  const fx = 58;
  const fy = 180;
  const fireGlow = ctx.createRadialGradient(fx, fy, 1, fx, fy, flicker ? 32 : 35);
  fireGlow.addColorStop(0, "rgba(255, 224, 120, 0.34)");
  fireGlow.addColorStop(0.45, "rgba(255, 160, 56, 0.16)");
  fireGlow.addColorStop(1, "rgba(255, 130, 40, 0)");
  ctx.fillStyle = fireGlow;
  ctx.fillRect(fx - 36, fy - 36, 72, 72);

  // Crisp 16-bit wooden torch / iron brazier stand on the headland edge
  ctx.fillStyle = "#2b1b12";
  ctx.fillRect(fx - 2, fy + 4, 4, 10);
  ctx.fillStyle = "#4d311f";
  ctx.fillRect(fx - 3, fy + 3, 6, 3);
  // Animated pixel flame
  ctx.fillStyle = "#d9531e";
  ctx.fillRect(fx - 2, fy - 2, 5, 5);
  ctx.fillRect(fx - 1, fy - 4 - flicker, 3, 3);
  ctx.fillStyle = "#ffba38";
  ctx.fillRect(fx - 1, fy - 1, 3, 4);
  ctx.fillRect(fx, fy - 3 - flicker, 1, 2);
  ctx.fillStyle = "#fff3b0";
  ctx.fillRect(fx, fy, 1, 2);

  if (hero) {
    // Hero from hero_player.png standing left of the torch, gazing out across the bay
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(24, 189, 14, 3);
    ctx.drawImage(hero, 0, 1 * 32 + 2, 16, 28, 19, 155, 24, 42);
  }
}

export default function LoadingScreenWrapper({ ready, progress = 0, onDone }) {
  const [fadeOut, setFadeOut] = useState(false);
  const [stageScale, setStageScale] = useState(2);
  const canvasRef = useRef(null);

  const clamped = Math.max(0, Math.min(1, ready ? 1 : progress));
  const pct = Math.round(clamped * 100);
  const statusLabel = getStatusLabel(clamped, ready);

  // Scale our 360x240 pixel buffer cleanly like the main game scenes
  useEffect(() => {
    const updateScale = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const s = Math.max(1, Math.min(vw / 372, vh / 252));
      setStageScale(s);
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  // Render the low-res 360x240 pixel canvas using only classic non-AI assets
  useEffect(() => {
    let cancelled = false;
    const imgs = [null, null];
    const srcs = [
      "/assets/tilesets/overworld_zelda.png",
      "/assets/sprites/hero_player.png",
    ];
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let tick = 0;
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      paintRetroVista(ctx, imgs, tick, reducedMotion);
    };

    srcs.forEach((src, i) => {
      const img = new Image();
      img.onload = () => {
        if (!cancelled) {
          imgs[i] = img;
          draw();
        }
      };
      img.src = src;
    });

    draw();
    const id = setInterval(() => {
      tick = (tick + 1) % 16;
      draw();
    }, reducedMotion ? 900 : 280);

    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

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
        alignItems: "center",
        justifyContent: "center",
        background: "#05070d",
        opacity: fadeOut ? 0 : 1,
        transition: "opacity 0.48s ease-out",
        imageRendering: "pixelated",
        pointerEvents: fadeOut ? "none" : "auto",
        overflow: "hidden",
      }}
    >
      <style>{`
        /* Low-res chunky SNES progress meter */
        .nl-crt-progress {
          appearance: none;
          border: 0 solid;
          display: block;
          width: 100%;
          height: 8px;
          overflow: clip;
          background: #0b101b;
        }
        .nl-crt-progress::-webkit-progress-bar {
          background: transparent;
        }
        .nl-crt-progress::-webkit-progress-value {
          background:
            repeating-linear-gradient(
              90deg,
              transparent 0,
              transparent 9px,
              rgba(8, 14, 18, 0.55) 9px,
              rgba(8, 14, 18, 0.55) 10px
            ),
            linear-gradient(
              180deg,
              #ffe998 0%,
              #ffe998 25%,
              #5cd870 25%,
              #5cd870 75%,
              #2a8c46 75%,
              #2a8c46 100%
            );
          transition: inline-size 0.18s steps(12, end);
        }
        .nl-crt-progress::-moz-progress-bar {
          background:
            repeating-linear-gradient(
              90deg,
              transparent 0,
              transparent 9px,
              rgba(8, 14, 18, 0.55) 9px,
              rgba(8, 14, 18, 0.55) 10px
            ),
            linear-gradient(
              180deg,
              #ffe998 0%,
              #ffe998 25%,
              #5cd870 25%,
              #5cd870 75%,
              #2a8c46 75%,
              #2a8c46 100%
            );
        }
        @media (prefers-reduced-motion: no-preference) {
          .nl-crt-emblem {
            animation: nlCrestGlow 3.2s steps(4, end) infinite;
          }
        }
        @keyframes nlCrestGlow {
          0%, 100% { filter: drop-shadow(0 0 3px rgba(255, 208, 92, 0.35)); }
          50% { filter: drop-shadow(0 0 7px rgba(255, 218, 120, 0.65)); }
        }
      `}</style>

      {/* Scaled 360x240 CRT Game Screen Viewport — matches actual game pixel scale & blur */}
      <div
        style={{
          position: "relative",
          width: 360,
          height: 240,
          transform: `scale(${stageScale})`,
          transformOrigin: "center",
          imageRendering: "pixelated",
          border: "2px solid #1c2432",
          boxShadow: "0 0 40px rgba(0,0,0,0.9), 0 0 0 1px #090c12",
          overflow: "hidden",
          // Authentic subtle CRT phosphor blur matching low-res handheld output
          filter: "contrast(1.06) brightness(0.97) blur(0.2px)",
        }}
      >
        {/* 360x240 Twilight Archipelago Pixel Canvas */}
        <canvas
          ref={canvasRef}
          width={360}
          height={240}
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            width: 360,
            height: 240,
            display: "block",
            imageRendering: "pixelated",
          }}
        />

        {/* AAA 16-Bit Golden Title Crest in Upper Sky */}
        <div
          style={{
            position: "absolute",
            top: 24,
            left: 0,
            right: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            zIndex: 3,
            pointerEvents: "none",
          }}
        >
          {/* Pixel diamond/compass crest */}
          <svg
            className="nl-crt-emblem"
            width="13"
            height="13"
            viewBox="0 0 7 7"
            shapeRendering="crispEdges"
            aria-hidden="true"
            style={{ marginBottom: 4 }}
          >
            <rect x="3" y="0" width="1" height="7" fill="#ffd86b" />
            <rect x="0" y="3" width="7" height="1" fill="#ffd86b" />
            <rect x="2" y="2" width="3" height="3" fill="#b88424" />
            <rect x="3" y="3" width="1" height="1" fill="#fff9dc" />
          </svg>

          <div
            style={{
              fontFamily: "'Micro 5', monospace",
              fontSize: 12,
              letterSpacing: 2.5,
              color: "#e6c36c",
              textShadow: "1px 1px 0 #070a12",
              marginBottom: -2,
            }}
          >
            SAAD-IBRA&apos;S
          </div>

          <div
            style={{
              fontFamily: "'Micro 5', monospace",
              fontSize: 40,
              lineHeight: 0.9,
              letterSpacing: 2.5,
              color: "#fff4d2",
              textShadow:
                "1px 1px 0 #090c14, -1px -1px 0 #090c14, 1px -1px 0 #090c14, -1px 1px 0 #090c14, " +
                "0 2px 0 #b8801c, 0 3px 0 #7a4f0c, 0 4px 0 #2b1804, " +
                "0 0 12px rgba(255, 200, 76, 0.45)",
            }}
          >
            NOMAD&apos;S LAND
          </div>

          {/* Crisp pixel ornamental rule */}
          <div
            aria-hidden="true"
            style={{
              marginTop: 5,
              display: "flex",
              alignItems: "center",
              gap: 3,
            }}
          >
            <div style={{ width: 34, height: 1, background: "linear-gradient(to right, transparent, #c99e42)" }} />
            <div style={{ width: 3, height: 3, background: "#ffe28a" }} />
            <div style={{ width: 34, height: 1, background: "linear-gradient(to left, transparent, #c99e42)" }} />
          </div>

          <div
            style={{
              fontFamily: "'Micro 5', monospace",
              fontSize: 11,
              letterSpacing: 2,
              color: "#9db4c8",
              textShadow: "1px 1px 0 #070a12",
              marginTop: 3,
            }}
          >
            2D ADVENTURE PORTFOLIO
          </div>
        </div>

        {/* Diegetic Antique-Brass & Obsidian Loading Meter near Bottom */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 18,
            transform: "translateX(-50%)",
            width: 164,
            zIndex: 4,
          }}
        >
          <div
            style={{
              padding: 2,
              background: "#0b0f18",
              border: "2px solid #06080e",
              boxShadow: "inset 1px 1px 0 #b8923d, inset -1px -1px 0 #4a3818, 0 2px 0 rgba(0,0,0,0.65)",
            }}
          >
            <progress
              className="nl-crt-progress"
              max={1}
              value={clamped}
              aria-label="Loading Nomad's Land"
            />
          </div>
          <div
            role="status"
            aria-live="polite"
            style={{
              marginTop: 4,
              display: "flex",
              justifyContent: "space-between",
              fontFamily: "'Micro 5', monospace",
              fontSize: 11,
              letterSpacing: 1.2,
              color: "#b8c7d8",
              textShadow: "1px 1px 0 #06080e",
            }}
          >
            <span>{statusLabel}</span>
            <span style={{ color: "#ffd875" }}>{pct}%</span>
          </div>
        </div>

        {/* Heavy Authentic CRT Scanline Overlay + Phosphor Vignette */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 10,
            pointerEvents: "none",
            background:
              "repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 2px)",
            boxShadow: "inset 0 0 38px rgba(0,0,0,0.72)",
          }}
        />
      </div>
    </div>
  );
}
