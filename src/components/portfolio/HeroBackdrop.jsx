import { useEffect, useRef } from 'react';

/**
 * Full-bleed retro-classy hero stage canvas:
 * slow-drifting architectural horizon grid, banded vintage sun disc with
 * horizontal CRT cutouts, quiet rotating brass orbital ring, and faint starlight.
 */
export default function HeroBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = null;
    let pointerX = 0.5;
    let pointerY = 0.5;
    let smoothX = 0.5;
    let smoothY = 0.5;

    const stars = Array.from({ length: 42 }, (_, i) => ({
      u: ((i * 73 + 19) % 100) / 100,
      v: ((i * 41 + 7) % 62) / 100,
      phase: i * 1.37,
      size: i % 5 === 0 ? 2 : 1,
      warm: i % 3 === 0,
    }));

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (timeMs) => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (!w || !h) return;

      smoothX += (pointerX - smoothX) * 0.06;
      smoothY += (pointerY - smoothY) * 0.06;
      const t = reducedMotion ? 0 : timeMs * 0.001;

      const shiftX = (smoothX - 0.5) * 32;
      const shiftY = (smoothY - 0.5) * 16;

      ctx.clearRect(0, 0, w, h);

      const horizonY = Math.round(h * 0.67 + shiftY * 0.35);
      const sunX = Math.round(w * 0.72 + shiftX * 0.8);
      const sunY = Math.round(horizonY - Math.min(w, h) * 0.06);
      const sunR = Math.round(Math.max(76, Math.min(w, h) * 0.21));

      // 1) Atmospheric radial sunrise glow centered behind retro sun
      const aura = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 3.1);
      aura.addColorStop(0, 'rgba(209, 77, 74, 0.2)');
      aura.addColorStop(0.42, 'rgba(184, 59, 56, 0.08)');
      aura.addColorStop(0.72, 'rgba(196, 168, 78, 0.035)');
      aura.addColorStop(1, 'rgba(9, 9, 9, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // 2) Crisp pixel stars twinkling subtly in upper vault
      for (const s of stars) {
        const twinkle = reducedMotion ? 0.45 : 0.22 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.phase));
        const sx = Math.round(s.u * w + shiftX * (0.15 + s.v * 0.2));
        const sy = Math.round(s.v * horizonY);
        ctx.fillStyle = s.warm
          ? `rgba(196, 168, 78, ${twinkle.toFixed(2)})`
          : `rgba(242, 240, 236, ${(twinkle * 0.72).toFixed(2)})`;
        ctx.fillRect(sx, sy, s.size, s.size);
      }

      // 3) Slow rotating classical drafting orbital rings framing sun disc
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate(t * 0.05);
      ctx.strokeStyle = 'rgba(196, 168, 78, 0.16)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, sunR * 1.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbiting tiny brass marker node
      const markerAngle = t * 0.22 - 0.8;
      const mx = Math.cos(markerAngle) * sunR * 1.38;
      const my = Math.sin(markerAngle) * sunR * 1.38;
      ctx.fillStyle = 'rgba(196, 168, 78, 0.78)';
      ctx.fillRect(Math.round(mx - 2), Math.round(my - 2), 4, 4);
      ctx.restore();

      // 4) Vintage horizontally sliced sun disc clipped cleanly above horizon
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, horizonY);
      ctx.clip();

      const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      sunGrad.addColorStop(0, '#c4a84e');
      sunGrad.addColorStop(0.42, '#d14d4a');
      sunGrad.addColorStop(1, '#6f1d1b');
      ctx.fillStyle = sunGrad;
      ctx.globalAlpha = 0.76;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Retro horizontal Venetian scan-bars slicing the lower half of the sun
      ctx.fillStyle = '#090909';
      const scanPhase = reducedMotion ? 0 : (t * 8) % 12;
      for (let idx = 0; idx < 7; idx++) {
        const ratio = idx / 7;
        const barY = Math.round(sunY - sunR * 0.05 + ratio * sunR * 1.05 + scanPhase * 0.35);
        const barH = Math.max(2, Math.round(1.5 + ratio * 6.5));
        if (barY < horizonY) {
          ctx.fillRect(sunX - sunR - 4, barY, sunR * 2 + 8, barH);
        }
      }
      ctx.restore();

      // 5) Receding retro perspective wire grid below horizon
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonY, w, h - horizonY);
      ctx.clip();

      // Horizon mist fill
      const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      floorGrad.addColorStop(0, 'rgba(209, 77, 74, 0.14)');
      floorGrad.addColorStop(0.38, 'rgba(9, 9, 9, 0.85)');
      floorGrad.addColorStop(1, 'rgba(9, 9, 9, 1)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      const vanishX = w * 0.5 + shiftX * 1.15;
      const gridCols = 16;
      ctx.lineWidth = 1;

      // Radial longitudinal meridians
      for (let i = -gridCols; i <= gridCols; i++) {
        const ratio = i / gridCols;
        const endX = vanishX + ratio * w * 1.65;
        ctx.strokeStyle =
          Math.abs(i) % 4 === 0
            ? 'rgba(196, 168, 78, 0.22)'
            : 'rgba(209, 77, 74, 0.16)';
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(endX, h);
        ctx.stroke();
      }

      // Exponential perspective horizontal parallels scrolling forward smoothly
      const depthLines = 11;
      const scrollOffset = reducedMotion ? 0 : (t * 0.28) % 1;
      for (let i = 0; i < depthLines; i++) {
        const p = (i + scrollOffset) / depthLines;
        const eased = p * p;
        const y = horizonY + eased * (h - horizonY);
        const alpha = 0.06 + (1 - p) * 0.24;
        ctx.strokeStyle = `rgba(209, 77, 74, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(w, Math.round(y) + 0.5);
        ctx.stroke();
      }

      // Fade grid into obsidian cleanly near bottom edge
      const bottomFade = ctx.createLinearGradient(0, horizonY + (h - horizonY) * 0.45, 0, h);
      bottomFade.addColorStop(0, 'rgba(9, 9, 9, 0)');
      bottomFade.addColorStop(1, 'rgba(9, 9, 9, 1)');
      ctx.fillStyle = bottomFade;
      ctx.fillRect(0, horizonY, w, h - horizonY);
      ctx.restore();

      // 6) Crisp brass horizon rule
      const lineGrad = ctx.createLinearGradient(0, 0, w, 0);
      lineGrad.addColorStop(0, 'rgba(209, 77, 74, 0)');
      lineGrad.addColorStop(0.35, 'rgba(209, 77, 74, 0.45)');
      lineGrad.addColorStop(0.72, 'rgba(196, 168, 78, 0.65)');
      lineGrad.addColorStop(1, 'rgba(196, 168, 78, 0)');
      ctx.fillStyle = lineGrad;
      ctx.fillRect(0, horizonY, w, 1);
    };

    const onMove = (e) => {
      if (reducedMotion) return;
      pointerX = e.clientX / Math.max(1, window.innerWidth);
      pointerY = e.clientY / Math.max(1, window.innerHeight);
    };

    resize();
    draw(0);
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });

    if (!reducedMotion) {
      const loop = (now) => {
        draw(now);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
}
