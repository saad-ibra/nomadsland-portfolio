import { TILE } from '../../engine/constants';
import PixelSprite from './PixelSprite';

/**
 * ExitDoor — Renders a handcrafted pixel-art doorway or exit rug from tilesets.
 * Top-wall exits (row <= 1) render a wooden arched door (or steel vault hatch in Lab).
 * Bottom-wall exits render a woven doormat tile.
 */
export default function ExitDoor({ col, row, variant = "wood" }) {
  const isTopWall = row <= 1;

  if (isTopWall) {
    return (
      <div
        style={{
          position: "absolute",
          left: col * TILE,
          top: row * TILE,
          width: TILE,
          height: TILE,
          zIndex: row * 10 + 2,
          pointerEvents: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <PixelSprite
          name={variant === "lab" ? "doorMetalVault" : "doorWoodArch"}
          scale={1}
        />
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
