import { useEffect, useRef } from 'react';

/**
 * Distinct main-site background surface: warm architectural-cartographic elevation contours
 * and faint drafting grid crosshairs on dark obsidian-graphite (#090A09).
 * Intentionally distinct from Relatrix's 3D wireframe polyhedrons (exclusive to /relatrix/).
 */
export default function CartographicBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = null;
    let pointerX = 0.5;
    let pointerY = 0.35;
    let scrollNorm = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (timeMs) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const t = reducedMotion ? 0 : timeMs * 0.00018;
      const pxShift = (pointerX - 0.5) * 28;
      const pyShift = (pointerY - 0.5) * 20 - scrollNorm * 90;

      // Subtle architectural crosshairs at sparse intersections
      const step = w < 640 ? 96 : 128;
      ctx.strokeStyle = 'rgba(242, 240, 236, 0.045)';
      ctx.lineWidth = 1;
      for (let x = ((step / 2) + (pxShift * 0.25)) % step; x < w; x += step) {
        for (let y = ((step / 2) + (pyShift * 0.25)) % step; y < h; y += step) {
          ctx.beginPath();
          ctx.moveTo(x - 3, y);
          ctx.lineTo(x + 3, y);
          ctx.moveTo(x, y - 3);
          ctx.lineTo(x, y + 3);
          ctx.stroke();
        }
      }

      // Delicate flowing topographic ridge contours in muted sage & parchment hairlines
      const contourCount = 11;
      for (let i = 0; i < contourCount; i++) {
        const baseY = (i / (contourCount - 1)) * (h + 180) - 90 + ((pyShift * 0.35) % 120);
        const isAccent = i % 4 === 1;
        ctx.strokeStyle = isAccent
          ? 'rgba(142, 158, 90, 0.075)'
          : 'rgba(242, 240, 236, 0.036)';
        ctx.lineWidth = isAccent ? 1.1 : 0.85;
        ctx.beginPath();

        const segs = 28;
        for (let s = 0; s <= segs; s++) {
          const u = s / segs;
          const x = u * w;
          const wave =
            Math.sin(u * 4.2 + i * 0.65 + t) * 26 +
            Math.cos(u * 7.8 - i * 0.4 + t * 0.7) * 14 +
            Math.sin(u * 2.1 + pxShift * 0.015) * 18;
          const y = baseY + wave;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const onPointerMove = (e) => {
      if (reducedMotion) return;
      pointerX = e.clientX / Math.max(1, window.innerWidth);
      pointerY = e.clientY / Math.max(1, window.innerHeight);
    };

    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollNorm = window.scrollY / max;
      if (reducedMotion) drawFrame(0);
    };

    resize();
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
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        background:
          'radial-gradient(ellipse 85% 65% at 50% 18%, rgba(28, 34, 24, 0.24) 0%, rgba(9, 10, 9, 0.94) 68%, #070807 100%)',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
    </div>
  );
}
