import React, { useEffect, useId, useRef, useState } from 'react';
import { useForm, ValidationError } from '@formspree/react';
import { rpgFrameStyle, StoneCornerBolts } from './ui/DialogueBox';

const CATEGORIES = [
  { id: 'review', label: '[*] REVIEW', activeBg: '#a67c22', activeBorder: '#5a3d0c' },
  { id: 'comment', label: '[>] COMMENT', activeBg: '#366899', activeBorder: '#1b3959' },
  { id: 'complaint', label: '[!] COMPLAINT', activeBg: '#a83232', activeBorder: '#591616' },
  { id: 'tip', label: '[?] TIP', activeBg: '#2b7a3d', activeBorder: '#144420' },
];

function PixelMailbox({ size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ imageRendering: 'pixelated', flexShrink: 0 }} aria-hidden="true">
      <rect x="14" y="16" width="4" height="14" fill="#6b4a2e" stroke="#14161b" strokeWidth="1" />
      <rect x="10" y="28" width="12" height="3" fill="#5a3a2a" stroke="#14161b" strokeWidth="1" />
      <rect x="6" y="6" width="20" height="12" rx="1" fill="#3060a0" stroke="#14161b" strokeWidth="2" />
      <ellipse cx="16" cy="6" rx="10" ry="4" fill="#3a70b0" stroke="#14161b" strokeWidth="2" />
      <rect x="10" y="10" width="12" height="2" fill="#0a1a2c" />
      <rect x="26" y="4" width="2" height="10" fill="#4a4a4a" />
      <polygon points="28,4 34,7 28,10" fill="#d84040" stroke="#14161b" strokeWidth="1" />
      <rect x="11" y="8" width="5" height="1" fill="#f4e8d0" opacity="0.8" />
    </svg>
  );
}

/**
 * Full-viewport 16-bit wooden Post Office interior rendered with Nomad's Land's actual tilesets
 * so /contact/ visually feels like walking into an in-game room.
 */
function PostOfficeBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const sources = [
      '/assets/tilesets/indoors_rpg.png',
      '/assets/tilesets/buildings_rpg.png',
      '/assets/tilesets/floors_rpg.png',
      '/assets/tilesets/interior16.png',
      '/assets/tilesets/overworld_zelda.png',
    ];

    const imgs = Array.from({ length: sources.length }, () => null);
    let loaded = 0;

    const drawRoom = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scale = vw < 640 ? 2 : 3;
      const cw = Math.ceil(vw / scale);
      const ch = Math.ceil(vh / scale);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      const TILE = 32;
      const cols = Math.ceil(cw / TILE);
      const rows = Math.ceil(ch / TILE);

      // Base warm plank timber color while sprites decode
      ctx.fillStyle = '#533522';
      ctx.fillRect(0, 0, cw, ch);

      const [ir, br, floors, i16] = imgs;
      if (ir && br && floors) {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = c * TILE;
            const y = r * TILE;
            if (r === 0) {
              // Dark timber cornice border along top
              ctx.fillStyle = '#241710';
              ctx.fillRect(x, y, TILE, TILE);
              ctx.fillStyle = '#3a2417';
              ctx.fillRect(x, y + TILE - 4, TILE, 4);
            } else if (r === 1) {
              // Warm wooden wainscot wall matching Nomadshome
              const wc = c % 2 === 0 ? 5 : 6;
              ctx.drawImage(br, wc * 16, 20 * 16, 16, 16, x, y, TILE, TILE);
            } else {
              // Warm wooden floorboards matching Nomadshome
              const fc = 4 + ((c + r) % 2);
              const fr = 16 + (r % 2);
              ctx.drawImage(ir, fc * 16, fr * 16, 16, 16, x, y, TILE, TILE);
            }
          }
        }

        // Woven crimson-and-gold Post Office rug centered beneath the desk
        const rugCols = Math.min(cols - 2, 10);
        const rugRows = Math.min(rows - 3, 6);
        if (rugCols >= 4 && rugRows >= 3) {
          const startC = Math.floor((cols - rugCols) / 2);
          const startR = Math.max(2, Math.floor((rows - rugRows) / 2));
          for (let rr = 0; rr < rugRows; rr++) {
            for (let cc = 0; cc < rugCols; cc++) {
              const sc = cc === 0 ? 7 : cc === rugCols - 1 ? 10 : 8 + (cc % 2);
              const sr = rr === 0 ? 9 : rr === rugRows - 1 ? 12 : 10 + (rr % 2);
              ctx.drawImage(floors, sc * 16, sr * 16, 16, 16, (startC + cc) * TILE, (startR + rr) * TILE, TILE, TILE);
            }
          }
        }

        // Two cottage sunlit windows + amber light beams along wainscot wall
        if (i16 && cols >= 6) {
          const winSpots = [Math.floor(cols * 0.25), Math.floor(cols * 0.72)];
          for (const wc of winSpots) {
            const wx = wc * TILE;
            const wy = TILE;
            ctx.drawImage(i16, 136, 2, 32, 39, wx, wy, TILE, TILE);
            ctx.fillStyle = 'rgba(255, 228, 155, 0.14)';
            ctx.beginPath();
            ctx.moveTo(wx + 2, wy + TILE);
            ctx.lineTo(wx + TILE - 2, wy + TILE);
            ctx.lineTo(wx + TILE + 18, wy + TILE * 4);
            ctx.lineTo(wx - 18, wy + TILE * 4);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Soft warm vignette framing so the foreground parchment ledger leads the eye
      const grad = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.15, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
      grad.addColorStop(0, 'rgba(12, 10, 8, 0.25)');
      grad.addColorStop(1, 'rgba(8, 7, 6, 0.78)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);
    };

    sources.forEach((src, i) => {
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        imgs[i] = img;
        loaded += 1;
        if (loaded === sources.length) drawRoom();
      };
      img.src = src;
    });

    drawRoom();
    window.addEventListener('resize', drawRoom, { passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener('resize', drawRoom);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
        imageRendering: 'pixelated',
      }}
    />
  );
}

const navBtnStyle = {
  ...rpgFrameStyle('slab', { compact: true }),
  borderRadius: 4,
  overflow: 'hidden',
  fontFamily: "'Micro 5', monospace",
  fontSize: 18,
  lineHeight: 1,
  padding: '6px 12px',
  textDecoration: 'none',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  color: '#f6e09a',
  textShadow: '1px 1px 0 #14161b',
  cursor: 'pointer',
};

export default function ContactApp() {
  const [state, handleSubmit] = useForm('mljrjbde');
  const [category, setCategory] = useState('tip');
  const nameId = useId();
  const emailId = useId();
  const messageId = useId();

  useEffect(() => {
    document.body.style.backgroundColor = '#1e1510';
    document.body.style.margin = '0';
    document.body.style.color = '#f4e8d0';
    document.body.classList.add('no-crt');
    return () => {
      document.body.classList.remove('no-crt');
    };
  }, []);

  return (
    <div
      style={{
        minHeight: '100dvh',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Micro 5', monospace",
        padding: '64px 16px 36px',
        boxSizing: 'border-box',
      }}
    >
      <PostOfficeBackdrop />

      {/* Subtle CRT micro-scanlines matching Nomad's Land */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9998,
          pointerEvents: 'none',
          background:
            'repeating-linear-gradient(0deg, rgba(0,0,0,0.05), rgba(0,0,0,0.05) 1px, transparent 1px, transparent 2px)',
        }}
      />

      <style>{`
        .nl-post-input {
          width: 100%;
          min-height: 44px;
          padding: 8px 12px;
          box-sizing: border-box;
          border: 2px solid #3a2315;
          border-radius: 2px;
          background: #fffcf5;
          font-family: 'Micro 5', monospace;
          font-size: 20px;
          line-height: 1.25;
          color: #18110b;
          box-shadow: inset 2px 2px 0 rgba(58, 35, 21, 0.12);
        }
        .nl-post-input:focus-visible {
          outline: 2px solid #c4a84e;
          outline-offset: 2px;
          border-color: #2b1a0e;
        }
        .nl-post-input::placeholder {
          color: #8b7b66;
        }
        .nl-post-input:user-invalid {
          border-color: #a83232;
        }
      `}</style>

      {/* Top In-Game Navigation Bar matching Nomad's Land carved stone buttons */}
      <nav
        aria-label="Game navigation"
        style={{
          position: 'fixed',
          top: 12,
          left: 12,
          right: 12,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          zIndex: 50,
          pointerEvents: 'none',
        }}
      >
        <a href="/" style={{ ...navBtnStyle, pointerEvents: 'auto' }}>
          ◀ MENU
        </a>
        <a href="/nomadsland/" style={{ ...navBtnStyle, pointerEvents: 'auto', color: '#f3efe4' }}>
          VILLAGE ▶
        </a>
      </nav>

      {/* Chiseled Granite Post Office Console + Parchment Dispatch Sheet */}
      <main style={{ position: 'relative', zIndex: 10, width: '100%', maxWidth: 480 }}>
        <div
          style={{
            ...rpgFrameStyle('slab'),
            borderRadius: 6,
            padding: 12,
            position: 'relative',
          }}
        >
          <StoneCornerBolts />

          {/* Carved Stone Header Plinth (replaces macOS traffic-light bar) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '6px 10px 10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <PixelMailbox size={36} />
              <div>
                <h1
                  style={{
                    margin: 0,
                    fontSize: 28,
                    lineHeight: 0.95,
                    color: '#f6e09a',
                    letterSpacing: 1,
                    textShadow: '2px 2px 0 #14161b',
                  }}
                >
                  NOMADSLAND POST OFFICE
                </h1>
                <p style={{ margin: '2px 0 0', fontSize: 16, color: '#cbd3df', lineHeight: 1 }}>
                  DROP A LETTER FOR SAAD IBRA
                </p>
              </div>
            </div>
          </div>

          {/* Warm Aged Parchment Sheet inside Stone Bezel */}
          <div
            style={{
              background: '#f4e8d0',
              border: '3px solid #2b1a0e',
              borderRadius: 3,
              padding: '18px 18px 20px',
              color: '#22160c',
              boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.6)',
            }}
          >
            {state.succeeded ? (
              <div role="status" aria-live="polite" style={{ textAlign: 'center', paddingBlock: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
                  <PixelMailbox size={56} />
                </div>
                <h2 style={{ fontSize: 32, color: '#2b7a3d', margin: '0 0 8px', letterSpacing: 1 }}>
                  MESSAGE DELIVERED!
                </h2>
                <p style={{ fontSize: 20, color: '#3a2315', margin: '0 0 20px', lineHeight: 1.2 }}>
                  Your letter has been stamped at the Nomad’s Land Post Office.
                  <br />
                  I’ll write back soon!
                </p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    style={{
                      fontFamily: "'Micro 5', monospace",
                      fontSize: 20,
                      background: '#fffaf0',
                      color: '#22160c',
                      padding: '8px 18px',
                      border: '2px solid #22160c',
                      borderRadius: 3,
                      cursor: 'pointer',
                      boxShadow: '2px 2px 0 #22160c',
                    }}
                  >
                    [ SEND ANOTHER ]
                  </button>
                  <a
                    href="/nomadsland/"
                    style={{
                      fontFamily: "'Micro 5', monospace",
                      fontSize: 20,
                      background: '#2b7a3d',
                      color: '#fff',
                      padding: '8px 18px',
                      border: '2px solid #144420',
                      borderRadius: 3,
                      textDecoration: 'none',
                      boxShadow: '2px 2px 0 #144420',
                    }}
                  >
                    [ ENTER VILLAGE ] →
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
                  <legend
                    style={{
                      fontSize: 18,
                      fontWeight: 'bold',
                      marginBottom: 6,
                      padding: 0,
                      color: '#3a2315',
                      letterSpacing: 0.6,
                    }}
                  >
                    STAMP CATEGORY
                  </legend>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                    {CATEGORIES.map((cat) => {
                      const selected = category === cat.id;
                      return (
                        <label
                          key={cat.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minHeight: 42,
                            padding: '6px 8px',
                            borderRadius: 3,
                            background: selected ? cat.activeBg : '#fffaf0',
                            color: selected ? '#fff' : '#2c1c10',
                            border: `2px solid ${selected ? cat.activeBorder : '#3a2315'}`,
                            boxShadow: selected ? 'inset 2px 2px 0 rgba(255,255,255,0.22)' : '2px 2px 0 rgba(43,26,14,0.28)',
                            fontSize: 18,
                            letterSpacing: 0.5,
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="radio"
                            name="category"
                            value={cat.id}
                            checked={selected}
                            onChange={() => setCategory(cat.id)}
                            style={{
                              position: 'absolute',
                              clipPath: 'inset(50%)',
                              width: 1,
                              height: 1,
                              overflow: 'hidden',
                            }}
                          />
                          {cat.label}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div>
                  <label htmlFor={nameId} style={{ display: 'block', fontSize: 18, fontWeight: 'bold', marginBottom: 4, color: '#3a2315' }}>
                    YOUR NAME *
                  </label>
                  <input
                    id={nameId}
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    enterKeyHint="next"
                    className="nl-post-input"
                    placeholder="What should I call you?"
                  />
                  <ValidationError field="name" prefix="Name" errors={state.errors} style={{ fontSize: 15, color: '#a83232', marginTop: 4, display: 'block' }} />
                </div>

                <div>
                  <label htmlFor={emailId} style={{ display: 'block', fontSize: 18, fontWeight: 'bold', marginBottom: 4, color: '#3a2315' }}>
                    YOUR CONTACT *
                  </label>
                  <input
                    id={emailId}
                    name="email"
                    type="text"
                    required
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    className="nl-post-input"
                    placeholder="Email, phone, or handle"
                  />
                  <ValidationError field="email" prefix="Contact" errors={state.errors} style={{ fontSize: 15, color: '#a83232', marginTop: 4, display: 'block' }} />
                </div>

                <div>
                  <label htmlFor={messageId} style={{ display: 'block', fontSize: 18, fontWeight: 'bold', marginBottom: 4, color: '#3a2315' }}>
                    YOUR LETTER *
                  </label>
                  <textarea
                    id={messageId}
                    name="message"
                    required
                    rows={4}
                    className="nl-post-input"
                    placeholder="Write your review, comment, complaint, or tip..."
                    style={{ minHeight: 112, resize: 'vertical' }}
                  />
                  <ValidationError field="message" prefix="Message" errors={state.errors} style={{ fontSize: 15, color: '#a83232', marginTop: 4, display: 'block' }} />
                </div>

                <button
                  type="submit"
                  disabled={state.submitting}
                  style={{
                    fontFamily: "'Micro 5', monospace",
                    fontSize: 22,
                    minHeight: 48,
                    background: state.submitting ? '#665b50' : '#3a2315',
                    color: '#f6e09a',
                    padding: '10px 16px',
                    border: '2px solid #14161b',
                    borderRadius: 3,
                    cursor: state.submitting ? 'wait' : 'pointer',
                    boxShadow: 'inset 2px 2px 0 #5b3b26, 3px 3px 0 #14161b',
                    letterSpacing: 1.5,
                    marginTop: 2,
                  }}
                >
                  {state.submitting ? '[ DISPATCHING... ]' : '[ SEND LETTER ]'}
                </button>

                {state.errors && state.errors.length > 0 && (
                  <div role="alert" style={{ fontSize: 16, color: '#a83232', textAlign: 'center', background: '#fff0f0', padding: 8, border: '2px solid #a83232' }}>
                    Failed to send. Please check your details and try again.
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
