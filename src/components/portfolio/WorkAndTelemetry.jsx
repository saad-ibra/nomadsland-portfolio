import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, GitBranch, GitCommitHorizontal, Lock, Newspaper, Star } from 'lucide-react';
import { BLOG_POSTS } from '../../data/posts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const LANG_COLORS = {
  Kotlin: '#d14d4a',
  Python: '#c4a84e',
  Dart: '#8f6aa8',
  JavaScript: '#c47a5a',
};

function formatShortDate(iso) {
  if (!iso) return '';
  const [, m, d] = iso.split('-').map(Number);
  return `${MONTHS[(m || 1) - 1]} ${d}`;
}

function getHeatmapColor(count) {
  if (count <= 0) return 'rgba(242, 240, 236, 0.055)';
  if (count <= 2) return 'rgba(209, 77, 74, 0.28)';
  if (count <= 5) return 'rgba(209, 77, 74, 0.52)';
  if (count <= 9) return 'rgba(229, 99, 94, 0.78)';
  return '#ef625e';
}

function computeContributionStats(calendarWeeks) {
  const flat = (calendarWeeks || []).flat();
  let bestDay = { date: '', count: 0 };
  let streak = 0;
  let longestStreak = 0;
  for (const day of flat) {
    if (day.count > 0) {
      streak += 1;
      if (streak > longestStreak) longestStreak = streak;
    } else {
      streak = 0;
    }
    if (day.count >= bestDay.count) {
      bestDay = day;
    }
  }
  const weeklyTotals = (calendarWeeks || []).map((week) => ({
    startDate: week[0]?.date || '',
    total: week.reduce((sum, d) => sum + (d.count || 0), 0),
  }));
  const maxWeek = weeklyTotals.reduce((m, w) => Math.max(m, w.total), 1);
  return { bestDay, longestStreak, weeklyTotals, maxWeek };
}

function buildSmoothSpline(weeklyTotals, width, height, padTop, maxVal) {
  if (!weeklyTotals.length) return { line: '', area: '', coords: [] };
  const innerH = height - padTop - 4;
  const coords = weeklyTotals.map((w, idx) => {
    const x = weeklyTotals.length === 1 ? width / 2 : (idx / (weeklyTotals.length - 1)) * width;
    const y = padTop + innerH - (w.total / maxVal) * innerH;
    return { x, y, ...w };
  });

  let line = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(1);
    line += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  const last = coords[coords.length - 1];
  const area = `${line} L ${last.x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;
  return { line, area, coords };
}

export default function WorkAndTelemetry() {
  const [githubData, setGithubData] = useState(null);
  const [goodreadsData, setGoodreadsData] = useState(null);
  const [hoveredDay, setHoveredDay] = useState(null);
  const [hoveredWeekIdx, setHoveredWeekIdx] = useState(null);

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
  const calendarWeeks = useMemo(() => githubData?.calendarWeeks || [], [githubData]);
  const { bestDay, longestStreak, weeklyTotals, maxWeek } = useMemo(
    () => computeContributionStats(calendarWeeks),
    [calendarWeeks]
  );

  const spline = useMemo(
    () => buildSmoothSpline(weeklyTotals, 520, 68, 8, maxWeek),
    [weeklyTotals, maxWeek]
  );

  const activeWeekIdx = hoveredWeekIdx !== null
    ? hoveredWeekIdx
    : Math.max(0, weeklyTotals.length - 1);
  const activeWeek = spline.coords[activeWeekIdx];
  const inspectedDay = hoveredDay || bestDay;

  // Determine month label placements aligned to week columns
  const monthLabels = useMemo(() => {
    const labels = [];
    let lastMonth = -1;
    calendarWeeks.forEach((week, colIdx) => {
      const firstDate = week[0]?.date;
      if (!firstDate) return;
      const month = parseInt(firstDate.split('-')[1], 10) - 1;
      if (month !== lastMonth) {
        if (labels.length === 0 || colIdx - labels[labels.length - 1].colIdx >= 3) {
          labels.push({ colIdx, label: MONTHS[month] });
        }
        lastMonth = month;
      }
    });
    return labels;
  }, [calendarWeeks]);

  const langBreakdown = githubData?.languageBreakdown || [];
  const totalLangRepos = langBreakdown.reduce((s, l) => s + l.count, 0) || 1;
  const featuredRepos = (githubData?.repos || []).filter((r) => !r.isPrivate).slice(0, 4);
  const latestCommits = (githubData?.latestCommits || []).slice(0, 10);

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
                      {excerpt.length > 190 ? `${excerpt.slice(0, 190).replace(/\s+\S*$/, '').replace(/[.,;:!?]+$/, '')}…` : excerpt}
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
              <h2 id="activity-heading" className="pf-h2">
                GitHub Activity
              </h2>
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
                    {currentYear?.year || 2026} · STREAK
                  </div>
                  <div style={{ fontSize: '1.65rem', fontWeight: 700, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15, marginTop: 4, color: 'var(--rose)' }}>
                    {currentYear?.total ?? 0}
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-subtle)', marginTop: 2 }}>
                    {longestStreak > 0 ? `${longestStreak}d max streak` : 'current year'}
                  </div>
                </div>
              </div>

              {/* 52-Week Velocity Terrain Waveform */}
              {weeklyTotals.length > 0 && (
                <div style={{ marginTop: '1.15rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: 'var(--font-mono)', fontSize: '0.68rem', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--ink-subtle)', letterSpacing: '0.07em' }}>
                      52W VELOCITY WAVEFORM
                    </span>
                    <span style={{ color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>
                      <span style={{ color: 'var(--sage)' }}>Wk {formatShortDate(activeWeek?.startDate)}</span> · {activeWeek?.total ?? 0} commits
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 520 68"
                    width="100%"
                    height="68"
                    role="img"
                    aria-label="Rolling 52-week GitHub commit velocity waveform"
                    style={{ display: 'block', overflow: 'visible', cursor: 'crosshair' }}
                    onMouseLeave={() => setHoveredWeekIdx(null)}
                  >
                    <defs>
                      <linearGradient id="gh-spline-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ef625e" stopOpacity="0.45" />
                        <stop offset="85%" stopColor="#b83b38" stopOpacity="0.06" />
                        <stop offset="100%" stopColor="#b83b38" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="64" x2="520" y2="64" stroke="rgba(242,240,236,0.12)" strokeWidth="1" />
                    <path d={spline.area} fill="url(#gh-spline-fill)" />
                    <path d={spline.line} fill="none" stroke="#ef625e" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />

                    {activeWeek && (
                      <g pointerEvents="none">
                        <line x1={activeWeek.x} y1="6" x2={activeWeek.x} y2="64" stroke="rgba(196,168,78,0.45)" strokeDasharray="2 2" strokeWidth="1" />
                        <circle cx={activeWeek.x} cy={activeWeek.y} r="3.2" fill="#f2f0ec" stroke="#d14d4a" strokeWidth="2" />
                      </g>
                    )}

                    {/* Invisible hover slices across the 52 weeks */}
                    {spline.coords.map((pt, idx) => (
                      <rect
                        key={pt.startDate || idx}
                        x={Math.max(0, pt.x - 5)}
                        y="0"
                        width="10"
                        height="68"
                        fill="transparent"
                        onMouseEnter={() => setHoveredWeekIdx(idx)}
                      />
                    ))}
                  </svg>
                </div>
              )}

              {/* True 52x7 Crimson Mineral Lattice Heatmap */}
              {calendarWeeks.length > 0 && (
                <div style={{ marginTop: '1.05rem', paddingTop: '0.95rem', borderTop: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: 'var(--font-mono)', fontSize: '0.68rem', marginBottom: '0.45rem', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--ink-subtle)', letterSpacing: '0.07em' }}>
                      DAILY MATRIX · 364 DAYS
                    </span>
                    <span style={{ color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>
                      <span style={{ color: 'var(--brass)' }}>{formatShortDate(inspectedDay?.date)}</span> · {inspectedDay?.count ?? 0} {inspectedDay?.count === 1 ? 'commit' : 'commits'}
                    </span>
                  </div>

                  {/* Month header track */}
                  <div style={{ position: 'relative', height: 14, marginBottom: 3, fontFamily: 'var(--font-mono)', fontSize: '0.58rem', color: 'var(--ink-subtle)' }}>
                    {monthLabels.map((m) => (
                      <span
                        key={`${m.label}-${m.colIdx}`}
                        style={{
                          position: 'absolute',
                          left: `${(m.colIdx / calendarWeeks.length) * 100}%`,
                          top: 0,
                        }}
                      >
                        {m.label}
                      </span>
                    ))}
                  </div>

                  <svg
                    viewBox={`0 0 ${calendarWeeks.length * 10} 68`}
                    width="100%"
                    role="img"
                    aria-label="52-week daily GitHub contribution heatmap"
                    style={{ display: 'block' }}
                    onMouseLeave={() => setHoveredDay(null)}
                  >
                    {calendarWeeks.map((week, wIdx) =>
                      week.map((day, dIdx) => {
                        const isActive = hoveredDay?.date === day.date;
                        return (
                          <rect
                            key={day.date}
                            x={wIdx * 10 + 1}
                            y={dIdx * 10}
                            width="8"
                            height="8"
                            rx="1.5"
                            fill={getHeatmapColor(day.count)}
                            stroke={isActive ? '#f2f0ec' : day.count >= 10 ? 'rgba(246, 224, 154, 0.35)' : 'none'}
                            strokeWidth={isActive ? '1.1' : '0.6'}
                            style={{ cursor: 'pointer' }}
                            onMouseEnter={() => setHoveredDay(day)}
                          />
                        );
                      })
                    )}
                  </svg>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.45rem', fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-subtle)' }}>
                    <span>Peak day: {bestDay.count} commits</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      Less
                      {[0, 1, 3, 6, 10].map((level) => (
                        <span
                          key={level}
                          aria-hidden="true"
                          style={{
                            display: 'inline-block',
                            width: 8,
                            height: 8,
                            borderRadius: 1.5,
                            background: getHeatmapColor(level),
                          }}
                        />
                      ))}
                      More
                    </span>
                  </div>
                </div>
              )}

              {/* Public Repo Language Composition Bar */}
              {langBreakdown.length > 0 && (
                <div style={{ marginTop: '0.95rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border)' }}>
                  <div style={{ height: 6, borderRadius: 2, overflow: 'hidden', display: 'flex', gap: 2 }}>
                    {langBreakdown.map((item) => (
                      <div
                        key={item.language}
                        style={{
                          width: `${(item.count / totalLangRepos) * 100}%`,
                          background: LANG_COLORS[item.language] || 'var(--ink-subtle)',
                        }}
                        title={`${item.language}: ${item.count} repos`}
                      />
                    ))}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem 1rem', marginTop: '0.45rem', fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--ink-subtle)' }}>
                    {langBreakdown.map((item) => (
                      <span key={item.language} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 6, height: 6, borderRadius: 1, background: LANG_COLORS[item.language] || 'var(--ink-subtle)' }} />
                        <span style={{ color: 'var(--ink-muted)' }}>{item.language}</span>
                        <span>{Math.round((item.count / totalLangRepos) * 100)}%</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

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
              <h2 className="pf-h2">Goodreads</h2>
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

      {/* Auto-Synced 10 Latest GitHub Commits Section */}
      {latestCommits.length > 0 && (
        <section id="commits" className="pf-section" aria-labelledby="commits-heading">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '1rem',
              flexWrap: 'wrap',
              marginBottom: '1.25rem',
            }}
          >
            <h2 id="commits-heading" className="pf-h2">
              Latest Commits
            </h2>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.72rem',
                color: 'var(--ink-subtle)',
                letterSpacing: '0.06em',
              }}
            >
              AUTO-SYNCED FROM GITHUB · LAST {latestCommits.length}
            </span>
          </div>

          <div className="pf-frame" style={{ padding: '0.35rem 1.25rem' }}>
            {latestCommits.map((commit, idx) => (
              <a
                key={commit.sha}
                href={commit.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'auto minmax(0, 1fr) auto auto',
                  alignItems: 'center',
                  gap: '0.85rem',
                  paddingBlock: '0.72rem',
                  borderTop: idx === 0 ? 'none' : '1px solid rgba(242, 240, 236, 0.07)',
                  textDecoration: 'none',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.7rem',
                    color: 'var(--rose)',
                    background: 'rgba(209, 77, 74, 0.12)',
                    border: '1px solid rgba(209, 77, 74, 0.28)',
                    borderRadius: 4,
                    padding: '2px 6px',
                  }}
                >
                  <GitCommitHorizontal size={12} /> {commit.shortSha}
                </span>

                <span
                  style={{
                    color: 'var(--ink)',
                    fontSize: '0.88rem',
                    fontWeight: 500,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {commit.message}
                </span>

                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.7rem',
                    color: 'var(--brass)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {commit.repo}
                </span>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    color: 'var(--ink-subtle)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatShortDate(commit.date?.slice(0, 10))}
                  <ArrowUpRight size={13} />
                </span>
              </a>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
