import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight, Briefcase, Gamepad2, GitBranch, Mail, Play } from 'lucide-react';
import CartographicBackdrop from './components/portfolio/CartographicBackdrop';
import AboutSection from './components/portfolio/AboutSection';
import NomadsLandPreview from './components/portfolio/NomadsLandPreview';
import RelatrixShowcase from './components/portfolio/RelatrixShowcase';
import {
  GazetteSection,
  GithubActivitySection,
  GoodreadsSection,
  LatestCommitsSection,
  usePortfolioTelemetry,
} from './components/portfolio/WorkAndTelemetry';
import ResumeSection from './components/portfolio/ResumeSection';
import PortfolioContact from './components/portfolio/PortfolioContact';

export default function PortfolioApp() {
  const meterRef = useRef(null);
  const { githubData, goodreadsData } = usePortfolioTelemetry();

  useEffect(() => {
    const updateMeter = () => {
      if (!meterRef.current) return;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / max));
      meterRef.current.style.transform = `scaleX(${progress})`;
    };
    updateMeter();
    window.addEventListener('scroll', updateMeter, { passive: true });
    window.addEventListener('resize', updateMeter, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateMeter);
      window.removeEventListener('resize', updateMeter);
    };
  }, []);

  return (
    <div className="pf-shell">
      <CartographicBackdrop />
      <div className="pf-grain" aria-hidden="true" />
      <i className="pf-scroll-meter" ref={meterRef} aria-hidden="true" />

      {/* Minimal Navigation Header (no favicon or repeated brand name) */}
      <header className="pf-header">
        <div className="pf-header-inner">
          <nav className="pf-nav" aria-label="Primary navigation">
            <a href="#about" className="pf-nav-link">About</a>
            <a href="#commits" className="pf-nav-link pf-nav-hide-sm">Commits</a>
            <a href="#activity" className="pf-nav-link pf-nav-hide-sm">GitHub</a>
            <a href="#projects" className="pf-nav-link">Projects</a>
            <a href="#blogs" className="pf-nav-link pf-nav-hide-sm">Gazette</a>
            <a href="#resume" className="pf-nav-link pf-nav-hide-sm">Resume</a>
            <a href="#contact" className="pf-nav-link">Contact</a>
          </nav>

          <a href="/nomadsland/" className="pf-nav-play">
            <Play size={11} fill="currentColor" strokeWidth={2} />
            Play World
          </a>
        </div>
      </header>

      <main className="pf-main">
        {/* Oversized minimal hero + quiet atmospheric background */}
        <section className="pf-hero" aria-labelledby="intro-heading">
          <div className="pf-hero-glow" aria-hidden="true" />
          <h1 id="intro-heading" className="pf-hero-display">
            Saad Ibra
          </h1>
          <div
            style={{
              position: 'relative',
              zIndex: 1,
              marginTop: 'clamp(2.5rem, 6vw, 4.5rem)',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <a
              href="#about"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.72rem',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: 'var(--ink-subtle)',
                textDecoration: 'none',
              }}
            >
              Scroll <ArrowDown size={12} />
            </a>
          </div>
        </section>

        {/* Immediately below hero: authentic imagery + fun non-AI About Me */}
        <AboutSection />

        {/* 1. Auto-Synced 10 Latest GitHub Commits */}
        <LatestCommitsSection githubData={githubData} />

        {/* 2. GitHub Contribution Activity */}
        <GithubActivitySection githubData={githubData} />

        {/* 3. Projects Section wrapping existing Nomad's Land & Relatrix showcases */}
        <section id="projects" className="pf-section" aria-labelledby="projects-heading">
          <h2
            id="projects-heading"
            className="pf-h2"
            style={{ marginBottom: 'clamp(1.75rem, 3.5vw, 2.75rem)' }}
          >
            Projects
          </h2>

          <NomadsLandPreview nested />
          <RelatrixShowcase nested />
        </section>

        {/* 4. The Nomad's Land Gazette */}
        <GazetteSection />

        {/* 5. The Rest — Reading Shelf */}
        <GoodreadsSection goodreadsData={goodreadsData} />

        {/* 6. Resume Section with PDF Download */}
        <ResumeSection />

        {/* 7. Simple Accessible Contact Form */}
        <PortfolioContact />

        {/* Bottom Primary Navigation / External Buttons (Play Nomad's Land, GitHub, LinkedIn, Contact — excluding Goodreads) */}
        <section
          className="pf-section"
          style={{ paddingBlock: 'clamp(2.25rem, 5vw, 3.5rem)' }}
          aria-label="Primary destinations"
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <a href="/nomadsland/" className="pf-btn-primary">
              <Gamepad2 size={17} /> Play Nomad’s Land <ArrowUpRight size={16} />
            </a>
            <a
              href="https://github.com/saad-ibra"
              target="_blank"
              rel="noopener noreferrer"
              className="pf-btn-secondary"
            >
              <GitBranch size={15} /> GitHub
            </a>
            <a
              href="https://linkedin.com/in/saadibrahimkhan"
              target="_blank"
              rel="noopener noreferrer"
              className="pf-btn-secondary"
            >
              <Briefcase size={15} /> LinkedIn
            </a>
            <a href="#contact" className="pf-btn-secondary">
              <Mail size={15} /> Contact
            </a>
          </div>
        </section>
      </main>

      <footer
        style={{
          position: 'relative',
          zIndex: 10,
          borderTop: '1px solid var(--border)',
          background: 'rgba(9, 10, 9, 0.72)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
      >
        <div
          style={{
            maxWidth: 1120,
            marginInline: 'auto',
            padding: '1.5rem clamp(1rem, 4vw, 2rem)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            fontSize: '0.82rem',
            color: 'var(--ink-subtle)',
          }}
        >
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
            <span>saadibra.mooo.com</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
            <a href="/nomadsland/" style={{ textDecoration: 'none' }}>/nomadsland/</a>
            <a href="/relatrix/" style={{ textDecoration: 'none' }}>/relatrix/</a>
            <a href="/blogs/" style={{ textDecoration: 'none' }}>/blogs/</a>
            <a href="/contact/" style={{ textDecoration: 'none' }}>/contact/</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
