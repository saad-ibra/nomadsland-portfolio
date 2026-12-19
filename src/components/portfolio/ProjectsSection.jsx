import { ArrowUpRight, Gamepad2, Layers } from 'lucide-react';

const PROJECTS = [
  {
    id: 'nomadsland',
    title: 'Nomad’s Land',
    subtitle: '2D Top-Down Gamified Portfolio',
    stack: 'React · HTML5 Canvas · Web Audio',
    description:
      'An interactive 16-bit island world where visitors walk between buildings, read library shelves, inspect live GitHub repos in the lab, play music, and sail across the water.',
    href: '/nomadsland/',
    ctaLabel: 'Play Nomad’s Land',
    anchor: '#nomadsland',
  },
  {
    id: 'relatrix',
    title: 'Relatrix',
    subtitle: '3D Knowledge Graph App',
    stack: 'Kotlin Multiplatform · Jetpack Compose · SQLCipher',
    description:
      'Offline-first, encrypted personal knowledge manager with FTS5 full-text search, chronological timeline synthesis, and a live 3D force-directed graph accelerated by a Barnes-Hut octree.',
    href: '/relatrix/',
    ctaLabel: 'Open Relatrix',
    anchor: '#relatrix',
  },
];

export default function ProjectsSection() {
  return (
    <section id="projects" className="pf-section" aria-labelledby="projects-heading">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1.5rem',
        }}
      >
        <h2 id="projects-heading" className="pf-h2">
          Projects
        </h2>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            color: 'var(--ink-subtle)',
            letterSpacing: '0.06em',
          }}
        >
          SELECTED FLAGSHIP WORK
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '1.1rem',
        }}
      >
        {PROJECTS.map((project) => (
          <article
            key={project.id}
            className="pf-frame"
            style={{
              padding: '1.35rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1.15rem',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    color: 'var(--ink)',
                  }}
                >
                  {project.title}
                </h3>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    color: 'var(--brass)',
                  }}
                >
                  {project.subtitle}
                </span>
              </div>

              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.7rem',
                  color: 'var(--ink-subtle)',
                  marginTop: '0.35rem',
                }}
              >
                {project.stack}
              </div>

              <p
                style={{
                  margin: '0.75rem 0 0',
                  fontSize: '0.9rem',
                  color: 'var(--ink-muted)',
                  lineHeight: 1.55,
                }}
              >
                {project.description}
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
              <a href={project.href} className="pf-btn-primary" style={{ minHeight: 38, padding: '0.45rem 0.95rem', fontSize: '0.84rem' }}>
                {project.id === 'nomadsland' ? <Gamepad2 size={15} /> : <Layers size={15} />}
                {project.ctaLabel}
                <ArrowUpRight size={14} />
              </a>
              <a href={project.anchor} className="pf-btn-secondary" style={{ minHeight: 38, padding: '0.45rem 0.9rem', fontSize: '0.82rem' }}>
                Interactive Preview
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
