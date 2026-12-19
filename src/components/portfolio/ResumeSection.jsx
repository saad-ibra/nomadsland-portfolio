import { ArrowUpRight, Award, Briefcase, Download, FileText, GraduationCap } from 'lucide-react';

const RESUME_URL = '/Saad_Ibrahim_Khan_Resume.pdf';

export default function ResumeSection() {
  return (
    <section id="resume" className="pf-section" aria-labelledby="resume-heading">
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
        <div>
          <h2 id="resume-heading" className="pf-h2">
            Resume
          </h2>
          <p className="pf-lead" style={{ marginTop: '0.5rem' }}>
            14 months shipping enterprise Microsoft Azure integrations &amp; applied AI workflows alongside local-first mobile and web software.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
          <a
            href={RESUME_URL}
            download="Saad_Ibrahim_Khan_Resume.pdf"
            className="pf-btn-primary"
          >
            <Download size={16} /> Download Resume (PDF)
          </a>
          <a
            href={RESUME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="pf-btn-secondary"
          >
            <FileText size={15} /> View PDF <ArrowUpRight size={14} />
          </a>
        </div>
      </div>

      <div
        className="pf-frame"
        style={{
          padding: '1.35rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1.5rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--brass)', letterSpacing: '0.08em', marginBottom: '0.75rem' }}>
            <Briefcase size={13} /> EXPERIENCE · SA.GLOBAL
          </div>
          <div className="pf-ledger-row">
            <span className="pf-ledger-key">Nov 2025 – May 2026</span>
            <span className="pf-ledger-val">Software Engineer Trainee (Azure &amp; Applied AI)</span>
          </div>
          <div className="pf-ledger-row">
            <span className="pf-ledger-key">Apr 2025 – Oct 2025</span>
            <span className="pf-ledger-val">Azure AI Intern</span>
          </div>
          <div className="pf-ledger-row" style={{ borderBottom: 'none' }}>
            <span className="pf-ledger-key">Core Cloud Stack</span>
            <span className="pf-ledger-val">Logic Apps, Functions, Service Bus, Azure OpenAI</span>
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--rose)', letterSpacing: '0.08em', marginBottom: '0.75rem' }}>
            <GraduationCap size={13} /> EDUCATION &amp; RECOGNITION
          </div>
          <div className="pf-ledger-row">
            <span className="pf-ledger-key">2021 – 2025</span>
            <span className="pf-ledger-val">B.E. CS &amp; Design, DSCE · CGPA 8.43/10</span>
          </div>
          <div className="pf-ledger-row">
            <span className="pf-ledger-key">Patent (Dec 2022)</span>
            <span className="pf-ledger-val">SEMS · App. No. 202241069889</span>
          </div>
          <div className="pf-ledger-row" style={{ borderBottom: 'none' }}>
            <span className="pf-ledger-key" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Award size={11} /> Award (2024)
            </span>
            <span className="pf-ledger-val">Best Project of Social Relevance, DSCE</span>
          </div>
        </div>
      </div>
    </section>
  );
}
