import React, { memo } from 'react';
import { SHEETS, SPRITES } from '../../engine/spriteAtlas';

/**
 * Renders a crisp nearest-neighbor pixel-art sprite cropped from a PNG atlas.
 * No SVG primitives or CSS-shape illustrations — pure PNG spritesheet slicing.
 */
function PixelSpriteInner({
  name,
  sprite: directSprite,
  sheet: sheetKey,
  sx = 0,
  sy = 0,
  sw = 16,
  sh = 16,
  scale = 2,
  width,
  height,
  flipX = false,
  style,
  className,
  onClick,
  onMouseEnter,
  onMouseLeave,
  children,
}) {
  const def = name ? SPRITES[name] : directSprite;
  const resolvedSheet = def?.sheet || sheetKey;
  const meta = SHEETS[resolvedSheet];
  if (!meta) return null;

  const cropX = def ? def.sx : sx;
  const cropY = def ? def.sy : sy;
  const cropW = def ? def.sw : sw;
  const cropH = def ? def.sh : sh;

  const renderW = width ?? cropW * scale;
  const renderH = height ?? cropH * scale;
  const scaleX = renderW / cropW;
  const scaleY = renderH / cropH;

  return (
    <div
      className={className}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        width: renderW,
        height: renderH,
        backgroundImage: `url(${meta.src})`,
        backgroundPosition: `-${cropX * scaleX}px -${cropY * scaleY}px`,
        backgroundSize: `${meta.w * scaleX}px ${meta.h * scaleY}px`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
        transform: flipX ? 'scaleX(-1)' : undefined,
        flexShrink: 0,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export const PixelSprite = memo(PixelSpriteInner);
export default PixelSprite;
