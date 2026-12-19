import { ArrowDownRight } from 'lucide-react';

export default function AboutSection() {
  return (
    <section id="about" className="pf-section" aria-labelledby="about-heading">
      <div className="pf-about-grid">
        {/* Authentic hand-drawn pen sketches + subtle figure annotations */}
        <figure style={{ margin: 0 }}>
          <div
            className="pf-frame"
            style={{
              position: 'relative',
              padding: 'clamp(1.25rem, 3vw, 2rem)',
              background:
                'radial-gradient(circle at 30% 35%, rgba(209, 77, 74, 0.08), transparent 62%), rgba(12, 13, 12, 0.9)',
              overflow: 'hidden',
            }}
          >
            <img
              src="/doodle-island.png"
              alt="Hand-drawn ink sketch of a tiny island with a tree and stick figure"
              width={640}
              height={460}
              className="pf-sketch-invert"
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />

            <img
              src="/doodle-brain.png"
              alt=""
              aria-hidden="true"
              width={140}
              height={180}
              className="pf-sketch-invert"
              style={{
                position: 'absolute',
                right: 12,
                bottom: 24,
                width: 'clamp(64px, 14%, 104px)',
                height: 'auto',
                opacity: 0.48,
              }}
            />

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                marginTop: '0.85rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--border)',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.68rem',
                color: 'var(--ink-subtle)',
                letterSpacing: '0.06em',
              }}
            >
              <span>FIG. 01 — PAPER SKETCH THAT BECAME NOMAD’S LAND</span>
              <span style={{ color: 'var(--brass)' }}>BALLPOINT / ARCHIVE</span>
            </div>
          </div>
        </figure>

        {/* Direct, non-AI human bio */}
        <div>
          <h2 id="about-heading" className="pf-h2">
            About me
          </h2>

          <div
            style={{
              marginTop: '1.15rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.95rem',
              fontSize: '1.01rem',
              lineHeight: 1.72,
              color: 'var(--ink-muted)',
              maxWidth: '52ch',
            }}
          >
            <p style={{ margin: 0 }}>
              Weekdays I build enterprise cloud automation and Azure AI pipelines at sa.global. Late at night I build software nobody asked for.
            </p>
            <p style={{ margin: 0 }}>
              That habit turned a ballpoint sketch of a tiny island into{' '}
              <a href="#nomadsland" className="pf-text-link">Nomad’s Land</a>, and an annoyance with forgettable note apps into{' '}
              <a href="#relatrix" className="pf-text-link">Relatrix</a>.
            </p>
            <p style={{ margin: 0 }}>
              Off screen I read translated fiction, hoard half-filled notebooks, and try to keep the things I ship feeling slightly handmade instead of factory-pressed.
            </p>
          </div>

          <div style={{ marginTop: '1.45rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <a href="#projects" className="pf-btn-secondary">
              See what I built <ArrowDownRight size={15} />
            </a>
            <a href="/contact/" className="pf-btn-secondary">
              Drop a letter
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
