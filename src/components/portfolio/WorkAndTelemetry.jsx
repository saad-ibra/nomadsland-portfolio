import { useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, GitBranch, Lock, Newspaper, Star } from 'lucide-react';
import { BLOG_POSTS } from '../../data/posts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const LANG_COLORS = {
  Kotlin: '#d14d4a',
  Python: '#c4a84e',
  Dart: '#7e6a8c',
  JavaScript: '#c47a5a',
};

export default function WorkAndTelemetry() {
  const [githubData, setGithubData] = useState(null);
  const [goodreadsData, setGoodreadsData] = useState(null);
  const [activeMonthIdx, setActiveMonthIdx] = useState(null);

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
  const monthCounts = currentYear?.months || Array.from({ length: 12 }, () => 0);
  const maxMonthCommits = Math.max(1, ...monthCounts);
  const peakIdx = githubData?.commitStats?.maxMonth?.monthIndex ?? monthCounts.indexOf(maxMonthCommits);
  const inspectedIdx = activeMonthIdx !== null ? activeMonthIdx : peakIdx;
  const inspectedCount = monthCounts[inspectedIdx] ?? 0;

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
            <p className="pf-eyebrow">Dispatches · Automatic Archive</p>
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
          {/* Redesigned Editorial GitHub Contributions Card */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              <div>
                <p className="pf-eyebrow">Contribution Telemetry</p>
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

            <div className="pf-frame" style={{ padding: '1.35rem' }}>
              {/* Balanced Top Metrics Ledger */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '1rem',
                  paddingBottom: '1.1rem',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--ink-subtle)', letterSpacing: '0.09em' }}>
                    COMMITS
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 700, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15, marginTop: 4 }}>
                    {githubData ? totalCommits.toLocaleString() : '—'}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', marginTop: 2 }}>
                    2022–{currentYear?.year || 2026}
                  </div>
                </div>

                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--ink-subtle)', letterSpacing: '0.09em' }}>
                    REPOSITORIES
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 700, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15, marginTop: 4 }}>
                    {(githubData?.stats?.public ?? 5) + (githubData?.stats?.private ?? 9)}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', marginTop: 2, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <span>{githubData?.stats?.public ?? 5} pub</span>
                    <span>·</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Lock size={10} /> {githubData?.stats?.private ?? 9} priv
                    </span>
                  </div>
                </div>

                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--ink-subtle)', letterSpacing: '0.09em' }}>
                    2026 SHARE
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 700, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15, marginTop: 4, color: 'var(--rose)' }}>
                    {currentYear?.total ?? 0}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', marginTop: 2 }}>
                    {totalCommits > 0 ? `${Math.round(((currentYear?.total || 0) / totalCommits) * 100)}% of history` : 'current year'}
                  </div>
                </div>
              </div>

              {/* Architectural Monthly Bar Chart with Interactive Readout */}
              <div style={{ marginTop: '1.2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', marginBottom: '0.85rem' }}>
                  <span style={{ color: 'var(--ink-subtle)', letterSpacing: '0.06em' }}>
                    {currentYear?.year || 2026} CADENCE
                  </span>
                  <span style={{ color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>
                    <span style={{ color: 'var(--sage)' }}>{MONTHS[inspectedIdx]}</span> · {inspectedCount} commits
                  </span>
                </div>

                <div
                  role="img"
                  aria-label={`Monthly GitHub commit bars for ${currentYear?.year || 2026}, totaling ${currentYear?.total || 0} commits.`}
                  style={{ position: 'relative', paddingLeft: '2rem', paddingBottom: '1.35rem' }}
                >
                  {/* Subtle horizontal reference lines */}
                  {[1, 0.5, 0].map((tick) => {
                    const val = Math.round(maxMonthCommits * tick);
                    return (
                      <div
                        key={tick}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: `calc(1.35rem + ${tick * 104}px)`,
                          borderBottom: tick === 0 ? '1px solid var(--border-strong)' : '1px dashed rgba(242, 240, 236, 0.07)',
                          pointerEvents: 'none',
                        }}
                      >
                        <span style={{ position: 'absolute', left: 0, top: -8, fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--ink-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                          {val}
                        </span>
                      </div>
                    );
                  })}

                  <div
                    style={{
                      position: 'relative',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
                      gap: '0.35rem',
                      alignItems: 'end',
                      height: 104,
                      zIndex: 1,
                    }}
                  >
                    {monthCounts.map((count, idx) => {
                      const heightPx = count === 0 ? 2 : Math.max(8, Math.round((count / maxMonthCommits) * 104));
                      const isHighlighted = inspectedIdx === idx;
                      return (
                        <button
                          key={MONTHS[idx]}
                          type="button"
                          onMouseEnter={() => setActiveMonthIdx(idx)}
                          onMouseLeave={() => setActiveMonthIdx(null)}
                          onFocus={() => setActiveMonthIdx(idx)}
                          onBlur={() => setActiveMonthIdx(null)}
                          aria-label={`${MONTHS[idx]} 2026: ${count} commits`}
                          style={{
                            position: 'relative',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'flex-end',
                            alignItems: 'center',
                            height: '100%',
                            padding: 0,
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              height: heightPx,
                              borderRadius: count === 0 ? 0 : '2px 2px 0 0',
                              borderTop: isHighlighted && count > 0 ? '2px solid #f2f0ec' : 'none',
                              background:
                                count === 0
                                  ? 'rgba(242, 240, 236, 0.12)'
                                  : isHighlighted
                                    ? 'linear-gradient(180deg, #e5635e 0%, rgba(184, 59, 56, 0.55) 100%)'
                                    : 'linear-gradient(180deg, rgba(209, 77, 74, 0.82) 0%, rgba(145, 41, 39, 0.25) 100%)',
                              transition: 'background 0.16s ease, opacity 0.16s ease',
                            }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              bottom: -20,
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.62rem',
                              color: isHighlighted ? 'var(--ink)' : 'var(--ink-subtle)',
                              fontWeight: isHighlighted ? 600 : 400,
                            }}
                          >
                            {MONTHS[idx][0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Clean Architectural Public Repositories Table */}
              {featuredRepos.length > 0 && (
                <div style={{ marginTop: '1.1rem', borderTop: '1px solid var(--border)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--ink-subtle)', letterSpacing: '0.09em', paddingBlock: '0.75rem 0.4rem' }}>
                    FEATURED PUBLIC REPOSITORIES
                  </div>
                  {featuredRepos.map((repo) => {
                    const langColor = LANG_COLORS[repo.language] || 'var(--ink-subtle)';
                    return (
                      <a
                        key={repo.name}
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'minmax(0, 1fr) auto auto',
                          alignItems: 'center',
                          gap: '0.75rem',
                          paddingBlock: '0.58rem',
                          borderTop: '1px solid rgba(242, 240, 236, 0.06)',
                          textDecoration: 'none',
                          fontSize: '0.84rem',
                        }}
                      >
                        <span style={{ color: 'var(--ink)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {repo.name}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: langColor }}>
                          {repo.language || 'Code'}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: repo.stars > 0 ? 'var(--brass)' : 'var(--ink-subtle)', fontVariantNumeric: 'tabular-nums', minWidth: 42, justifyContent: 'flex-end' }}>
                          {repo.stars > 0 ? (
                            <>
                              <Star size={11} /> {repo.stars}
                            </>
                          ) : (
                            <ArrowUpRight size={13} />
                          )}
                        </span>
                      </a>
                    );
                  })}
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
