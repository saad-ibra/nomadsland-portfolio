import { useEffect, useRef } from 'react';

/**
 * Integrated topographic elevation hero stage:
 * Built directly from the main site's dark drafting obsidian (#090909), crimson (#d14d4a),
 * and warm ivory (#ebe2d2) palette. Elevation contour filaments bend organically toward the pointer,
 * expand seamlessly on scroll, and dissolve cleanly into CartographicBackdrop below.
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
    let pointerX = -9999;
    let pointerY = -9999;
    let smoothX = -9999;
    let smoothY = -9999;
    let smoothSpeed = 0;
    let prevX = -9999;
    let prevY = -9999;
    let scrollNorm = 0;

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

    const drawFrame = (timeMs) => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (!w || !h) return;

      const t = reducedMotion ? 0 : timeMs * 0.00042;

      if (pointerX > -500 && smoothX < -500) {
        smoothX = pointerX;
        smoothY = pointerY;
        prevX = pointerX;
        prevY = pointerY;
      } else if (pointerX > -500) {
        smoothX += (pointerX - smoothX) * 0.11;
        smoothY += (pointerY - smoothY) * 0.11;
        const dx = smoothX - prevX;
        const dy = smoothY - prevY;
        const instSpeed = Math.hypot(dx, dy);
        smoothSpeed += (instSpeed - smoothSpeed) * 0.14;
        prevX = smoothX;
        prevY = smoothY;
      }

      ctx.clearRect(0, 0, w, h);

      // Subtle atmospheric ink depth beneath the contour filaments
      const focalX = smoothX > -500 ? smoothX : w * 0.56;
      const focalY = smoothY > -500 ? smoothY : h * 0.44;
      const aura = ctx.createRadialGradient(focalX, focalY, 12, focalX, focalY, Math.max(w, h) * 0.52);
      aura.addColorStop(0, `rgba(209, 77, 74, ${(0.075 * (1 - scrollNorm * 0.7)).toFixed(3)})`);
      aura.addColorStop(0.45, `rgba(235, 226, 210, ${(0.032 * (1 - scrollNorm * 0.7)).toFixed(3)})`);
      aura.addColorStop(1, 'rgba(9, 9, 9, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Flowing harmonic elevation filaments spanning seamlessly across the hero
      const lineCount = 26;
      const segs = 64;
      const expandOffset = scrollNorm * 42;

      for (let i = 0; i < lineCount; i++) {
        const vNorm = i / (lineCount - 1);
        // Bottom fade merges imperceptibly into CartographicBackdrop below
        const edgeFade =
          Math.min(1, vNorm / 0.14) * Math.min(1, (1 - vNorm) / 0.24) * (1 - scrollNorm * 0.55);
        if (edgeFade <= 0.01) continue;

        const baseY =
          h * 0.12 +
          vNorm * (h * 0.84) +
          (vNorm - 0.5) * expandOffset +
          scrollNorm * 28;

        const isBrass = i % 7 === 3;
        const isCrimson = i % 5 === 1;
        const baseAlpha = isBrass
          ? 0.16 * edgeFade
          : isCrimson
            ? 0.2 * edgeFade
            : 0.072 * edgeFade;

        ctx.strokeStyle = isBrass
          ? `rgba(235, 226, 210, ${baseAlpha.toFixed(3)})`
          : isCrimson
            ? `rgba(209, 77, 74, ${baseAlpha.toFixed(3)})`
            : `rgba(242, 240, 236, ${baseAlpha.toFixed(3)})`;
        ctx.lineWidth = isCrimson || isBrass ? 1.15 : 0.85;

        ctx.beginPath();
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const x = u * w;

          // Multi-frequency standing contour harmonics
          const ridgeA = Math.sin(u * 4.6 + t + vNorm * 3.8) * 20;
          const ridgeB = Math.cos(u * 8.4 - t * 0.72 + vNorm * 6.2) * 9.5;
          const ridgeC = Math.sin(u * 2.1 + vNorm * 1.9 - t * 0.45) * 14;

          // Dynamic cursor magnetic field bending nearby elevation filaments
          let warp = 0;
          if (smoothX > -500) {
            const dist = Math.hypot(x - smoothX, baseY - smoothY);
            const radius = 210 + Math.min(90, smoothSpeed * 2.5);
            if (dist < radius) {
              const force = Math.pow(1 - dist / radius, 2);
              const dir = baseY >= smoothY ? 1 : -1;
              warp = dir * force * (34 + Math.min(28, smoothSpeed * 1.2));
            }
          }

          const y = baseY + ridgeA + ridgeB + ridgeC + warp;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Delicate drafting calibration ticks inside the field that highlight near cursor
      const step = w < 640 ? 96 : 128;
      for (let gx = step / 2; gx < w; gx += step) {
        for (let gy = step / 2; gy < h * 0.86; gy += step) {
          const d = smoothX > -500 ? Math.hypot(gx - smoothX, gy - smoothY) : 999;
          const near = Math.max(0, 1 - d / 190);
          const alpha = (0.045 + near * 0.24) * (1 - scrollNorm * 0.7);
          ctx.strokeStyle = near > 0.25
            ? `rgba(235, 226, 210, ${alpha.toFixed(3)})`
            : `rgba(242, 240, 236, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          const arm = 3 + near * 3;
          ctx.beginPath();
          ctx.moveTo(gx - arm, gy);
          ctx.lineTo(gx + arm, gy);
          ctx.moveTo(gx, gy - arm);
          ctx.lineTo(gx, gy + arm);
          ctx.stroke();
        }
      }
    };

    const onPointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const rect = canvas.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
    };

    const onScroll = () => {
      const heroH = Math.max(300, canvas.parentElement?.clientHeight || 680);
      scrollNorm = Math.max(0, Math.min(1, window.scrollY / heroH));
      if (reducedMotion) drawFrame(0);
    };

    resize();
    onScroll();
    drawFrame(0);

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    if (!reducedMotion) {
      const loop = (now) => {
        drawFrame(now);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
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
