import { useEffect, useRef } from 'react';
import { ArrowUpRight, BookOpen, Briefcase, Gamepad2, GitBranch, Mail } from 'lucide-react';
import CartographicBackdrop from './components/portfolio/CartographicBackdrop';
import NomadsLandPreview from './components/portfolio/NomadsLandPreview';
import RelatrixShowcase from './components/portfolio/RelatrixShowcase';
import WorkAndTelemetry from './components/portfolio/WorkAndTelemetry';
import PortfolioContact from './components/portfolio/PortfolioContact';

export default function PortfolioApp() {
  const meterRef = useRef(null);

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

      {/* Chrome Header aligned with Relatrix's minimal top navigation */}
      <header className="pf-header">
        <div className="pf-header-inner">
          <a href="/" className="pf-brand">
            <img
              src="/favicon.svg?v=4"
              alt=""
              width={24}
              height={24}
              style={{ borderRadius: 5 }}
            />
            <span>Saad Ibra</span>
          </a>

          <nav className="pf-nav" aria-label="Primary navigation">
            <a href="#nomadsland" className="pf-nav-link">World</a>
            <a href="#relatrix" className="pf-nav-link pf-nav-hide-sm">Relatrix</a>
            <a href="#activity" className="pf-nav-link pf-nav-hide-sm">Activity</a>
            <a href="#contact" className="pf-nav-link">Contact</a>
            <a href="/nomadsland/" className="pf-nav-play">
              <Gamepad2 size={14} color="#8e9e5a" /> Play
            </a>
          </nav>
        </div>
      </header>

      <main className="pf-main">
        {/* Hero / Introduction */}
        <section className="pf-section" style={{ paddingTop: 'clamp(4rem, 9vw, 7rem)' }} aria-labelledby="intro-heading">
          <div className="pf-hero-grid">
            <div>
              <p className="pf-eyebrow">
                Bengaluru · Cloud, Applied AI &amp; Independent Software
              </p>
              <h1 id="intro-heading" className="pf-h1">
                Saad Ibra
              </h1>
              <p className="pf-lead" style={{ marginTop: '1.25rem' }}>
                Software engineer working across enterprise Azure integrations, Dynamics 365 F&amp;O automation, and applied AI orchestration at <strong>sa.global</strong>. Outside client systems, I build local-first tools like <strong>Relatrix</strong> and playable worlds like <strong>Nomad’s Land</strong>.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '1.75rem' }}>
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
                <a
                  href="https://www.goodreads.com/user/show/198640001"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pf-btn-secondary"
                >
                  <BookOpen size={15} /> Goodreads
                </a>
                <a href="#contact" className="pf-btn-secondary">
                  <Mail size={15} /> Contact
                </a>
              </div>
            </div>

            {/* Clean Architectural Ledger (replaces boxy hero metric cards) */}
            <aside aria-label="Profile overview ledger" className="pf-ledger">
              <div className="pf-ledger-row">
                <span className="pf-ledger-key">Current Role</span>
                <span className="pf-ledger-val">Software Engineer Trainee · sa.global</span>
              </div>
              <div className="pf-ledger-row">
                <span className="pf-ledger-key">Focus</span>
                <span className="pf-ledger-val">Azure Logic Apps · Applied AI · Kotlin</span>
              </div>
              <div className="pf-ledger-row">
                <span className="pf-ledger-key">Flagship OSS</span>
                <span className="pf-ledger-val">
                  <a href="/relatrix/" style={{ color: 'var(--sage)', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                    Relatrix (63 ★)
                  </a>
                </span>
              </div>
              <div className="pf-ledger-row">
                <span className="pf-ledger-key">Education</span>
                <span className="pf-ledger-val">B.E. CS &amp; Design · DSCE 2025</span>
              </div>
              <div className="pf-ledger-row">
                <span className="pf-ledger-key">Patent</span>
                <span className="pf-ledger-val">SEMS · App. No. 202241069889</span>
              </div>
            </aside>
          </div>
        </section>

        {/* Nomad's Land Interactive World Centrepiece */}
        <NomadsLandPreview />

        {/* Relatrix Feature Showcase */}
        <RelatrixShowcase />

        {/* Selected Work, GitHub Contributions & Goodreads Shelf */}
        <WorkAndTelemetry />

        {/* Simple Accessible Contact Form */}
        <PortfolioContact />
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <img src="/favicon.svg?v=4" alt="" width={16} height={16} style={{ opacity: 0.75, borderRadius: 3 }} />
            <span>Saad Ibra · saadibra.mooo.com</span>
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
