import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, GitBranch, Lock, Newspaper, Star } from 'lucide-react';
import { BLOG_POSTS } from '../../data/posts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function WorkAndTelemetry() {
  const [githubData, setGithubData] = useState(null);
  const [goodreadsData, setGoodreadsData] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/github.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setGithubData(d);
      })
      .catch(() => {});

    fetch('/goodreads.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && Array.isArray(d)) setGoodreadsData(d);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const years = githubData?.commitStats?.years || [];
  const totalCommits = years.reduce((sum, y) => sum + (y.total || 0), 0);
  const currentYear = years[0];
  const maxMonthCommits = Math.max(1, ...(currentYear?.months || [1]));
  const ekg = githubData?.ekg || [];
  const maxEkg = Math.max(1, ...ekg);
  const featuredRepos = (githubData?.repos || []).filter((r) => !r.isPrivate).slice(0, 4);

  const allShelf = goodreadsData?.find((s) => s.id === 'all');
  const currentShelf = goodreadsData?.find((s) => s.id === 'currently-reading');
  const books = (allShelf?.books || []).slice(0, 6);

  return (
    <>
      {/* Writing / The Nomad's Land Gazette — automatically syncs with src/data/posts.js */}
      <section id="blogs" className="pf-section" aria-labelledby="blogs-heading">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '1rem',
            flexWrap: 'wrap',
            marginBottom: '1.75rem',
          }}
        >
          <div>
            <p className="pf-eyebrow" style={{ color: 'var(--terracotta)' }}>
              Dispatches · Automatic Archive
            </p>
            <h2 id="blogs-heading" className="pf-h2">
              The Nomad’s Land Gazette
            </h2>
          </div>

          <a
            href="/blogs/"
            className="pf-btn-secondary"
            style={{ minHeight: 38, padding: '0.4rem 0.85rem', fontSize: '0.8125rem' }}
          >
            <Newspaper size={14} /> Open Gazette <ArrowUpRight size={14} />
          </a>
        </div>

        <div>
          {BLOG_POSTS.map((post) => {
            const excerpt = post.content?.[0] || '';
            return (
              <a
                key={post.id}
                href={`/blogs/?post=${encodeURIComponent(post.id)}`}
                className="pf-work-row"
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.06em', color: 'var(--ink-subtle)' }}>
                  <div>{post.date}</div>
                  {post.readTime && <div style={{ marginTop: 2 }}>{post.readTime}</div>}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '1.12rem', letterSpacing: '-0.015em', color: 'var(--ink)' }}>
                    {post.title}
                  </div>
                  {post.subtitle && (
                    <div style={{ fontSize: '0.875rem', color: 'var(--brass)', marginTop: 2 }}>
                      {post.subtitle}
                    </div>
                  )}
                  {excerpt && (
                    <p style={{ margin: '0.45rem 0 0', fontSize: '0.9rem', color: 'var(--ink-muted)', maxWidth: '64ch', lineHeight: 1.55 }}>
                      {excerpt.length > 190 ? `${excerpt.slice(0, 190).replace(/\s+\S*$/, '')}…` : excerpt}
                    </p>
                  )}
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--sage)', display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                  Read issue <ArrowUpRight size={14} />
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* GitHub Contribution Activity & Goodreads Profile */}
      <section id="activity" className="pf-section" aria-labelledby="activity-heading">
        <div className="pf-telemetry-grid">
          {/* GitHub Contributions */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              <div>
                <p className="pf-eyebrow">Live Repository Telemetry</p>
                <h2 id="activity-heading" className="pf-h2">
                  GitHub Activity
                </h2>
              </div>
              <a
                href="https://github.com/saad-ibra"
                target="_blank"
                rel="noopener noreferrer"
                className="pf-text-link"
                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}
              >
                <GitBranch size={14} /> @saad-ibra <ArrowUpRight size={14} />
              </a>
            </div>

            <div className="pf-frame" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', letterSpacing: '0.08em' }}>
                    TRACKED COMMITS (2022–2026)
                  </div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', color: 'var(--ink)' }}>
                    {githubData ? totalCommits.toLocaleString() : '—'}
                  </div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', letterSpacing: '0.08em' }}>
                    REPOSITORIES
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600, marginTop: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span>{githubData?.stats?.public ?? 5} public</span>
                    <span style={{ color: 'var(--ink-subtle)' }}>·</span>
                    <span style={{ color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Lock size={12} /> {githubData?.stats?.private ?? 9} private
                    </span>
                  </div>
                </div>
                {githubData?.commitStats?.maxMonth && (
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', letterSpacing: '0.08em' }}>
                      PEAK MONTH
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 600, marginTop: 4, color: 'var(--brass)', fontVariantNumeric: 'tabular-nums' }}>
                      {MONTHS[githubData.commitStats.maxMonth.monthIndex]} {githubData.commitStats.maxMonth.year} · {githubData.commitStats.maxMonth.commits}
                    </div>
                  </div>
                )}
              </div>

              {/* 2026 Monthly Cadence Bars */}
              <div style={{ marginTop: '1.1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-subtle)', marginBottom: '0.6rem' }}>
                  <span>{currentYear?.year || 2026} MONTHLY COMMITS</span>
                  <span>{currentYear?.total ?? 0} TOTAL</span>
                </div>
                <div
                  role="img"
                  aria-label={`Monthly GitHub commit bars for ${currentYear?.year || 2026}, totaling ${currentYear?.total || 0} commits.`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                    gap: '0.4rem',
                    alignItems: 'end',
                    height: 92,
                  }}
                >
                  {(currentYear?.months || Array.from({ length: 12 }, () => 0)).map((count, idx) => {
                    const hPct = count === 0 ? 4 : Math.max(10, Math.round((count / maxMonthCommits) * 100));
                    return (
                      <div key={MONTHS[idx]} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 5 }} title={`${MONTHS[idx]}: ${count} commits`}>
                        <div
                          style={{
                            width: '100%',
                            height: `${hPct}%`,
                            borderRadius: '2px 2px 0 0',
                            background: count > 100 ? 'var(--sage)' : count > 0 ? 'rgba(142, 158, 90, 0.55)' : 'rgba(242, 240, 236, 0.08)',
                          }}
                        />
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-subtle)' }}>
                          {MONTHS[idx][0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Weekly EKG activity sparkline */}
              {ekg.length > 0 && (
                <div style={{ marginTop: '1.1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', marginBottom: '0.45rem' }}>
                    64-WEEK OUTPUT PULSE
                  </div>
                  <svg viewBox={`0 0 ${ekg.length * 6} 28`} width="100%" height="28" role="img" aria-label="Weekly commit activity pulse" style={{ display: 'block' }}>
                    {ekg.map((val, idx) => {
                      const bh = val === 0 ? 2 : Math.max(4, Math.round((val / maxEkg) * 26));
                      return (
                        <rect
                          key={idx}
                          x={idx * 6}
                          y={28 - bh}
                          width={4}
                          height={bh}
                          rx={1}
                          fill={val > 0 ? '#5a9e8c' : 'rgba(242, 240, 236, 0.1)'}
                        />
                      );
                    })}
                  </svg>
                </div>
              )}

              {/* Quick public repo links */}
              {featuredRepos.length > 0 && (
                <div style={{ marginTop: '1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {featuredRepos.map((repo) => (
                    <a
                      key={repo.name}
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        padding: '0.35rem 0.65rem',
                        borderRadius: 5,
                        border: '1px solid var(--border)',
                        background: 'var(--surface)',
                        textDecoration: 'none',
                        fontSize: '0.78rem',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      <span style={{ color: 'var(--ink)', fontWeight: 500 }}>{repo.name}</span>
                      {repo.stars > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: 'var(--brass)', fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                          <Star size={11} /> {repo.stars}
                        </span>
                      )}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Goodreads Reading Shelf */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              <div>
                <p className="pf-eyebrow" style={{ color: 'var(--brass)' }}>Reading Log</p>
                <h2 className="pf-h2">Goodreads</h2>
              </div>
              <a
                href="https://www.goodreads.com/user/show/198640001"
                target="_blank"
                rel="noopener noreferrer"
                className="pf-text-link"
                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', borderBottomColor: 'rgba(196, 168, 78, 0.5)' }}
              >
                <BookOpen size={14} /> Goodreads Profile <ArrowUpRight size={14} />
              </a>
            </div>

            <div className="pf-frame" style={{ padding: '1.25rem' }}>
              <p style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: 'var(--ink-muted)', lineHeight: 1.55 }}>
                Literary fiction, existential philosophy, and essays.
                {allShelf ? ` ${allShelf.count} cataloged volumes` : ''}
                {currentShelf?.count ? ` · ${currentShelf.count} currently open.` : '.'}
              </p>

              <div className="pf-book-strip">
                {books.map((book) => (
                  <a
                    key={book.title}
                    href={book.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pf-book-card"
                    title={`${book.title} — ${book.author}`}
                  >
                    <img
                      src={book.coverUrl}
                      alt={`${book.title} by ${book.author}`}
                      width={120}
                      height={180}
                      loading="lazy"
                      className="pf-book-cover"
                    />
                    <span style={{ fontSize: '0.76rem', fontWeight: 600, lineHeight: 1.25, color: 'var(--ink)' }}>
                      {book.title}
                    </span>
                    <span style={{ fontSize: '0.7rem', color: 'var(--ink-subtle)', lineHeight: 1.2 }}>
                      {book.author}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
