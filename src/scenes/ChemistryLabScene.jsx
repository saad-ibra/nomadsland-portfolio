"use client";
import React, { useState, useEffect, useRef, memo, useMemo, useCallback } from "react";
import { useGame } from '../context/GameContext.jsx';
import { useSmoothPixelGrid } from '../hooks/useSmoothPixelGrid.js';
import { useViewport } from '../hooks/useViewport.js';
import { getSharedAudioCtx } from '../engine/sfx.js';
import { getPrefetchedGithub } from '../engine/assetLoader.js';
import { fetchLiveGithubData } from '../services/githubTelemetry.js';
import { Terminal, ScrollText, Lock, Hexagon, Star } from "lucide-react";
import { TILE } from '../engine/constants';
import { useTapToMove, TapMarker } from '../hooks/useTapToMove.jsx';
import RelatrixTerminal from '../components/RelatrixTerminal.jsx';
import RelatrixModal from '../components/RelatrixModal.jsx';
import { usePlayerMovement } from '../hooks/usePlayerMovement';
import { playTileStep } from '../engine/sfx';
import PlayerSprite from '../components/sprites/PlayerSprite';
import ControlBar from '../components/ui/ControlBar';
import ExitDoor from '../components/sprites/ExitDoor';
import SaadSprite from '../components/sprites/SaadSprite';
import PixelSprite from '../components/sprites/PixelSprite';
import InteriorTilemapCanvas, { paintZeldaWall } from '../components/ui/InteriorTilemapCanvas';
import DialogueBox, { rpgFrameStyle, SceneNavButtons } from '../components/ui/DialogueBox';
import { SHEETS } from '../engine/spriteAtlas';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return <div style={{ color: "red", padding: 20, background: "black", position: "absolute", inset: 0, zIndex: 9999 }}>
        <h2>Lab Crashed!</h2>
        <pre style={{ fontSize: 20, whiteSpace: "pre-wrap" }}>{this.state.error?.toString()}</pre>
        <button onClick={() => window.location.reload()} style={{ padding: 10, marginTop: 20 }}>Reload</button>
      </div>;
    }
    return this.props.children;
  }
}


// ============================================================
//  DYNAMIC LAB LAYOUT GENERATOR
//  Creates an L-shaped room that grows with your repo count.
//  Public repos line the top wall; private vault hangs off bottom-right.
// ============================================================
function generateLabLayout(publicRepos, privateRepos) {
  const pubCount = publicRepos.length;
  const privCount = privateRepos.length;

  // Public wing width reserves clear space for ExitDoor corridor + Chalkboard + workbenches
  const pubWidth = Math.max(20, pubCount * 2 + 16);
  const pubHeight = 7; // rows 0–6; row 0 void, row 1 wall, rows 2–6 floor

  // Private vault: vertical wing attached at bottom-right
  const privHeight = privCount > 0 ? Math.max(6, privCount * 2 + 4) : 0;
  const privWidth  = privCount > 0 ? 7 : 0;
  const privStartCol = pubWidth - privWidth - 1;

  const totalCols = pubWidth;
  const totalRows = pubHeight + privHeight;

  // Build tile map (all void by default)
  const map = Array.from({ length: totalRows }, () => Array(totalCols).fill(0));

  // === PUBLIC WING ===
  for (let c = 1; c < pubWidth - 1; c++) map[1][c] = 2; // top wall
  for (let r = 2; r <= 6; r++)
    for (let c = 1; c < pubWidth - 1; c++) map[r][c] = 1;
  // Rubber safety mat strip in the middle rows
  for (let r = 4; r <= 5; r++)
    for (let c = 3; c < pubWidth - 3; c++)
      if (map[r][c] === 1) map[r][c] = 3;

  // === PRIVATE VAULT (L-shape extension) ===
  // Seamlessly connects to public wing at row 6
  if (privCount > 0) {
    for (let r = 6; r < totalRows - 1; r++)
      for (let c = privStartCol; c < totalCols - 1; c++)
        if (map[r][c] === 0) map[r][c] = 1;
  }

  // Reserve central ExitDoor bay (startCol ± 2) and Chalkboard bay (chalkCol ± 1) clear of terminals
  const startCol = Math.floor(pubWidth / 2);
  const chalkCol = Math.max(2, pubWidth - 4);
  const stations = [{
    id: "chalkboard", col: chalkCol, row: 1,
    label: "GitHub Profile", line: "github.com/saad-ibra",
    isPrivate: false, repoData: null,
  }];

  stations.push({
    id: "relatrix", col: 1, row: 5,
    label: "Relatrix Protocol", line: "Initialize Gray Matter",
    isPrivate: false, repoData: null,
  });

  const pubCols = [];
  for (let c = 2; c < pubWidth - 2; c += 2) {
    if (Math.abs(c - startCol) <= 2) continue;
    if (Math.abs(c - chalkCol) <= 1) continue;
    pubCols.push(c);
  }

  publicRepos.slice(0, pubCols.length).forEach((repo, i) => {
    stations.push({
      id: `pub-${i}`, col: pubCols[i], row: 2,
      label: repo.name,
      line: repo.description || repo.name,
      isPrivate: false, repoData: repo,
    });
  });

  // Private terminals along right wall of vault
  privateRepos.forEach((repo, i) => {
    const col = totalCols - 2;
    const row = pubHeight + 1 + i * 2;
    if (row < totalRows - 2) {
      stations.push({
        id: `priv-${i}`, col, row,
        label: repo.name,
        line: `CLASSIFIED: ${repo.name}`,
        isPrivate: true, repoData: repo,
      });
    }
  });

  const stationTiles = new Set(stations.map(s => `${s.col},${s.row}`));
  const startPos = { col: startCol, row: 4 };

  return { map, totalCols, totalRows, stations, stationTiles, startPos, chalkCol };
}

function isLayoutWalkable(layout, col, row) {
  if (row < 0 || row >= layout.totalRows || col < 0 || col >= layout.totalCols) return false;
  const t = layout.map[row][col];
  return t === 1 || t === 3;
}
function canLayoutWalk(layout, col, row) {
  if (layout.stationTiles.has(`${col},${row}`)) return false;
  return isLayoutWalkable(layout, col, row);
}

// ============================================================
//  CHALKBOARD — Handcrafted oak-framed workshop slate board
// ============================================================
function Chalkboard({ stats, isNear, chalkCol, onClick }) {
  const [hovered, setHovered] = useState(false);
  const active = isNear || hovered;
  const boardW = 4 * TILE;
  const left = chalkCol * TILE - boardW / 2 + TILE / 2;
  return (
    <ErrorBoundary>
      <div
        onClick={onClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          position: "absolute",
          left,
          top: TILE - 4,
          width: boardW,
          height: 44,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 15,
          cursor: "pointer",
          filter: active
            ? "brightness(1.12) drop-shadow(0 0 8px rgba(107,232,196,0.55))"
            : "drop-shadow(0 3px 0 rgba(0,0,0,0.5))",
        }}
      >
        <div
          style={{
            position: "relative",
            width: 110,
            height: 40,
            background: "linear-gradient(180deg, #1a2d28 0%, #13211d 100%)",
            border: "4px solid #5c381f",
            boxShadow: `inset 0 0 0 1px ${active ? "#7ff2d0" : "#2f574b"}, inset 0 2px 6px rgba(0,0,0,0.55), 0 0 0 2px #1a0f09`,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "2px 6px",
            fontFamily: "'Micro 5', monospace",
            color: "#e6f5ee",
            boxSizing: "border-box",
          }}
        >
          <div style={{ fontSize: 10, textAlign: "center", letterSpacing: "0.5px", color: "#f6e5b8", borderBottom: "1px dashed rgba(230,245,238,0.28)", paddingBottom: 1, marginBottom: 2 }}>
            GITHUB LOG
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5 }}>
            <span style={{ color: "#7ff2d0" }}>PUB {stats.public}</span>
            <span style={{ color: "#ff9b9b" }}>PRIV {stats.private}</span>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}

// ============================================================
//  CHALKBOARD MODAL — Upgraded Interactive Workshop GitHub Board
// ============================================================
const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const BOARD_TABS = ['MONTHS', 'HEATMAP', 'RECENT'];

function heatCellColor(count) {
  if (count <= 0) return 'rgba(235, 226, 210, 0.08)';
  if (count <= 2) return 'rgba(107, 232, 196, 0.34)';
  if (count <= 5) return 'rgba(107, 232, 196, 0.58)';
  if (count <= 9) return '#52d6b0';
  return '#a8ffe6';
}

function ChalkboardModal({ commitStats, githubData, stats, onClose }) {
  const years = commitStats?.years || [];
  const [tabIdx, setTabIdx] = useState(0);
  const [yearIdx, setYearIdx] = useState(0);
  const activeTab = BOARD_TABS[tabIdx];
  const activeYear = years[yearIdx] || null;
  const maxMonth = commitStats?.maxMonth;
  const calendarWeeks = githubData?.calendarWeeks || [];
  const latestCommits = (githubData?.latestCommits || []).slice(0, 6);

  const totalFiveYear = useMemo(
    () => years.reduce((sum, y) => sum + (y.total || 0), 0),
    [years]
  );

  const streakStats = useMemo(() => {
    const flat = calendarWeeks.flat();
    let streak = 0;
    let bestStreak = 0;
    let bestDay = 0;
    for (const d of flat) {
      if (d.count > 0) {
        streak++;
        if (streak > bestStreak) bestStreak = streak;
      } else {
        streak = 0;
      }
      if (d.count > bestDay) bestDay = d.count;
    }
    return { bestStreak, bestDay };
  }, [calendarWeeks]);

  // Full D-pad navigation: UP/DOWN switches tab, LEFT/RIGHT switches year (on MONTHS tab), ESC/B closes
  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      if (k === "escape" || k === "b") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (k === "arrowleft" || k === "a") {
        e.preventDefault();
        e.stopPropagation();
        if (activeTab === "MONTHS" && years.length > 0) {
          setYearIdx((p) => (p + 1) % years.length);
        } else {
          setTabIdx((p) => (p - 1 + BOARD_TABS.length) % BOARD_TABS.length);
        }
      } else if (k === "arrowright" || k === "d") {
        e.preventDefault();
        e.stopPropagation();
        if (activeTab === "MONTHS" && years.length > 0) {
          setYearIdx((p) => (p - 1 + years.length) % years.length);
        } else {
          setTabIdx((p) => (p + 1) % BOARD_TABS.length);
        }
      } else if (k === "arrowup" || k === "w") {
        e.preventDefault();
        e.stopPropagation();
        setTabIdx((p) => (p - 1 + BOARD_TABS.length) % BOARD_TABS.length);
      } else if (k === "arrowdown" || k === "s") {
        e.preventDefault();
        e.stopPropagation();
        setTabIdx((p) => (p + 1) % BOARD_TABS.length);
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [activeTab, years.length, onClose]);

  const yearMax = activeYear ? Math.max(1, ...activeYear.months) : 1;

  return (
    <div
      onClick={onClose}
      style={{
        position: "absolute",
        inset: 0,
        background: "rgba(8, 6, 4, 0.85)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 6,
        zIndex: 700,
        imageRendering: "pixelated",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#182823",
          border: "3px solid #160c07",
          boxShadow: "inset 0 0 0 2px #5c381f, inset 0 0 12px rgba(0,0,0,0.65), 0 0 0 2px #4a2c18, 0 10px 28px rgba(0,0,0,0.92)",
          width: 312,
          maxWidth: "calc(100% - 12px)",
          maxHeight: "calc(100% - 12px)",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          fontFamily: "'Micro 5', monospace",
          color: "#eef5ef",
        }}
      >
        {/* Oak timber header */}
        <div
          style={{
            padding: "5px 9px",
            background: "linear-gradient(180deg, #6b4123 0%, #4a2c18 100%)",
            borderBottom: "2px solid #160c07",
            boxShadow: "inset 0 1px 0 #a97347",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 6,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 13, color: "#fbf0d6", letterSpacing: "0.5px" }}>GITHUB ACTIVITY</span>
            <a
              href="https://github.com/saad-ibra"
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: 9, color: "#9df7dc", textDecoration: "underline" }}
            >
              @saad-ibra ↗
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close GitHub activity"
            style={{
              fontFamily: "'Micro 5', monospace",
              fontSize: 11,
              lineHeight: 1,
              background: "#9e2d2d",
              color: "#fff4e2",
              border: "2px solid #160c07",
              padding: "2px 5px",
              cursor: "pointer",
            }}
          >
            X
          </button>
        </div>

        {/* Summary KPI Bar */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 3,
            padding: "5px 7px",
            background: "#121f1b",
            borderBottom: "1px solid #2b4a40",
          }}
        >
          {[
            { label: "5Y TOTAL", val: totalFiveYear ? totalFiveYear.toLocaleString() : "—", color: "#8ef7d8" },
            { label: "REPOS", val: `${stats?.public ?? 0}P/${stats?.private ?? 0}X`, color: "#f6df98" },
            { label: "STREAK", val: `${streakStats.bestStreak}D`, color: "#ffd070" },
            { label: "BEST DAY", val: `${streakStats.bestDay}`, color: "#ff9d8f" },
          ].map((k) => (
            <div key={k.label} style={{ background: "rgba(0,0,0,0.3)", border: "1px solid #264239", padding: "2px 3px", textAlign: "center" }}>
              <div style={{ fontSize: 7.5, color: "#9ab5aa", letterSpacing: "0.3px" }}>{k.label}</div>
              <div style={{ fontSize: 11, color: k.color, lineHeight: 1.05 }}>{k.val}</div>
            </div>
          ))}
        </div>

        {/* Tab switcher */}
        <div style={{ display: "flex", gap: 3, padding: "4px 7px 0", background: "#14221d" }}>
          {BOARD_TABS.map((tab, i) => (
            <button
              key={tab}
              type="button"
              onClick={() => setTabIdx(i)}
              style={{
                flex: 1,
                fontFamily: "'Micro 5', monospace",
                fontSize: 10,
                lineHeight: 1,
                padding: "3px 4px",
                cursor: "pointer",
                background: i === tabIdx ? "#24473b" : "#101a17",
                color: i === tabIdx ? "#9bfae0" : "#8aa39a",
                border: `1px solid ${i === tabIdx ? "#6be8c4" : "#263f37"}`,
                borderBottom: i === tabIdx ? "none" : "1px solid #263f37",
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Active Panel — zero vertical or horizontal scrollbars */}
        <div style={{ padding: "6px 7px", overflow: "hidden", background: "#101b17" }}>
          {!commitStats ? (
            <div style={{ height: 92, display: "flex", alignItems: "center", justifyContent: "center", color: "#8ef7d8", fontSize: 11 }}>
              LOADING LIVE TELEMETRY...
            </div>
          ) : commitStats.error ? (
            <div style={{ height: 92, display: "flex", alignItems: "center", justifyContent: "center", color: "#ff9b9b", fontSize: 10, textAlign: "center" }}>
              LIVE GITHUB TELEMETRY UNAVAILABLE
            </div>
          ) : activeTab === "MONTHS" ? (
            <div>
              {/* Year Pills */}
              <div style={{ display: "flex", gap: 3, marginBottom: 5, flexWrap: years.length > 6 ? "wrap" : "nowrap" }}>
                {years.map((y, idx) => (
                  <button
                    key={y.year}
                    type="button"
                    onClick={() => setYearIdx(idx)}
                    style={{
                      flex: 1,
                      minWidth: 36,
                      fontFamily: "'Micro 5', monospace",
                      fontSize: 9,
                      padding: "1px 2px",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      background: idx === yearIdx ? "#5c3d1e" : "#162620",
                      color: idx === yearIdx ? "#ffe8a0" : "#97b0a6",
                      border: `1px solid ${idx === yearIdx ? "#f0c96c" : "#2a473e"}`,
                    }}
                  >
                    {y.year}
                  </button>
                ))}
              </div>

              {/* Monthly Bar Chart — guaranteed non-overflowing fixed row slots */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 2, alignItems: "end", height: 76, boxSizing: "border-box", padding: "4px 3px 3px", background: "rgba(0,0,0,0.28)", border: "1px solid #254037" }}>
                {(activeYear?.months || []).map((cnt, mi) => {
                  const barH = cnt > 0 ? Math.max(4, Math.round((cnt / yearMax) * 44)) : 2;
                  const isPeak = maxMonth && activeYear.year === maxMonth.year && mi === maxMonth.monthIndex;
                  return (
                    <div key={mi} title={`${MONTH_NAMES[mi]} ${activeYear.year}: ${cnt}`} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%", minWidth: 0 }}>
                      <span style={{ fontSize: 6.5, lineHeight: "9px", height: 9, color: isPeak ? "#ffe078" : "#9cd9c4", whiteSpace: "nowrap" }}>{cnt > 0 ? cnt : ""}</span>
                      <div style={{ width: "100%", height: barH, background: isPeak ? "#f0c96c" : cnt > 0 ? "#5ce0ba" : "rgba(235,226,210,0.12)", marginTop: 1 }} />
                      <span style={{ fontSize: 6.5, lineHeight: "9px", height: 9, color: "#8ba69c", marginTop: 2 }}>{MONTH_NAMES[mi][0]}</span>
                    </div>
                  );
                })}
              </div>
              {activeYear && (
                <div style={{ fontSize: 8.5, color: "#f6d87d", marginTop: 4, textAlign: "center" }}>
                  {activeYear.year}: {activeYear.total} COMMITS{maxMonth && activeYear.year === maxMonth.year ? ` · PEAK ${MONTH_NAMES[maxMonth.monthIndex]} (${maxMonth.commits})` : ""}
                </div>
              )}
            </div>
          ) : activeTab === "HEATMAP" ? (
            <div>
              <div style={{ padding: 4, background: "rgba(0,0,0,0.3)", border: "1px solid #254037" }}>
                {calendarWeeks.length > 0 ? (
                  <svg
                    viewBox={`0 0 ${calendarWeeks.length * 5} 35`}
                    width="100%"
                    shapeRendering="crispEdges"
                    role="img"
                    aria-label={`Full ${calendarWeeks.length}-week GitHub contribution heatmap`}
                    style={{ display: "block", width: "100%", height: "auto" }}
                  >
                    {calendarWeeks.map((week, wi) =>
                      week.map((day, di) => (
                        <rect
                          key={day.date}
                          x={wi * 5}
                          y={di * 5}
                          width="4"
                          height="4"
                          fill={heatCellColor(day.count)}
                        >
                          <title>{`${day.date}: ${day.count} commits`}</title>
                        </rect>
                      ))
                    )}
                  </svg>
                ) : (
                  <div style={{ fontSize: 9, color: "#8ba69c", textAlign: "center", padding: 12 }}>No heatmap data</div>
                )}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 8, color: "#8ba69c", marginTop: 5 }}>
                <span>FULL YEAR ({calendarWeeks.length}W)</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
                  LESS
                  {[0, 2, 5, 8, 12].map((n) => (
                    <span key={n} style={{ width: 5, height: 5, background: heatCellColor(n), display: "inline-block" }} />
                  ))}
                  MORE
                </span>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              {latestCommits.length === 0 ? (
                <div style={{ fontSize: 9.5, color: "#8ba69c", textAlign: "center", padding: 14 }}>No recent commits found.</div>
              ) : (
                latestCommits.slice(0, 4).map((c) => (
                  <a
                    key={c.sha}
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 6,
                      padding: "3px 5px",
                      background: "rgba(0,0,0,0.28)",
                      border: "1px solid #264239",
                      textDecoration: "none",
                      color: "#e6f5ee",
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: 8.5, lineHeight: 1.15, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", wordBreak: "break-word" }}>
                        {c.message}
                      </div>
                      <div style={{ fontSize: 7, color: "#8ba69c", marginTop: 1 }}>
                        {c.repo} · {c.shortSha}
                      </div>
                    </div>
                    <span style={{ fontSize: 8, color: "#7ff2d0", flexShrink: 0 }}>↗</span>
                  </a>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer D-pad navigation hint */}
        <div style={{ padding: "3px 8px", background: "#1e130c", borderTop: "2px solid #160c07", fontSize: 8.5, color: "#cbbca0", display: "flex", justifyContent: "space-between" }}>
          <span>UP/DN TAB · L/R YEAR</span>
          <span>ESC/B CLOSE</span>
        </div>
      </div>
    </div>
  );
}

// ============================================================
//  REPO TERMINAL — Handcrafted oak-and-brass workshop console
// ============================================================
function RepoTerminal({ station, isNear }) {
  const [hovered, setHovered] = useState(false);
  const active = isNear || hovered;
  const isPriv = station.isPrivate;
  const glow = isPriv ? "#f07c7c" : "#6be8c4";
  const zIdx = station.row * 10;
  const truncated = station.label.length > 7 ? station.label.slice(0, 6) + ".." : station.label;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "absolute",
        left: station.col * TILE - 1,
        top: station.row * TILE - 12,
        width: TILE + 2,
        height: TILE + 14,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-end",
        zIndex: zIdx,
        cursor: "pointer",
        filter: active
          ? `brightness(1.15) drop-shadow(0 0 6px ${glow})`
          : "drop-shadow(0 3px 0 rgba(0,0,0,0.48))",
      }}
    >
      <div
        style={{
          fontSize: 7.5,
          fontFamily: "'Micro 5', monospace",
          color: isPriv ? "#ffd0d0" : "#b8ffe8",
          background: "#26160e",
          border: `1px solid ${active ? glow : "#5a3a22"}`,
          padding: "0 3px",
          marginBottom: 1,
          whiteSpace: "nowrap",
          letterSpacing: "0.3px",
        }}
      >
        {isPriv ? "VAULT" : truncated.toUpperCase()}
      </div>
      {/* True 2x chunky pixel-art terminal/vault matching hero/tree/NPC pixel resolution (16x19 -> 32x38) */}
      <svg
        width="32"
        height="38"
        viewBox="0 0 16 19"
        shapeRendering="crispEdges"
        style={{ display: "block", imageRendering: "pixelated" }}
        aria-hidden="true"
      >
        {isPriv ? (
          <>
            {/* Chunky iron-strapped oak private vault chest */}
            <rect x="2" y="4" width="12" height="14" fill="#180e08" />
            <rect x="3" y="5" width="10" height="12" fill="#523320" />
            <rect x="3" y="5" width="10" height="1" fill="#825638" />
            <rect x="3" y="8" width="10" height="1" fill="#2a2f38" />
            <rect x="3" y="14" width="10" height="1" fill="#2a2f38" />
            <rect x="3" y="5" width="1" height="12" fill="#2a2f38" />
            <rect x="12" y="5" width="1" height="12" fill="#2a2f38" />
            {/* Crimson lock emblem */}
            <rect x="6" y="10" width="4" height="4" fill="#180e08" />
            <rect x="7" y="10" width="2" height="3" fill="#b83434" />
            <rect x="7" y="11" width="2" height="1" fill="#ffe078" />
          </>
        ) : (
          <>
            {/* Chunky oak & slate-emerald CRT workshop console */}
            <rect x="2" y="2" width="12" height="10" fill="#180e08" />
            <rect x="3" y="3" width="10" height="8" fill="#704526" />
            <rect x="3" y="3" width="10" height="1" fill="#a86f42" />
            {/* Emerald glowing CRT screen */}
            <rect x="4" y="4" width="8" height="6" fill="#0f1f1a" />
            <rect x="4" y="5" width="8" height="4" fill="#183f33" />
            <rect x="5" y="6" width="5" height="1" fill="#7ff2d0" />
            <rect x="5" y="8" width="6" height="1" fill="#f0c96c" />
            {/* Brass neck & oak desk */}
            <rect x="6" y="12" width="4" height="1" fill="#c99b44" />
            <rect x="1" y="13" width="14" height="5" fill="#180e08" />
            <rect x="2" y="14" width="12" height="3" fill="#5e381e" />
            <rect x="2" y="14" width="12" height="1" fill="#966039" />
            <rect x="4" y="15" width="2" height="1" fill="#e8c468" />
            <rect x="7" y="15" width="2" height="1" fill="#7ff2d0" />
            <rect x="10" y="15" width="2" height="1" fill="#e8c468" />
          </>
        )}
      </svg>
    </div>
  );
}

// ============================================================
// ============================================================
export default function ChemistryLabScene() {
  const {
    isLandscape,
    changeScene,
    isTransitioning,
    speedMultiplier,
    musicPlaying,
    musicMuted,
    musicVolume,
    isConsoleMinimized,
  } = useGame();

  const prefetched = getPrefetchedGithub();
  const [githubData, setGithubData]   = useState(() => prefetched || null);
  const [repos, setRepos]             = useState(() => prefetched?.repos || []);
  const [stats, setStats]             = useState(() => prefetched?.stats || { public: 0, private: 0 });
  const [reposLoaded, setReposLoaded] = useState(() => Boolean(prefetched));
  const [commitStats, setCommitStats] = useState(() =>
    prefetched ? (prefetched.commitStats || { error: true }) : null
  );

  // Layout derived from live repos — regenerates automatically
  const labLayout = useMemo(() => {
    const pub  = repos.filter(r => !r.isPrivate);
    const priv = repos.filter(r =>  r.isPrivate);
    return generateLabLayout(pub, priv);
  }, [repos]);

  // Stable ref so the movement loop always has the latest layout
  const layoutRef = useRef(labLayout);
  useEffect(() => { layoutRef.current = labLayout; }, [labLayout]);

  const [nearStation,    setNearStation]    = useState(null);
  const [openStation,    setOpenStation]    = useState(null);
  const [phase,          setPhase]          = useState("intro");
  
  const viewport = useViewport(isLandscape, isConsoleMinimized);
  const { scale, internalW, internalH } = viewport;

  const musicRef    = useRef({ audioCtx: null, interval: null });
  const containerRef= useRef(null);
  const keysRef     = useRef({});

  // Re-centre player when layout changes (repos loaded → room grows)
  useEffect(() => {
    setPos(labLayout.startPos);
    setOpenStation(null);
    setNearStation(null);
  }, [labLayout]);

  // ---- Synth engine ----
  const playStep = useCallback((idx, vol, muted) => {
    if (muted || vol === 0) return;
    try {
      if (!musicRef.current.audioCtx)
        musicRef.current.audioCtx = getSharedAudioCtx();
      const ctx = musicRef.current.audioCtx;
      if (ctx.state === "suspended") ctx.resume();

      const prog = [
        [130.81, 155.56, 196, 233.08],
        [87.31, 103.83, 130.81, 155.56],
        [98, 116.54, 146.83, 196],
        [130.81, 155.56, 196, 246.94],
      ];
      const chord = prog[Math.floor(idx / 8) % prog.length];
      const si = idx % 8;
      const t  = ctx.currentTime;

      const bass = ctx.createOscillator(), bG = ctx.createGain();
      bass.type = "triangle";
      let bf = chord[0] / 2;
      if (si === 2 || si === 6) bf = chord[2] / 2;
      if (si === 4) bf = chord[1] / 2;
      bass.frequency.setValueAtTime(bf, t);
      bG.gain.setValueAtTime(vol * 0.4, t);
      bG.gain.exponentialRampToValueAtTime(0.01, t + 0.35);
      bass.connect(bG); bG.connect(ctx.destination);
      bass.start(t); bass.stop(t + 0.38);

      if (si % 2 === 0) {
        const mel = ctx.createOscillator(), mG = ctx.createGain();
        mel.type = "square";
        let mn = chord[si % chord.length];
        if (si === 4) mn *= 1.5;
        mel.frequency.setValueAtTime(mn, t);
        mG.gain.setValueAtTime(vol * 0.15, t);
        mG.gain.exponentialRampToValueAtTime(0.005, t + 0.18);
        mel.connect(mG); mG.connect(ctx.destination);
        mel.start(t); mel.stop(t + 0.2);
      }
    } catch (_) {}
  }, []);

  // Music loop — interval tempo MATCHES speedMultiplier
  useEffect(() => {
    if (!musicPlaying) {
      if (musicRef.current.interval) clearInterval(musicRef.current.interval);
      return;
    }
    let step = 0;
    const ms = Math.round(240 / speedMultiplier); // faster at 2x, slower at 1x
    musicRef.current.interval = setInterval(() => {
      playStep(step++, musicVolume, musicMuted);
    }, ms);
    return () => { if (musicRef.current.interval) clearInterval(musicRef.current.interval); };
  }, [musicPlaying, musicVolume, musicMuted, speedMultiplier, playStep]);

  // ---- Refresh live GitHub telemetry when entering lab directly ----
  useEffect(() => {
    if (getPrefetchedGithub()) return;
    let active = true;
    async function load() {
      try {
        const data = await fetchLiveGithubData();
        if (!active || !data) throw new Error('Live GitHub telemetry unavailable');

        setGithubData(data);
        setRepos(data.repos || []);
        setStats(data.stats || { public: 0, private: 0 });

        if (data.commitStats) {
          setCommitStats(data.commitStats);
        } else {
          setCommitStats({ error: true });
        }
      } catch (e) {
        console.warn("Live GitHub fetch failed:", e);
        if (active) setCommitStats({ error: true });
      } finally {
        if (active) setReposLoaded(true);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  // ---- Responsive scale ----


  // ---- Proximity detection ----
  const checkNear = useCallback((col, row) => {
    for (const s of layoutRef.current.stations) {
      if (s.id === "chalkboard") {
        // Match full 4-tile wide chalkboard along the upper wall
        if (Math.abs(s.col - col) <= 2 && row <= 2) { setNearStation("chalkboard"); return; }
        continue;
      }
      const dc = Math.abs(s.col - col), dr = Math.abs(s.row - row);
      if ((dc === 1 && dr === 0) || (dc === 0 && dr === 1)) { setNearStation(s.id); return; }
    }
    setNearStation(null);
  }, []);

  const {  pos, setPos, facing, stepping, setPath, tapTarget , triggerAction } = usePlayerMovement({
    initialPos: labLayout.startPos,
    canWalk: (c, r) => {
      if (c === layoutRef.current.startPos.col && r === 1) { return false; } // Door is unwalkable
      if (c === layoutRef.current.startPos.col + 2 && r === 3) return false;
      return canLayoutWalk(layoutRef.current, c, r);
    },
    onBump: (c, r) => {
      if (c === layoutRef.current.startPos.col && r === 1) { changeScene('village'); }
    },
    speedMultiplier,
    isActive: phase === "free" && !isTransitioning && !openStation,
    onMove: (c, r) => { checkNear(c, r); playTileStep(); return false; },
    onAction: () => {
      const npcCol = layoutRef.current.startPos.col + 2;
      const npcRow = 3;
      const dc = Math.abs(npcCol - pos.col);
      const dr = Math.abs(npcRow - pos.row);
      if ((dc + dr) === 1 || (dc === 1 && dr === 1)) {
        setPhase("intro");
      } else if (nearStation) {
        setOpenStation(nearStation);
      }
    },
    onCancel: () => setOpenStation(null)
  });
  const worldRef = useRef(null);
  const handleWorldTap = useTapToMove(worldRef, pos, (c, r) => canLayoutWalk(layoutRef.current, c, r), setPath, labLayout.totalCols, labLayout.totalRows, phase === "free" && !isTransitioning);



  // ---- Keyboard & Audio Resume ----
  useEffect(() => {
    const resume = () => {
      if (!musicRef.current.audioCtx) {
        musicRef.current.audioCtx = getSharedAudioCtx();
      }
      if (musicRef.current.audioCtx.state === "suspended") {
        musicRef.current.audioCtx.resume();
      }
    };
    window.addEventListener("keydown", resume);
    window.addEventListener("click",   resume);
    window.addEventListener("touchstart", resume);
    window.addEventListener("pointerdown", resume);

    const onDown = (e) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;

      // Allow movement keys to exit intro mode
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        if (phase === "intro") {
          e.preventDefault();
          setPhase("free");
          return;
        }
      }

      if (phase === "intro") {
        if (e.key === " " || e.key === "Enter" || e.key === "Escape") {
          e.preventDefault();
          setPhase("free");
          return;
        }
      }
      
      if (phase !== "free") return;
      if ((e.key === " " || e.key === "Enter") && nearStation) {
        e.preventDefault();
        setOpenStation(nearStation);
      }
      if (e.key === "Escape") setOpenStation(null);
    };
    const onUp = (e) => { keysRef.current[e.key.toLowerCase()] = false; };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup",   onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup",   onUp);
      window.removeEventListener("keydown", resume);
      window.removeEventListener("click",   resume);
      window.removeEventListener("touchstart", resume);
      window.removeEventListener("pointerdown", resume);
    };
  }, [nearStation, phase]);


  // ---- Camera (clamped to world bounds) ----
  const layout = labLayout;
  const playerRef = useRef(null);
  useSmoothPixelGrid({ pos, internalW, internalH, mapCols: layout.totalCols, mapRows: layout.totalRows, speedMultiplier, worldRef, playerRef }); 
  const tt   = (0.14 / speedMultiplier).toFixed(2);

  const activeStation    = layout.stations.find(s => s.id === nearStation);
  const openStationData  = layout.stations.find(s => s.id === openStation);
  const labKeycapStyle = { display: "inline-block", background: "#272b33", border: "1px solid #121418", borderBottomWidth: 2, boxShadow: "inset 1px 1px 0 #707887", padding: "1px 5px", fontFamily: "'Micro 5', monospace", color: "#8cf2ce", margin: "0 2px", whiteSpace: "nowrap", textShadow: "none" };
  const introLine        = reposLoaded
    ? `My lab. Every terminal connects to a GitHub repo. ${stats.public} public, ${stats.private} private. Walk up to one and press SPACE.`
    : "Pulling data from GitHub...";

  // ---- Render ----
  return (
    <div ref={containerRef} style={{
      position: "fixed", inset: 0,
      display: "flex", flexDirection: isLandscape ? "row" : "column",  
      background: "#060a0e", overflow: "hidden",
      fontFamily: "'Micro 5', monospace", userSelect: "none",  boxSizing: "border-box", height: "100dvh", width: "100dvw", }}>
      <title>Chemistry Lab | Saad Ibra</title>
      <meta name="description" content="Welcome to the Chemistry Lab. View my software engineering projects synced directly with GitHub." />
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", paddingBottom: isConsoleMinimized ? 64 : 0 }}>
      <style>{`
        @keyframes dialogBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes dialogSlideIn { from { transform: translateY(-10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes keycapGlow { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.4); } }
        .lab-scroll::-webkit-scrollbar { width:10px }
        .lab-scroll::-webkit-scrollbar-track { background:#0a1218 }
        .lab-scroll::-webkit-scrollbar-thumb { background:#c4e8bc }
      `}</style>

      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center",
        transform: `scale(${scale})`, transformOrigin: "center",
        imageRendering: "pixelated",
      }}>

        {/* ── GAME VIEWPORT ── */}
        <div style={{
          position: "relative", width: internalW, height: internalH,
          overflow: "hidden", background: "#070e16",
          boxShadow: isConsoleMinimized ? "0 8px 32px rgba(0,0,0,0.9)" : "0 0 0 4px #1a2b3c, 0 8px 32px rgba(0,0,0,0.9)",
          imageRendering: "pixelated",
        }}>

          {/* Scrolling world */}
          <div ref={worldRef} onPointerDown={handleWorldTap} style={{
            position: "absolute",
            width: layout.totalCols * TILE, height: layout.totalRows * TILE,
            transform: "translate(0px, 0px)", willChange: "transform",
            
          }}>
            <TapMarker tapTarget={tapTarget} TILE={TILE} />


            {/* Unified handcrafted workshop tilemap (matching Home/Library/Press/Studio) */}
            <InteriorTilemapCanvas
              map={layout.map}
              cols={layout.totalCols}
              rows={layout.totalRows}
              sheets={useMemo(() => [SHEETS.innerZelda.src, SHEETS.floorsRpg.src, SHEETS.buildingsRpg.src, SHEETS.indoorsRpg.src], [])}
              paintTile={useCallback((ctx, [inner, floors, br, ir], { r, c, tile, x, y, map, cols, rows }) => {
                if (tile === 0) return;
                if (tile === 2) {
                  paintZeldaWall(ctx, inner, br, { r, c, map, cols, rows, wallCode: 2 });
                  return;
                }
                // Warm dark-timber workshop planks (cohesive with Home, Library & Newsroom)
                const fc = 15 + (c % 2);
                const fr = 16 + (r % 2);
                ctx.drawImage(ir, fc * 16, fr * 16, 16, 16, x, y, TILE, TILE);
                ctx.fillStyle = "rgba(22, 26, 28, 0.34)";
                ctx.fillRect(x, y, TILE, TILE);
                if ((r + c) % 2 === 0) {
                  ctx.fillStyle = "rgba(20, 22, 20, 0.28)";
                  ctx.fillRect(x + ((r * 9 + c * 7) % 20) + 4, y + 10, 2, 8);
                }

                // Deep emerald-tinted woven center runner mat (replaces harsh hazard strip)
                if (tile === 3) {
                  const up = map[r - 1]?.[c] === 3;
                  const dn = map[r + 1]?.[c] === 3;
                  const lf = map[r]?.[c - 1] === 3;
                  const rt = map[r]?.[c + 1] === 3;
                  const rc = !lf ? 7 : !rt ? 10 : 8 + (c % 2);
                  const rr = !up ? 9 : !dn ? 12 : 10 + (r % 2);
                  ctx.drawImage(floors, rc * 16, rr * 16, 16, 16, x, y, TILE, TILE);
                  ctx.fillStyle = "rgba(18, 62, 52, 0.42)";
                  ctx.fillRect(x, y, TILE, TILE);
                }
              }, [])}
            />

            {/* Handcrafted oak wall torches & timber alchemist workbench framing the exit corridor */}
            <div style={{ position: "absolute", left: (layout.startPos.col - 2) * TILE + 2, top: TILE - 4, zIndex: 14, pointerEvents: "none" }}>
              <PixelSprite name="torchWall" scale={1} />
            </div>
            <div style={{ position: "absolute", left: (layout.startPos.col + 1.2) * TILE, top: TILE + 22, width: 64, height: 32, zIndex: 14, pointerEvents: "none" }}>
              {/* True 2x chunky pixel-art oak workbench (32x16 grid -> 64x32 world px) */}
              <svg width="64" height="32" viewBox="0 0 32 16" shapeRendering="crispEdges" style={{ display: "block", imageRendering: "pixelated" }} aria-hidden="true">
                <rect x="1" y="14" width="30" height="2" fill="rgba(0,0,0,0.35)" />
                {/* Chunky oak tabletop */}
                <rect x="0" y="4" width="32" height="6" fill="#180e08" />
                <rect x="1" y="5" width="30" height="4" fill="#8b5a34" />
                <rect x="1" y="5" width="30" height="1" fill="#ba8250" />
                <rect x="1" y="8" width="30" height="1" fill="#543118" />
                {/* Chunky legs + crossbeam */}
                <rect x="2" y="10" width="3" height="5" fill="#180e08" />
                <rect x="3" y="10" width="1" height="4" fill="#6b4123" />
                <rect x="27" y="10" width="3" height="5" fill="#180e08" />
                <rect x="28" y="10" width="1" height="4" fill="#543118" />
                <rect x="5" y="11" width="22" height="2" fill="#432613" />
                {/* Chunky parchment scroll + cyan inkpot */}
                <rect x="17" y="5" width="8" height="3" fill="#f3e6c8" />
                <rect x="18" y="6" width="5" height="1" fill="#70583c" />
                <rect x="26" y="5" width="3" height="3" fill="#180e08" />
                <rect x="27" y="6" width="1" height="1" fill="#6be8c4" />
              </svg>
              <div style={{ position: "absolute", left: 6, top: -6 }}>
                <PixelSprite name="labFlasks" scale={1.05} />
              </div>
            </div>

            {/* Chalkboard */}
            <Chalkboard
              stats={stats}
              isNear={nearStation === "chalkboard"}
              chalkCol={layout.chalkCol}
              onClick={() => { if (phase === "free") setOpenStation("chalkboard"); }}
            />

            {/* Individual repo terminals */}
            {layout.stations
              .filter(s => s.id !== "chalkboard" && s.id !== "relatrix")
              .map(s => (
                <RepoTerminal 
                  key={s.id} 
                  station={s} 
                  isNear={nearStation === s.id} 
                />
              ))
            }
            
            {/* Special Relatrix Terminal */}
            {layout.stations.find(s => s.id === "relatrix") && (
              <RelatrixTerminal 
                station={layout.stations.find(s => s.id === "relatrix")}
                isNear={nearStation === "relatrix"}
              />
            )}

            {/* Exit Door */}
            <ExitDoor col={layout.startPos.col} row={1} variant="lab" />

            {/* NPC Saad */}
            <div style={{
              position: "absolute",
              left: (layout.startPos.col + 2) * TILE,
              top: 3 * TILE,
              width: TILE, height: TILE,
              display: "flex", alignItems: "center", justifyContent: "center",
              zIndex: 3 * 10,
              filter: (Math.abs((layout.startPos.col + 2) - pos.col) <= 1 && Math.abs(3 - pos.row) <= 1 && phase === "free") ? "drop-shadow(0 0 6px rgba(128,200,160,0.5))" : "none",
              transition: "filter 0.2s",
            }}>
              <SaadSprite direction="left" variant="lab" />
            </div>

            {/* Player — Y-depth sorted */}
            <div ref={playerRef} style={{
              position: "absolute",
              left: 0, top: 0, willChange: "transform",
              width: TILE, height: TILE,
              display: "flex", alignItems: "center", justifyContent: "center",
              zIndex: pos.row * 10 + 5,
              
            }}>
              <PlayerSprite direction={facing} stepping={stepping} costume="labcoat" />
            </div>

            {/* Vignette */}
            <div style={{
              position: "absolute", inset: 0, pointerEvents: "none",
              background: "radial-gradient(circle at 50% 40%, transparent 35%, rgba(0,0,0,0.5) 100%)",
            }} />
          </div>

          {/* CRT scanlines (above world, below UI) */}
          <div style={{
            position: "absolute", inset: 0, pointerEvents: "none", zIndex: 200,
            background: "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.06) 2px,rgba(0,0,0,0.06) 4px)",
          }} />

          <SceneNavButtons onBackToVillage={() => changeScene('village')} />

          {/* Syncing indicator */}
          {!reposLoaded && (
            <div style={{
              position: "absolute", top: 32, right: 8, fontSize: 10,
              color: "#00ffcc", animation: "dialogBlink 0.7s step-end infinite", zIndex: 500,
            }}>SYNCING…</div>
          )}

          {/* Proximity prompt */}
          {phase === "free" && !openStation && (activeStation || (Math.abs((layout.startPos.col + 2) - pos.col) <= 1 && Math.abs(3 - pos.row) <= 1)) && (
            <div 
              onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); triggerAction(); }}
              style={{
              position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)",
              padding: "3px 10px",
              ...rpgFrameStyle("slab", { compact: true }),
              zIndex: 500, pointerEvents: "auto", cursor: "pointer",
              display: "flex", gap: 8, alignItems: "center",
              whiteSpace: "nowrap",
            }}>
              <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 10, color: activeStation ? (activeStation.id === "chalkboard" ? "#b0f0b8" : activeStation.isPrivate ? "#ff9b9b" : "#8cf2ce") : "#f3efe4", textShadow: "1px 1px 0 #171a20" }}>
                {activeStation ? (activeStation.id === "chalkboard" ? <ScrollText size={7} /> : <Terminal size={7} />) : null}
                <span>{activeStation ? activeStation.label.slice(0, 22).toUpperCase() : "TALK TO SAAD"}</span>
              </div>
              <div style={{
                fontSize: 10, color: "#8cf2ce", background: "#272b33", border: "1px solid #121418",
                boxShadow: "inset 1px 1px 0 #707887", padding: "1px 5px"
              }}>SPACE/A</div>
            </div>
          )}

          {/* Intro dialogue */}
          {phase !== "free" && (
            <DialogueBox
              lines={[introLine]}
              lineIndex={0}
              onDismiss={() => setPhase("free")}
              speaker="SAAD IBRA"
              theme="lab"
              lastButtonLabel="ENTER LAB"
            />
          )}

          {/* Chalkboard Modal */}
          {openStation === "chalkboard" && (
            <ChalkboardModal
              commitStats={commitStats}
              githubData={githubData}
              stats={stats}
              onClose={() => setOpenStation(null)}
            />
          )}
          
          {openStation === "relatrix" && (
            <RelatrixModal onClose={() => setOpenStation(null)} />
          )}

          {/* Repo detail modal — one per repo, focused */}
          {openStation && openStation !== "chalkboard" && openStation !== "relatrix" && openStationData && (
            <div
              onClick={() => setOpenStation(null)}
              style={{
                position: "absolute", inset: 0,
                background: "rgba(0,0,0,0.92)",
                display: "flex", alignItems: "center", justifyContent: "center", zIndex: 600,
              }}
            >
              <div
                onClick={e => e.stopPropagation()}
                className="lab-scroll"
                style={{
                  background: "#261812", border: "3px solid #140c07", borderRadius: 2,
                  width: 300, maxWidth: "95%",
                  boxShadow: "inset 0 0 0 2px #694125, 0 12px 32px rgba(0,0,0,0.92)",
                  overflow: "hidden",
                }}
              >
                {/* Modal header */}
                <div style={{
                  padding: "7px 10px",
                  background: openStationData.isPrivate
                    ? "linear-gradient(180deg, #7c2626 0%, #561818 100%)"
                    : "linear-gradient(180deg, #27604c 0%, #194234 100%)",
                  borderBottom: "2px solid #140c07",
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                }}>
                  <div style={{ fontSize: 13, color: "#fbf0d6", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 6 }}>
                    {openStationData.isPrivate ? <Lock size={10} /> : <Hexagon size={10} />} {openStationData.label}
                  </div>
                  <button onClick={() => setOpenStation(null)} style={{
                    fontFamily: "'Micro 5', monospace", fontSize: 11,
                    background: "#9e2d2d", color: "#fff4e2", border: "2px solid #140c07",
                    padding: "2px 5px", cursor: "pointer",
                  }}>X</button>
                </div>

                {/* Modal body */}
                <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
                  {openStationData.isPrivate ? (
                    <>
                      <div style={{ fontSize: 11, color: "#ff9d9d", textAlign: "center" }}>ACCESS RESTRICTED</div>
                      <div style={{ fontSize: 9.5, color: "#c2ae97", textAlign: "center", lineHeight: "12px" }}>
                        Private repository — name only visible
                      </div>
                    </>
                  ) : (
                    <>
                      {openStationData.repoData?.description && (
                        <div style={{ fontSize: 10.5, color: "#e6dbc8", lineHeight: "13px" }}>
                          {openStationData.repoData.description}
                        </div>
                      )}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        {openStationData.repoData?.language && (
                          <span style={{ fontSize: 10, color: "#9fd8c4" }}>
                            {openStationData.repoData.language}
                          </span>
                        )}
                        {openStationData.repoData?.stars > 0 && (
                          <span style={{ fontSize: 10, color: "#ffd060", display: "flex", alignItems: "center", gap: 4 }}>
                            <Star size={7} /> {openStationData.repoData.stars}
                          </span>
                        )}
                      </div>
                      {openStationData.repoData?.url && (
                        <a
                          href={openStationData.repoData.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "block", textAlign: "center", fontSize: 12,
                            color: "#b8ffe8", background: "#16332a",
                            border: "2px solid #58c9a4", padding: "6px",
                            textDecoration: "none",
                          }}
                        >
                          ⬡ VIEW ON GITHUB ↗
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── CONTROL BAR ── */}
        

      </div>
    </div>
      <ControlBar />
    </div>
  );
}
