import { useId, useState } from 'react';
import { useForm, ValidationError } from '@formspree/react';
import { ArrowUpRight, CheckCircle2, Mail, Send } from 'lucide-react';

const TOPICS = [
  { id: 'comment', label: 'Comment' },
  { id: 'tip', label: 'Project Inquiry / Tip' },
  { id: 'review', label: 'Review' },
  { id: 'complaint', label: 'Bug / Feedback' },
];

export default function PortfolioContact() {
  const [state, handleSubmit] = useForm('mljrjbde');
  const [category, setCategory] = useState('comment');
  const nameId = useId();
  const emailId = useId();
  const messageId = useId();
  const formHeadingId = useId();

  return (
    <section id="contact" className="pf-section" aria-labelledby={formHeadingId}>
      <div className="pf-form-grid">
        <div>
          <p className="pf-eyebrow">Correspondence</p>
          <h2 id={formHeadingId} className="pf-h2">
            Get in touch
          </h2>
          <p className="pf-lead" style={{ marginTop: '0.75rem' }}>
            Open to engineering roles, thoughtful product collaborations, or conversations about local-first tools and books. Messages route directly through the Nomad’s Land post backend.
          </p>

          <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
            <div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-subtle)', marginRight: 10 }}>GITHUB</span>
              <a href="https://github.com/saad-ibra" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>
                github.com/saad-ibra
              </a>
            </div>
            <div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-subtle)', marginRight: 10 }}>LINKEDIN</span>
              <a href="https://linkedin.com/in/saadibrahimkhan" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>
                linkedin.com/in/saadibrahimkhan
              </a>
            </div>
            <div style={{ marginTop: '0.4rem' }}>
              <a
                href="/contact/"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.76rem',
                  color: 'var(--brass)',
                  textDecoration: 'none',
                }}
              >
                <Mail size={13} /> Prefer the retro Post Office view? Open /contact/ <ArrowUpRight size={13} />
              </a>
            </div>
          </div>
        </div>

        <div className="pf-frame" style={{ padding: 'clamp(1.25rem, 3vw, 1.75rem)' }}>
          {state.succeeded ? (
            <div role="status" aria-live="polite" style={{ paddingBlock: '1.5rem', textAlign: 'start' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--sage)', fontWeight: 700, fontSize: '1.1rem' }}>
                <CheckCircle2 size={20} /> Message received
              </div>
              <p style={{ margin: '0.6rem 0 1.25rem', color: 'var(--ink-muted)', fontSize: '0.95rem' }}>
                Thanks for reaching out — your note has been delivered. I’ll reply soon.
              </p>
              <button type="button" onClick={() => window.location.reload()} className="pf-btn-secondary">
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} aria-labelledby={formHeadingId}>
              <fieldset className="pf-fieldset">
                <legend className="pf-legend">Topic</legend>
                <div className="pf-radio-group">
                  {TOPICS.map((t) => (
                    <label key={t.id} className="pf-radio-label">
                      <input
                        type="radio"
                        name="category"
                        value={t.id}
                        checked={category === t.id}
                        onChange={() => setCategory(t.id)}
                        className="pf-visually-hidden"
                      />
                      {t.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="pf-field">
                <label htmlFor={nameId} className="pf-label">
                  Name <span aria-hidden="true" style={{ color: 'var(--sage)' }}>*</span>
                </label>
                <input
                  id={nameId}
                  name="name"
                  type="text"
                  required
                  autoComplete="name"
                  enterKeyHint="next"
                  placeholder="Your name"
                  className="pf-input"
                />
                <ValidationError field="name" prefix="Name" errors={state.errors} style={{ fontSize: '0.8rem', color: 'var(--rose)' }} />
              </div>

              <div className="pf-field">
                <label htmlFor={emailId} className="pf-label">
                  Email or handle <span aria-hidden="true" style={{ color: 'var(--sage)' }}>*</span>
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
                  placeholder="you@example.com or @handle"
                  className="pf-input"
                />
                <ValidationError field="email" prefix="Contact" errors={state.errors} style={{ fontSize: '0.8rem', color: 'var(--rose)' }} />
              </div>

              <div className="pf-field">
                <label htmlFor={messageId} className="pf-label">
                  Message <span aria-hidden="true" style={{ color: 'var(--sage)' }}>*</span>
                </label>
                <textarea
                  id={messageId}
                  name="message"
                  required
                  rows={4}
                  placeholder="What are you working on, or what would you like to share?"
                  className="pf-textarea"
                />
                <ValidationError field="message" prefix="Message" errors={state.errors} style={{ fontSize: '0.8rem', color: 'var(--rose)' }} />
              </div>

              <button type="submit" disabled={state.submitting} className="pf-btn-primary" style={{ width: '100%' }}>
                <Send size={15} />
                {state.submitting ? 'Sending message…' : 'Send message'}
              </button>

              {state.errors && state.errors.length > 0 && (
                <div role="alert" style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--rose)' }}>
                  Unable to deliver message right now. Please double-check your fields or try again.
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
