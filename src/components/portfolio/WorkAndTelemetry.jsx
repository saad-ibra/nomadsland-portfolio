import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, GitBranch, GitCommitHorizontal, Newspaper } from 'lucide-react';
import { BLOG_POSTS } from '../../data/posts';
import { fetchLiveGithubData } from '../../services/githubTelemetry';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const LANG_COLORS = {
  Kotlin: '#d14d4a',
  Python: '#ebe2d2',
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

/** Shared fetch hook for live GitHub telemetry (with static fallback) and Goodreads snapshot. */
export function usePortfolioTelemetry() {
  const [githubData, setGithubData] = useState(null);
  const [goodreadsData, setGoodreadsData] = useState(null);

  useEffect(() => {
    let active = true;
    fetchLiveGithubData()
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

  return { githubData, goodreadsData };
}

export function LatestCommitsSection({ githubData }) {
  const latestCommits = (githubData?.latestCommits || []).slice(0, 10);
  if (latestCommits.length === 0) return null;

  return (
    <section id="commits" data-cursor="telemetry" className="pf-section" aria-labelledby="commits-heading">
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
      </div>

      <div className="pf-frame" style={{ padding: '0.35rem 1.25rem' }}>
        {latestCommits.map((commit) => (
          <a
            key={commit.sha}
            href={commit.url}
            target="_blank"
            rel="noopener noreferrer"
            className="pf-commit-row"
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
  );
}

export function GithubActivitySection({ githubData }) {
  const [hoveredDay, setHoveredDay] = useState(null);
  const [hoveredWeekIdx, setHoveredWeekIdx] = useState(null);
  const calendarWeeks = useMemo(() => githubData?.calendarWeeks || [], [githubData]);
  const { weeklyTotals, maxWeek } = useMemo(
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

  const monthLabels = useMemo(() => {
    const labels = [];
    let lastMonth = -1;
    calendarWeeks.forEach((week, colIdx) => {
      const firstDate = week[0]?.date;
      if (!firstDate) return;
      const month = parseInt(firstDate.split('-')[1], 10) - 1;
      if (month !== lastMonth) {
        if (colIdx <= calendarWeeks.length - 3 && (labels.length === 0 || colIdx - labels[labels.length - 1].colIdx >= 3)) {
          labels.push({ colIdx, label: MONTHS[month] });
        }
        lastMonth = month;
      }
    });
    return labels;
  }, [calendarWeeks]);

  return (
    <section id="activity" data-cursor="telemetry" className="pf-section" aria-labelledby="activity-heading">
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
        {/* Velocity Waveform */}
        {weeklyTotals.length > 0 && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: 'var(--font-mono)', fontSize: '0.68rem', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--ink-subtle)', letterSpacing: '0.07em' }}>
                VELOCITY WAVEFORM
              </span>
              {activeWeek?.startDate && hoveredWeekIdx !== null && (
                <span style={{ color: 'var(--sage)' }}>
                  {formatShortDate(activeWeek.startDate)}
                </span>
              )}
            </div>

            <svg
              viewBox="-8 0 536 74"
              width="100%"
              role="img"
              aria-label="Rolling 52-week GitHub commit velocity waveform"
              style={{ display: 'block', width: '100%', height: 'auto', maxHeight: 84, overflow: 'visible', cursor: 'crosshair' }}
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

              {activeWeek && hoveredWeekIdx !== null && (
                <g pointerEvents="none">
                  <line x1={activeWeek.x} y1="6" x2={activeWeek.x} y2="64" stroke="rgba(235,226,210,0.45)" strokeDasharray="2 2" strokeWidth="1" />
                  <circle cx={activeWeek.x} cy={activeWeek.y} r="3.2" fill="#f2f0ec" stroke="#d14d4a" strokeWidth="2" />
                </g>
              )}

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

        {/* Daily Contribution Matrix Heatmap */}
        {calendarWeeks.length > 0 && (
          <div style={{ marginTop: weeklyTotals.length > 0 ? '1.1rem' : 0, paddingTop: weeklyTotals.length > 0 ? '0.95rem' : 0, borderTop: weeklyTotals.length > 0 ? '1px solid var(--border)' : 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: 'var(--font-mono)', fontSize: '0.68rem', marginBottom: '0.45rem', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--ink-subtle)', letterSpacing: '0.07em' }}>
                DAILY MATRIX
              </span>
              {hoveredDay?.date && (
                <span style={{ color: 'var(--brass)' }}>
                  {formatShortDate(hoveredDay.date)}
                </span>
              )}
            </div>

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
              viewBox={`-1 -1 ${calendarWeeks.length * 10 + 2} 72`}
              width="100%"
              role="img"
              aria-label="52-week daily GitHub contribution heatmap"
              style={{ display: 'block', width: '100%', height: 'auto', overflow: 'visible' }}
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

            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginTop: '0.45rem', fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--ink-subtle)' }}>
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
      </div>
    </section>
  );
}

export function GazetteSection() {
  return (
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
              href={`/blogs/${encodeURIComponent(post.id)}/`}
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
  );
}

export function GoodreadsSection() {
  return (
    <section id="goodreads" className="pf-section" aria-labelledby="goodreads-heading">
      <div
        className="pf-frame"
        style={{
          padding: '1.25rem 1.35rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <h2 id="goodreads-heading" className="pf-h2" style={{ margin: 0 }}>
            Goodreads
          </h2>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.76rem',
              color: 'var(--ink-subtle)',
            }}
          >
            goodreads.com/user/show/198640001
          </span>
        </div>
        <a
          href="https://www.goodreads.com/user/show/198640001"
          target="_blank"
          rel="noopener noreferrer"
          className="pf-btn-secondary"
          style={{ minHeight: 38, padding: '0.4rem 0.9rem', fontSize: '0.82rem' }}
        >
          <BookOpen size={14} /> Goodreads Profile <ArrowUpRight size={14} />
        </a>
      </div>
    </section>
  );
}
