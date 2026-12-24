import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { ASSET_CREDITS, LICENSE_URLS } from '../data/credits.js';

export default function CreditsApp() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background:
          'radial-gradient(ellipse 90% 60% at 50% 0%, rgba(72, 92, 128, 0.16) 0%, transparent 70%), #10141c',
        color: '#ebe2d2',
        fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
        padding: '32px 18px 72px',
        boxSizing: 'border-box',
      }}
    >
      <main
        style={{
          maxWidth: 780,
          margin: '0 auto',
          background: '#191f2a',
          border: '3px solid #0b0e14',
          boxShadow: 'inset 0 2px 0 #394458, inset 0 -2px 0 #0d1118, 0 0 0 2px #2c3545, 0 18px 48px rgba(0,0,0,0.55)',
          overflow: 'hidden',
        }}
      >
        {/* Header bar */}
        <header
          style={{
            padding: '20px 24px',
            background: 'linear-gradient(180deg, #252e3d 0%, #1c232f 100%)',
            borderBottom: '3px solid #0b0e14',
            boxShadow: 'inset 0 1px 0 #4d5c75',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontFamily: "'Micro 5', monospace", fontSize: 16, letterSpacing: '1px', color: '#f0cc78', marginBottom: 2 }}>
              NOMAD&apos;S LAND · ATTRIBUTIONS
            </div>
            <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.02em', color: '#f7f1e3' }}>
              Credits &amp; Licenses
            </h1>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <a
              href="/nomadsland/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                background: '#2a3446',
                border: '2px solid #0b0e14',
                boxShadow: 'inset 0 1px 0 #4e5d77',
                color: '#f5ebd6',
                textDecoration: 'none',
                fontFamily: "'Micro 5', monospace",
                fontSize: 16,
                letterSpacing: '0.5px',
              }}
            >
              <ArrowLeft size={13} /> PLAY GAME
            </a>
            <a
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                background: '#3d2a1b',
                border: '2px solid #0b0e14',
                boxShadow: 'inset 0 1px 0 #8a623f',
                color: '#f9e6b8',
                textDecoration: 'none',
                fontFamily: "'Micro 5', monospace",
                fontSize: 16,
                letterSpacing: '0.5px',
              }}
            >
              PORTFOLIO <ArrowUpRight size={13} />
            </a>
          </div>
        </header>

        <div style={{ padding: '22px 24px 28px' }}>
          <p style={{ margin: '0 0 24px', color: '#b8c0ce', fontSize: '0.94rem', lineHeight: 1.65 }}>
            All pixel-art tilesets, sprites, vehicles, and UI panels in Nomad&apos;s Land come from talented independent creators on OpenGameArt.org and itch.io. Fonts are self-hosted locally so browsing makes zero third-party font requests.
          </p>

          {ASSET_CREDITS.map((section) => (
            <section key={section.group} style={{ marginBottom: 24 }}>
              <h2
                style={{
                  fontFamily: "'Micro 5', monospace",
                  fontSize: 19,
                  letterSpacing: '0.8px',
                  color: '#f0cc78',
                  margin: '0 0 10px',
                  paddingBottom: 6,
                  borderBottom: '2px solid #2b3545',
                  textTransform: 'uppercase',
                }}
              >
                {section.group}
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {section.items.map((item) => {
                  const licUrl = LICENSE_URLS[item.license];
                  return (
                    <div
                      key={`${item.author}-${item.title}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        padding: '10px 12px',
                        background: '#131822',
                        border: '1px solid #2a3446',
                      }}
                    >
                      <div style={{ minWidth: 200, flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#f2ead9' }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#99a5b8', marginTop: 2 }}>
                          by <strong style={{ color: '#d5dde9', fontWeight: 500 }}>{item.author}</strong> · {item.source}
                          {item.note ? ` · ${item.note}` : ''}
                        </div>
                      </div>
                      {licUrl ? (
                        <a
                          href={licUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontFamily: "'IBM Plex Mono', monospace",
                            fontSize: '0.72rem',
                            color: item.license === 'CC0' ? '#9be8c2' : '#f2cf7e',
                            background: 'rgba(255,255,255,0.04)',
                            border: `1px solid ${item.license === 'CC0' ? 'rgba(155,232,194,0.35)' : 'rgba(242,207,126,0.35)'}`,
                            padding: '3px 8px',
                            textDecoration: 'none',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.license} ↗
                        </a>
                      ) : (
                        <span
                          style={{
                            fontFamily: "'IBM Plex Mono', monospace",
                            fontSize: '0.72rem',
                            color: '#b8c0ce',
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid #354156',
                            padding: '3px 8px',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.license}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          <div
            style={{
              marginTop: 28,
              paddingTop: 16,
              borderTop: '1px solid #2b3545',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: '0.74rem',
              color: '#8f9bad',
            }}
          >
            <span>No tracking cookies or analytics are used on this site.</span>
            <span>Contact form powered by Formspree.</span>
          </div>
        </div>
      </main>
    </div>
  );
}
