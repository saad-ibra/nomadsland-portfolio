import React, { useState, useEffect, useRef } from "react";
import { TILE } from "../../engine/constants";
import { loadImages } from "../../engine/assetLoader";
import { SHEETS } from "../../engine/spriteAtlas";
import PixelSprite from "../sprites/PixelSprite";

function draw16(ctx, img, col, row, dx, dy, cw = 1, rh = 1) {
  ctx.drawImage(
    img,
    col * 16,
    row * 16,
    cw * 16,
    rh * 16,
    dx * 16,
    dy * 16,
    cw * 16,
    rh * 16
  );
}

/**
 * Renders a 5x5-tile (80x80 native -> 160x160 at 2x) handcrafted building sprite
 * composed strictly from authentic 16x16 Zelda/RPG tilesets onto a crisp pixel canvas.
 */
function BuildingCanvas({ id }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = 80;
    canvas.height = 80;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    loadImages([
      SHEETS.overworldZelda.src,
      SHEETS.buildingsRpg.src,
      SHEETS.indoorsRpg.src,
      SHEETS.crystalsProps.src,
      SHEETS.brigadaIcons.src,
    ]).then(([ow, br, ir, cp, bi]) => {
      if (cancelled) return;
      ctx.clearRect(0, 0, 80, 80);

      if (id === "nomadshome") {
        // Classic Zelda Cottage (overworld_zelda cols 6..10, rows 0..4 = 80x80)
        draw16(ctx, ow, 6, 0, 0, 0, 5, 5);
        // Flower pots flanking front yard
        ctx.drawImage(ir, 16 * 16, 2 * 16, 32, 32, 2, 62, 16, 16);
        ctx.drawImage(ir, 18 * 16, 2 * 16, 32, 32, 62, 62, 16, 16);
      } else if (id === "library") {
        // Tudor plaster + timber facade with slate-blue windows, wooden door, & shingled roof
        for (let xi = 0; xi < 5; xi++) {
          const col = xi % 2 === 0 ? 0 : 6;
          draw16(ctx, br, col, 14, xi, 2);
          draw16(ctx, br, col, 16, xi, 3);
          draw16(ctx, br, col, 17, xi, 4);
        }
        // Timber framing
        draw16(ctx, br, 0, 10, 0.5, 2.5, 4, 1);
        // Wooden doorway centered at x=24..56, y=48..80
        draw16(ctx, br, 16, 2, 1.5, 3, 2, 2);
        // Leaded blue windows
        ctx.drawImage(ir, 2 * 16, 20 * 16, 32, 32, 4, 52, 16, 16);
        ctx.drawImage(ir, 2 * 16, 20 * 16, 32, 32, 60, 52, 16, 16);
        // Pitched timber roof from overworld_zelda (5x3) + stone chimney
        draw16(ctx, ow, 24, 13, 0, 0, 5, 3);
        ctx.drawImage(ow, 13 * 16, 0, 16, 16, 56, 2, 16, 16);
        // Book emblem beside door
        ctx.drawImage(bi, 8 * 16, 7 * 16, 16, 16, 58, 64, 14, 14);
      } else if (id === "newsroom") {
        // Warm terracotta brick press hall with pitched shingled roof & bulletin scroll
        for (let xi = 0; xi < 5; xi++) {
          const col = xi % 2 === 0 ? 14 : 15;
          draw16(ctx, br, col, 14, xi, 2);
          draw16(ctx, br, col, 16, xi, 3);
          draw16(ctx, br, col, 17, xi, 4);
        }
        draw16(ctx, br, 16, 2, 1.5, 3, 2, 2);
        ctx.drawImage(ir, 2 * 16, 20 * 16, 32, 32, 4, 52, 16, 16);
        ctx.drawImage(ir, 2 * 16, 20 * 16, 32, 32, 60, 52, 16, 16);
        draw16(ctx, ow, 24, 13, 0, 0, 5, 3);
        // Hanging newspaper scroll & inkwell
        ctx.drawImage(ir, 10 * 16, 2 * 16, 32, 32, 6, 65, 14, 14);
        ctx.drawImage(bi, 9 * 16, 6 * 16, 16, 16, 60, 65, 14, 14);
      } else if (id === "musicroom") {
        // Dark timber tavern/studio with striped market awning, wooden door, & lute crest
        for (let xi = 0; xi < 5; xi++) {
          const col = xi % 2 === 0 ? 5 : 6;
          draw16(ctx, br, col, 20, xi, 2);
          draw16(ctx, br, col, 21, xi, 3);
          draw16(ctx, br, col, 23, xi, 4);
        }
        draw16(ctx, br, 16, 2, 1.5, 3, 2, 2);
        ctx.drawImage(ir, 0, 20 * 16, 32, 32, 4, 52, 16, 16);
        ctx.drawImage(ir, 0, 20 * 16, 32, 32, 60, 52, 16, 16);
        // Striped festival/music awning roof (overworld_zelda blue-and-white awning cols 15..19, rows 22..24)
        draw16(ctx, ow, 15, 22, 0, 0, 5, 3);
        // Hanging tavern sign & lute
        ctx.drawImage(ir, 8 * 16, 4 * 16, 32, 32, 58, 44, 16, 16);
        ctx.drawImage(bi, 2 * 16, 11 * 16, 16, 16, 6, 64, 14, 14);
      } else if (id === "lab") {
        // Dark stone fortress keep with castle battlements, iron vault door, & glowing crystals
        for (let xi = 0; xi < 5; xi++) {
          const col = xi % 2 === 0 ? 14 : 15;
          draw16(ctx, br, col, 20, xi, 2);
          draw16(ctx, br, col, 21, xi, 3);
          draw16(ctx, br, col, 23, xi, 4);
        }
        // Steel vault door
        draw16(ctx, br, 18, 2, 1.5, 3, 2, 2);
        // Castle stone battlements (overworld_zelda cols 22..24, rows 0..2)
        draw16(ctx, ow, 22, 0, 0, 0, 1, 3);
        draw16(ctx, ow, 23, 0, 1, 0, 1, 3);
        draw16(ctx, ow, 23, 0, 2, 0, 1, 3);
        draw16(ctx, ow, 23, 0, 3, 0, 1, 3);
        draw16(ctx, ow, 24, 0, 4, 0, 1, 3);
        // Glowing cyan & amethyst crystals flanking entrance
        ctx.drawImage(cp, 22 * 16, 18 * 16, 32, 32, 4, 62, 16, 16);
        ctx.drawImage(cp, 18 * 16, 18 * 16, 32, 32, 60, 62, 16, 16);
      }
    }).catch((err) => {
      console.error("Building sprite load error:", err);
    });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: 160,
        height: 160,
        display: "block",
        imageRendering: "pixelated",
      }}
    />
  );
}

/**
 * Handcrafted Village Building wrapper — 5-tile (160px) wide building anchored at bottom of 5x3 H block.
 */
export function Building({ shop, isNear }) {
  const [hovered, setHovered] = useState(false);
  if (shop.id === "dock") return null;

  const active = isNear || hovered;
  const left = (shop.col - 2) * TILE;
  // Anchor 160x160 sprite so bottom edge sits at (shop.row + 1) * TILE
  const top = (shop.row + 1) * TILE - 160;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "absolute",
        left,
        top,
        width: TILE * 5,
        height: 160,
        pointerEvents: "none",
        zIndex: shop.row * 10 + 5,
        filter: active ? "drop-shadow(0 0 6px rgba(255, 232, 140, 0.85))" : "drop-shadow(0 3px 0 rgba(0, 0, 0, 0.35))",
      }}
    >
      <BuildingCanvas id={shop.id} />
      {active && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: -14,
            transform: "translateX(-50%)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        >
          <PixelSprite sheet="objectsZelda" sx={14 * 16} sy={0} sw={16} sh={16} scale={1.25} />
        </div>
      )}
    </div>
  );
}
