import { useEffect, useRef, useState } from 'react';

const VERT_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_tex;
  uniform vec2 u_res;
  uniform vec2 u_texRes;
  uniform float u_time;

  // Deterministic high-frequency silver-halide emulsion noise (zero color shift)
  float grain(vec2 co, float t) {
    return fract(sin(dot(co + fract(t * 0.07), vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    // Aspect-preserving cover mapping from screen UV to photographic plate
    float screenAspect = u_res.x / max(1.0, u_res.y);
    float texAspect = u_texRes.x / max(1.0, u_texRes.y);
    vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
    vec2 coverScale = vec2(1.0);
    if (screenAspect > texAspect) {
      coverScale.y = texAspect / screenAspect;
    } else {
      coverScale.x = screenAspect / texAspect;
    }
    vec2 p = (uv - 0.5) * coverScale + 0.5;

    // Imperceptibly slow natural fluid swell along diagonal gravity axis
    float t = u_time;
    float w1 = sin(p.x * 5.2 + p.y * 3.1 + t * 0.24) * cos(p.y * 4.4 - t * 0.17);
    float w2 = sin(p.x * 11.4 - p.y * 8.6 + t * 0.31);
    vec2 refractUv = p + vec2(w1 * 0.0085 + w2 * 0.0028, w1 * 0.0055 - w2 * 0.0032);

    // Sample photograph cleanly within interior margin
    vec2 clampedUv = clamp(refractUv, 0.02, 0.98);
    vec3 texA = texture2D(u_tex, clampedUv).rgb;
    vec3 texB = texture2D(u_tex, clamp(clampedUv + vec2(0.0035, -0.0022), 0.02, 0.98)).rgb;

    // Darkroom silver-gelatin luminance curve (warm charcoal + soft silver highlights)
    float lumaA = dot(texA, vec3(0.299, 0.587, 0.114));
    float lumaB = dot(texB, vec3(0.299, 0.587, 0.114));
    float tone = mix(lumaA, lumaB, 0.35 + 0.2 * sin(t * 0.22 + p.x * 3.0));
    tone = smoothstep(0.14, 0.92, tone);
    tone = pow(tone, 1.38);

    // Asymmetric darkroom dodge & burn: calm deep shadow on lower-left behind title,
    // soft silver water sheen breathing across center-right and upper field
    float lightPool = smoothstep(1.15, 0.12, length((v_uv - vec2(0.68, 0.62)) * vec2(1.0, 1.25)));
    float titleQuiet = smoothstep(0.05, 0.72, length((v_uv - vec2(0.18, 0.22)) * vec2(0.95, 1.45)));
    float topEdge = smoothstep(1.0, 0.76, v_uv.y);
    float bottomFade = smoothstep(0.0, 0.26, v_uv.y);
    float sideFade = smoothstep(0.0, 0.14, v_uv.x) * smoothstep(1.0, 0.84, v_uv.x);

    float lum = tone * (0.16 + 0.42 * lightPool) * mix(0.46, 1.0, titleQuiet);
    lum *= topEdge * bottomFade * sideFade;

    // Subtle analog silver-halide emulsion grain
    float g = (grain(gl_FragCoord.xy, t) - 0.5) * 0.024;
    float finalVal = clamp(0.035 + lum + g, 0.0, 0.82);

    // Charcoal & warm silver-gelatin monochrome palette (#090909 base -> warm grey/silver ridges)
    vec3 shadow = vec3(0.035, 0.035, 0.035);
    vec3 silver = vec3(0.76, 0.745, 0.71);
    vec3 col = mix(shadow, silver, finalVal);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

/**
 * Dark analogue minimalism hero photograph stage:
 * renders an authentic close-up photograph of rippling water through a slow,
 * monochromatic silver-gelatin optical shader so it reads like a quietly breathing darkroom print.
 */
export default function HeroBackdrop() {
  const canvasRef = useRef(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, 'a_pos');
    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uTexRes = gl.getUniformLocation(prog, 'u_texRes');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uTex = gl.getUniformLocation(prog, 'u_tex');

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([9, 9, 9]));

    let cancelled = false;
    let rafId = null;
    let texW = 1280;
    let texH = 851;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(parent.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(parent.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const draw = (timeSec) => {
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(uTex, 0);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uTexRes, texW, texH);
      gl.uniform1f(uTime, timeSec);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const img = new Image();
    img.src = '/water-surface.jpg';
    img.onload = () => {
      if (cancelled) return;
      texW = img.naturalWidth || 1280;
      texH = img.naturalHeight || 851;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      resize();
      draw(0);
    };
    img.onerror = () => {
      if (!cancelled) setFallback(true);
    };

    resize();
    draw(0);
    window.addEventListener('resize', resize, { passive: true });

    const start = performance.now();
    if (!reducedMotion) {
      const tick = (now) => {
        if (cancelled) return;
        draw((now - start) * 0.001);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, []);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: '#090909',
          backgroundImage: 'url(/water-surface.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'grayscale(1) contrast(1.25) brightness(0.45)',
          opacity: 0.72,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
    );
  }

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
