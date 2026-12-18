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
        alignItems: "flex-end",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <PixelSprite
        sheet="interior16"
        sx={0}
        sy={5 * 16}
        sw={16}
        sh={16}
        scale={2}
        style={{ height: 22, overflow: "hidden" }}
      />
    </div>
  );
}
