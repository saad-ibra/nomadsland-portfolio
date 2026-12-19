import { useEffect, useRef } from 'react';

const CURSOR_CSS = `
  @media (hover: hover) and (pointer: fine) {
    html.pf-custom-cursor,
    html.pf-custom-cursor * {
      cursor: none !important;
    }
  }

  .pf-cur-root {
    position: fixed;
    inset: 0;
    z-index: 99990;
    pointer-events: none;
    overflow: hidden;
    opacity: 0;
    transition: opacity 0.22s ease;
  }

  html.pf-custom-cursor .pf-cur-root {
    opacity: 1;
  }

  .pf-cur-trail,
  .pf-cur-lead {
    position: fixed;
    top: 0;
    left: 0;
    pointer-events: none;
    will-change: transform;
  }

  .pf-cur-ghost {
    position: fixed;
    top: 0;
    left: 0;
    width: 6px;
    height: 6px;
    margin: -3px 0 0 -3px;
    border-radius: 50%;
    border: 1px solid rgba(209, 77, 74, 0.55);
    pointer-events: none;
    will-change: transform, opacity;
  }

  .pf-cur-shape {
    display: none;
    transform-origin: center;
    transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.16s ease;
  }

  .pf-cur-root[data-shape="default"] .pf-shape-default,
  .pf-cur-root[data-shape="hero"] .pf-shape-hero,
  .pf-cur-root[data-shape="retro"] .pf-shape-retro,
  .pf-cur-root[data-shape="action"] .pf-shape-action,
  .pf-cur-root[data-shape="sketch"] .pf-shape-sketch,
  .pf-cur-root[data-shape="graph"] .pf-shape-graph,
  .pf-cur-root[data-shape="telemetry"] .pf-shape-telemetry,
  .pf-cur-root[data-shape="text"] .pf-shape-text {
    display: block;
  }

  /* Retro pixel glove grab vs pointer swap when dragging Nomad's Land map */
  .pf-cur-root[data-shape="retro"] .pf-retro-grab {
    display: none;
  }
  .pf-cur-root[data-shape="retro"][data-pressed="true"] .pf-retro-point {
    display: none;
  }
  .pf-cur-root[data-shape="retro"][data-pressed="true"] .pf-retro-grab {
    display: block;
  }

  .pf-cur-root[data-pressed="true"] .pf-shape-action {
    transform: scale(0.84) rotate(45deg);
  }

  .pf-cur-root[data-pressed="true"] .pf-shape-default,
  .pf-cur-root[data-pressed="true"] .pf-shape-hero,
  .pf-cur-root[data-pressed="true"] .pf-shape-graph {
    transform: scale(0.86);
  }

  .pf-cur-root[data-shape="hero"] .pf-cur-trail {
    mix-blend-mode: difference;
  }

  @keyframes pfCurSpinSlow {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @keyframes pfCurPulseRing {
    0% {
      transform: translate(-50%, -50%) scale(0.45);
      opacity: 0.95;
    }
    100% {
      transform: translate(-50%, -50%) scale(2.15);
      opacity: 0;
    }
  }

  @keyframes pfPixelBlink {
    0%, 49% { opacity: 1; }
    50%, 100% { opacity: 0.2; }
  }

  .pf-cur-spin {
    animation: pfCurSpinSlow 9s linear infinite;
    transform-origin: center;
  }

  .pf-cur-ripple {
    position: fixed;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 1.5px solid #d14d4a;
    pointer-events: none;
    animation: pfCurPulseRing 0.48s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  .pf-cur-ripple--retro {
    width: 18px;
    height: 18px;
    border-radius: 0;
    border: 2px solid #f6e09a;
    box-shadow: 0 0 0 1px #14161b;
  }
`;

function resolveCursorShape(target, defaultShape) {
  if (!target || typeof target.closest !== 'function') return defaultShape;

  // Nomad's Land map gets strict priority so pointer stays retro everywhere inside the island map
  const retroZone = target.closest('[data-cursor="retro"]');
  if (retroZone) return 'retro';

  // Interactive links, buttons, tabs, radio labels & form controls
  if (
    target.closest(
      'a, button, [role="button"], label.pf-radio-label, .pf-waypoint-tab, .pf-inline-action'
    )
  ) {
    return 'action';
  }

  // Readable prose / inputs get crisp caliper I-beam
  if (target.closest('input, textarea, p')) {
    return 'text';
  }

  const zone = target.closest('[data-cursor]');
  if (zone) {
    const val = zone.getAttribute('data-cursor');
    if (val) return val;
  }

  return defaultShape;
}

/**
 * Kinetic multi-shape mouse cursor that responds to pointer velocity, click ripples,
 * and transitions smoothly between fine-art drafting calipers, darkroom lens, geometric diamond,
 * and a 16-bit pixel RPG gauntlet pointer inside Nomad's Land.
 */
export default function DynamicCursor({ defaultShape = 'default' }) {
  const rootRef = useRef(null);
  const leadRef = useRef(null);
  const trailRef = useRef(null);
  const ghostRefs = useRef([]);
  const ripplesRef = useRef(null);

  useEffect(() => {
    const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!fineMq.matches) return undefined;

    const root = rootRef.current;
    const lead = leadRef.current;
    const trail = trailRef.current;
    if (!root || !lead || !trail) return undefined;

    let active = false;
    let rafId = null;
    let mx = -200;
    let my = -200;
    let sx = -200;
    let sy = -200;
    let currentShape = defaultShape;
    let lastAngle = 0;

    const history = [
      { x: -200, y: -200 },
      { x: -200, y: -200 },
      { x: -200, y: -200 },
    ];

    const setShape = (shape) => {
      if (shape === currentShape) return;
      currentShape = shape;
      root.setAttribute('data-shape', shape);
    };

    const spawnRipple = (x, y, shape) => {
      if (!ripplesRef.current) return;
      const el = document.createElement('div');
      el.className = shape === 'retro' ? 'pf-cur-ripple pf-cur-ripple--retro' : 'pf-cur-ripple';
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      ripplesRef.current.appendChild(el);
      setTimeout(() => el.remove(), 520);
    };

    const onPointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
      if (!active) {
        active = true;
        sx = mx;
        sy = my;
        document.documentElement.classList.add('pf-custom-cursor');
      }
      lead.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      setShape(resolveCursorShape(e.target, defaultShape));
    };

    const onPointerDown = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      root.setAttribute('data-pressed', 'true');
      spawnRipple(e.clientX, e.clientY, currentShape);
    };

    const onPointerUp = () => {
      root.removeAttribute('data-pressed');
    };

    const onMouseLeave = () => {
      active = false;
      document.documentElement.classList.remove('pf-custom-cursor');
    };

    const loop = () => {
      const dx = mx - sx;
      const dy = my - sy;
      sx += dx * 0.22;
      sy += dy * 0.22;

      const speed = Math.hypot(dx, dy);
      if (speed > 0.6) {
        lastAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
      }

      if (currentShape === 'retro') {
        // Snap crisp pixel cursor directly to pointer coordinates without blur or rotation skew
        trail.style.transform = `translate3d(${Math.round(mx)}px, ${Math.round(my)}px, 0)`;
        lead.style.opacity = '0';
      } else {
        lead.style.opacity = '1';
        const stretch = Math.min(0.45, speed * 0.018);
        const sxScale = (1 + stretch).toFixed(3);
        const syScale = (1 - stretch * 0.48).toFixed(3);
        const rot = speed > 0.6 ? lastAngle.toFixed(1) : '0';
        const useStretch = currentShape === 'default' || currentShape === 'telemetry';
        trail.style.transform = useStretch
          ? `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) rotate(${rot}deg) scale(${sxScale}, ${syScale})`
          : `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
      }

      // Dynamic velocity wake beads behind cursor
      for (let i = history.length - 1; i > 0; i--) {
        history[i].x += (history[i - 1].x - history[i].x) * 0.45;
        history[i].y += (history[i - 1].y - history[i].y) * 0.45;
      }
      history[0].x += (sx - history[0].x) * 0.55;
      history[0].y += (sy - history[0].y) * 0.55;

      ghostRefs.current.forEach((gEl, idx) => {
        if (!gEl) return;
        const hideWake = currentShape === 'retro' || speed < 1.2 || !active;
        const alpha = hideWake ? 0 : Math.min(0.65, (speed / 24) * (0.65 - idx * 0.18));
        gEl.style.opacity = alpha.toFixed(2);
        gEl.style.transform = `translate3d(${history[idx].x.toFixed(1)}px, ${history[idx].y.toFixed(1)}px, 0) scale(${(1 - idx * 0.22).toFixed(2)})`;
      });

      rafId = requestAnimationFrame(loop);
    };

    root.setAttribute('data-shape', defaultShape);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    rafId = requestAnimationFrame(loop);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.documentElement.classList.remove('pf-custom-cursor');
    };
  }, [defaultShape]);

  return (
    <>
      <style>{CURSOR_CSS}</style>
      <div ref={rootRef} className="pf-cur-root" aria-hidden="true">
        <div ref={ripplesRef} />

        {/* Dynamic velocity wake dots */}
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            ref={(el) => { ghostRefs.current[i] = el; }}
            className="pf-cur-ghost"
            style={{ opacity: 0 }}
          />
        ))}

        {/* Elastic outer morphing assembly */}
        <div ref={trailRef} className="pf-cur-trail">
          {/* 1. Default Dynamic Kinetic Caliper */}
          <svg className="pf-cur-shape pf-shape-default" width="38" height="38" viewBox="0 0 38 38" style={{ margin: '-19px 0 0 -19px' }}>
            <circle cx="19" cy="19" r="14" fill="none" stroke="rgba(242,240,236,0.34)" strokeWidth="1" strokeDasharray="3 5" className="pf-cur-spin" />
            <path d="M19 2V7 M19 31V36 M2 19H7 M31 19H36" stroke="#c4a84e" strokeWidth="1.2" />
          </svg>

          {/* 2. Hero Darkroom Optical Vernier Lens */}
          <svg className="pf-cur-shape pf-shape-hero" width="60" height="60" viewBox="0 0 60 60" style={{ margin: '-30px 0 0 -30px' }}>
            <circle cx="30" cy="30" r="24" fill="rgba(242, 240, 236, 0.14)" stroke="rgba(242, 240, 236, 0.9)" strokeWidth="1.2" />
            <circle cx="30" cy="30" r="28" fill="none" stroke="rgba(196, 168, 78, 0.65)" strokeWidth="1" strokeDasharray="2 7" className="pf-cur-spin" />
            <path d="M30 2V10 M30 50V58 M2 30H10 M50 30H58" stroke="rgba(242, 240, 236, 0.85)" strokeWidth="1.1" />
          </svg>

          {/* 3. Nomad's Land 16-bit Pixel RPG Pointer + Gauntlet Grab */}
          <div className="pf-cur-shape pf-shape-retro" style={{ margin: '-2px 0 0 -2px', imageRendering: 'pixelated', filter: 'drop-shadow(0 2px 0 rgba(9, 10, 14, 0.65))' }}>
            <svg className="pf-retro-point" width="34" height="34" viewBox="0 0 14 14" shapeRendering="crispEdges">
              {/* Crisp pixel staircase black outline + golden Zelda gauntlet pointer */}
              <polygon points="1,1 2,1 2,2 4,2 4,3 6,3 6,4 8,4 8,5 10,5 10,6 11,6 11,8 8,8 8,9 9,9 9,12 7,12 7,10 6,10 6,9 4,9 4,11 2,11 2,7 1,7" fill="#14161b" />
              <polygon points="2,2 3,2 3,3 5,3 5,4 7,4 7,5 9,5 9,6 10,6 10,7 7,7 7,9 8,9 8,11 7,11 7,9 5,9 5,8 3,8 3,10 2,10" fill="#f6e09a" />
              <rect x="2" y="2" width="2" height="5" fill="#fff9e2" />
              <rect x="5" y="7" width="3" height="1" fill="#c49434" />
              <rect x="11" y="2" width="2" height="2" fill="#f6e09a" style={{ animation: 'pfPixelBlink 0.7s step-end infinite' }} />
            </svg>
            <svg className="pf-retro-grab" width="34" height="34" viewBox="0 0 14 14" shapeRendering="crispEdges">
              {/* Clenched pixel fist while dragging map */}
              <rect x="3" y="2" width="8" height="9" fill="#14161b" />
              <rect x="2" y="4" width="10" height="6" fill="#14161b" />
              <rect x="4" y="3" width="6" height="7" fill="#f6e09a" />
              <rect x="3" y="5" width="8" height="4" fill="#e5c878" />
              <rect x="4" y="3" width="2" height="3" fill="#fff9e2" />
              <rect x="6" y="4" width="1" height="2" fill="#14161b" />
              <rect x="8" y="4" width="1" height="2" fill="#14161b" />
              <rect x="4" y="10" width="6" height="2" fill="#c49434" />
            </svg>
          </div>

          {/* 4. Action / Interactive Target Framing Brackets (ivory + brass for crimson CTA contrast) */}
          <svg className="pf-cur-shape pf-shape-action" width="44" height="44" viewBox="0 0 44 44" style={{ margin: '-22px 0 0 -22px', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.65))' }}>
            <path d="M12 6H6V12 M32 6H38V12 M12 38H6V32 M32 38H38V32" fill="none" stroke="#f6f3ec" strokeWidth="1.9" />
            <polygon points="22,16 28,22 22,28 16,22" fill="none" stroke="#c4a84e" strokeWidth="1.4" className="pf-cur-spin" />
          </svg>

          {/* 5. Sketch Fountain Nib / Drafting Stylus */}
          <svg className="pf-cur-shape pf-shape-sketch" width="34" height="34" viewBox="0 0 34 34" style={{ margin: '-17px 0 0 -17px' }}>
            <polygon points="17,3 24,17 17,31 10,17" fill="none" stroke="#c4a84e" strokeWidth="1.2" />
            <line x1="17" y1="3" x2="17" y2="17" stroke="rgba(242,240,236,0.75)" strokeWidth="1" />
            <circle cx="17" cy="17" r="2" fill="#f2f0ec" />
          </svg>

          {/* 6. Relatrix 3D Wireframe Geometric Cursor */}
          <svg className="pf-cur-shape pf-shape-graph" width="42" height="42" viewBox="0 0 42 42" style={{ margin: '-21px 0 0 -21px' }}>
            <g className="pf-cur-spin">
              <polygon points="21,4 36,21 21,38 6,21" fill="none" stroke="#8E9E5A" strokeWidth="1.2" />
              <line x1="21" y1="4" x2="21" y2="38" stroke="rgba(196,168,78,0.45)" strokeWidth="1" />
              <line x1="6" y1="21" x2="36" y2="21" stroke="rgba(196,168,78,0.45)" strokeWidth="1" />
              <circle cx="21" cy="4" r="2" fill="#EAB308" />
              <circle cx="36" cy="21" r="2" fill="#8E9E5A" />
            </g>
          </svg>

          {/* 7. Telemetry Caliper Crosshair */}
          <svg className="pf-cur-shape pf-shape-telemetry" width="32" height="32" viewBox="0 0 32 32" style={{ margin: '-16px 0 0 -16px' }}>
            <path d="M9 5H5V27H9 M23 5H27V27H23" fill="none" stroke="rgba(209,77,74,0.8)" strokeWidth="1.3" />
            <line x1="12" y1="16" x2="20" y2="16" stroke="#c4a84e" strokeWidth="1.2" />
          </svg>

          {/* 8. Editorial Serif Text Caliper I-Beam */}
          <svg className="pf-cur-shape pf-shape-text" width="18" height="28" viewBox="0 0 18 28" style={{ margin: '-14px 0 0 -9px' }}>
            <line x1="9" y1="3" x2="9" y2="25" stroke="#f2f0ec" strokeWidth="1.2" />
            <line x1="4" y1="3" x2="14" y2="3" stroke="#c4a84e" strokeWidth="1.3" />
            <line x1="4" y1="25" x2="14" y2="25" stroke="#c4a84e" strokeWidth="1.3" />
          </svg>
        </div>

        {/* 0ms Precision Center Anchor */}
        <div ref={leadRef} className="pf-cur-lead">
          <div
            style={{
              width: 5,
              height: 5,
              margin: '-2.5px 0 0 -2.5px',
              background: '#d14d4a',
              borderRadius: '50%',
              boxShadow: '0 0 8px rgba(209, 77, 74, 0.7)',
            }}
          />
        </div>
      </div>
    </>
  );
}
