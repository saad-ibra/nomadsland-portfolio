import { ArrowUpRight, Bookmark, Book, Camera, Edit2, Folder, Globe, Highlighter, List, Smartphone, Terminal } from 'lucide-react';

const ENTRY_NODES = [
  { name: 'Opinions', icon: Edit2, color: '#8E9E5A' },
  { name: 'Templates', icon: List, color: '#7E6A8C' },
  { name: 'Annotations', icon: Highlighter, color: '#C47A5A' },
  { name: 'Bookmarks', icon: Bookmark, color: '#C4A84E' },
  { name: 'Lookups', icon: Book, color: '#BF5A6A' },
  { name: 'Vision', icon: Camera, color: '#5A9E8C' },
];

export default function RelatrixShowcase({ nested = false }) {
  const Container = nested ? 'article' : 'section';
  const Heading = nested ? 'h3' : 'h2';

  return (
    <Container
      id="relatrix"
      className={nested ? undefined : 'pf-section'}
      style={
        nested
          ? {
              marginTop: 'clamp(2.5rem, 5vw, 4rem)',
              paddingTop: 'clamp(2.25rem, 4.5vw, 3.5rem)',
              borderTop: '1px solid var(--border)',
              scrollMarginTop: '4.5rem',
            }
          : undefined
      }
      aria-labelledby="relatrix-heading"
    >
      <div className="pf-split-editorial">
        {/* Embedded Architectural Specimen mirroring Relatrix's visual grammar inside an isolated frame */}
        <div
          data-cursor="graph"
          className="pf-frame"
          style={{
            padding: 'clamp(1.5rem, 3vw, 2.25rem)',
            background: '#050505',
            borderColor: 'rgba(242, 240, 236, 0.14)',
            position: 'relative',
            overflow: 'clip',
          }}
        >
          {/* Subtle coordinate grid specific to specimen diagram */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
              pointerEvents: 'none',
            }}
          />

          <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '1.1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <img
                src="https://raw.githubusercontent.com/saad-ibra/gray-matter/main/core/designsystem/src/main/res/drawable/app_logo_full.png"
                alt="Relatrix application emblem"
                width={44}
                height={44}
                style={{
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.16)',
                  boxShadow: '0 0 24px rgba(142, 158, 90, 0.25)',
                }}
              />
              <div style={{ textAlign: 'start' }}>
                <div style={{ fontWeight: 700, fontSize: '1.1rem', letterSpacing: '-0.02em' }}>Relatrix</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-subtle)' }}>
                  gray-matter · Kotlin / Compose
                </div>
              </div>
            </div>

            {/* Topic -> Resource -> 6 Entry Types schema */}
            <div style={{ width: '100%', paddingBlock: '0.75rem 0.25rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.4rem 0.85rem', borderRadius: 6, border: '1px solid rgba(234, 179, 8, 0.45)', background: 'rgba(234, 179, 8, 0.08)', color: '#EAB308', fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.08em' }}>
                <Folder size={13} /> TOPIC FOLDER
              </div>
              <div aria-hidden="true" style={{ width: 1, height: 18, background: 'rgba(242, 240, 236, 0.22)' }} />
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.4rem 0.85rem', borderRadius: 6, border: '1px solid rgba(242, 240, 236, 0.35)', background: 'rgba(255, 255, 255, 0.05)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.08em' }}>
                <Globe size={13} /> RESOURCE / PDF
              </div>
              <div aria-hidden="true" style={{ width: '76%', height: 14, borderTop: '1px solid rgba(242, 240, 236, 0.2)', borderLeft: '1px solid rgba(242, 240, 236, 0.2)', borderRight: '1px solid rgba(242, 240, 236, 0.2)', marginTop: 10 }} />

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '0.55rem',
                  width: '100%',
                  marginTop: '0.45rem',
                }}
              >
                {ENTRY_NODES.map((node) => {
                  const Icon = node.icon;
                  return (
                    <div
                      key={node.name}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.6rem 0.4rem',
                        borderRadius: 6,
                        border: `1px solid ${node.color}44`,
                        background: `${node.color}12`,
                      }}
                    >
                      <Icon size={15} color={node.color} strokeWidth={1.6} />
                      <span style={{ fontSize: '0.72rem', fontWeight: 600, color: node.color }}>{node.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-subtle)', borderTop: '1px solid var(--border)', width: '100%', paddingTop: '0.75rem', display: 'flex', justifyContent: 'space-between' }}>
              <span>OFFLINE-FIRST · ENCRYPTED</span>
              <span style={{ color: 'var(--brass)' }}>63 ★ ON GITHUB</span>
            </div>
          </div>
        </div>

        {/* Relatrix Narrative & Actions */}
        <div>
          <Heading id="relatrix-heading" className="pf-h2">
            Relatrix
          </Heading>
          <p className="pf-lead" style={{ marginTop: '0.85rem' }}>
            Offline-first, encrypted personal knowledge manager built for deliberate reading and synthesis. Capture PDFs, links, and structured entries along a chronological timeline, connect ideas with typed links, and navigate everything inside an interactive 3D spatial graph.
          </p>

          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '1rem',
              margin: '1.5rem 0',
              paddingBlock: '1rem',
              borderTop: '1px solid var(--border)',
              borderBottom: '1px solid var(--border)',
            }}
          >
            <div>
              <dt style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Architecture</dt>
              <dd style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', fontWeight: 600 }}>Kotlin, Compose, SQLDelight</dd>
            </div>
            <div>
              <dt style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Storage</dt>
              <dd style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', fontWeight: 600 }}>Local-first, encrypted</dd>
            </div>
            <div>
              <dt style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Distribution</dt>
              <dd style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', fontWeight: 600 }}>Open source &amp; F-Droid</dd>
            </div>
          </dl>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
            <a href="/relatrix/" className="pf-btn-primary">
              Open Relatrix Showcase <ArrowUpRight size={16} />
            </a>
            <a
              href="https://github.com/saad-ibra/gray-matter"
              target="_blank"
              rel="noopener noreferrer"
              className="pf-btn-secondary"
            >
              <Terminal size={15} /> View Source
            </a>
            <a
              href="https://f-droid.org/packages/com.saadibra.graymatter"
              target="_blank"
              rel="noopener noreferrer"
              className="pf-btn-secondary"
            >
              <Smartphone size={15} /> Get on F-Droid
            </a>
          </div>
        </div>
      </div>
    </Container>
  );
}
