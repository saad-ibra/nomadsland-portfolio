import { TILE } from '../../engine/constants';
import PixelSprite from './PixelSprite';

/**
 * ExitDoor — Chunky 2x pixel-art doorway (20x22 sprite grid rendered at 40x44 world px)
 * matching the exact pixel density of the player, NPC, trees, and innerZelda wall tiles.
 */
export default function ExitDoor({ col, row, variant = "wood" }) {
  const isTopWall = row <= 1;

  if (isTopWall) {
    const isLab = variant === "lab";
    const wood = isLab ? "#523828" : "#704528";
    const woodHi = isLab ? "#704f3a" : "#966039";
    const woodDk = isLab ? "#382418" : "#4d2c16";
    const band = isLab ? "#282e38" : "#3a2212";
    const glass = isLab ? "#68e6c2" : "#f4cf72";
    const mat = isLab ? "#245a4c" : "#802b2b";
    const matHi = isLab ? "#5ec4a4" : "#d4a44e";

    return (
      <div
        style={{
          position: "absolute",
          left: col * TILE - 4,
          top: row * TILE - 2,
          width: 40,
          height: 44,
          zIndex: row * 10 + 2,
          pointerEvents: "none",
          imageRendering: "pixelated",
        }}
      >
        <svg
          width="40"
          height="44"
          viewBox="0 0 20 22"
          shapeRendering="crispEdges"
          style={{ display: "block", imageRendering: "pixelated" }}
          aria-hidden="true"
        >
          {/* Thick dark pixel ink stone arch frame (1 art px = 2 world px) */}
          <rect x="2" y="1" width="16" height="16" fill="#18120e" />
          <rect x="1" y="1" width="18" height="2" fill="#18120e" />
          {/* Chiseled stone lintel & jambs */}
          <rect x="2" y="1" width="16" height="1" fill="#a89a84" />
          <rect x="2" y="2" width="16" height="1" fill="#736654" />
          <rect x="2" y="3" width="2" height="14" fill="#7d705d" />
          <rect x="2" y="3" width="1" height="14" fill="#a39580" />
          <rect x="16" y="3" width="2" height="14" fill="#5e5243" />

          {/* Arched recessed oak door */}
          <rect x="5" y="3" width="10" height="13" fill={wood} />
          <rect x="4" y="4" width="12" height="12" fill={wood} />
          <rect x="4" y="4" width="1" height="12" fill={woodHi} />
          <rect x="9" y="3" width="1" height="13" fill={woodDk} />
          <rect x="13" y="4" width="1" height="12" fill={woodDk} />
          <rect x="15" y="4" width="1" height="12" fill={woodDk} />

          {/* Chunky horizontal iron / oak straps */}
          <rect x="4" y="7" width="12" height="1" fill={band} />
          <rect x="4" y="12" width="12" height="1" fill={band} />

          {/* Glowing porthole pane */}
          <rect x="7" y="4" width="6" height="2" fill="#18120e" />
          <rect x="8" y="4" width="4" height="2" fill={glass} />
          <rect x="9" y="4" width="1" height="2" fill={band} />

          {/* Chunky pixel brass knob */}
          <rect x="13" y="9" width="2" height="2" fill="#18120e" />
          <rect x="13" y="9" width="1" height="1" fill="#ffe899" />

          {/* Stone threshold + faint light seepage pixel bar */}
          <rect x="2" y="16" width="16" height="1" fill="#4f4539" />
          <rect x="5" y="16" width="10" height="1" fill={isLab ? "#5ce0ba" : "#e8c468"} />

          {/* Chunky woven welcome mat flush on floor below */}
          <rect x="4" y="17" width="12" height="4" fill="#18120e" />
          <rect x="5" y="18" width="10" height="2" fill={mat} />
          <rect x="6" y="18" width="8" height="1" fill={matHi} />
        </svg>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        left: col * TILE,
        top: row * TILE,
        width: TILE,
        height: TILE,
        zIndex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      {/* Full 4-corner bordered crimson & gold woven doormat */}
      <div
        style={{
          position: "relative",
          width: 32,
          height: 32,
          display: "grid",
          gridTemplateColumns: "16px 16px",
          gridTemplateRows: "16px 16px",
          filter: "drop-shadow(0 2px 0 rgba(0,0,0,0.45))",
        }}
      >
        <PixelSprite sheet="floorsRpg" sx={7 * 16} sy={9 * 16} sw={16} sh={16} scale={1} />
        <PixelSprite sheet="floorsRpg" sx={10 * 16} sy={9 * 16} sw={16} sh={16} scale={1} />
        <PixelSprite sheet="floorsRpg" sx={7 * 16} sy={12 * 16} sw={16} sh={16} scale={1} />
        <PixelSprite sheet="floorsRpg" sx={10 * 16} sy={12 * 16} sw={16} sh={16} scale={1} />
      </div>
      {/* Subtle sunlit outer threshold indicator */}
      <div
        style={{
          position: "absolute",
          left: 2,
          right: 2,
          bottom: 0,
          height: 3,
          background: "linear-gradient(to top, rgba(248, 224, 150, 0.7), transparent)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
