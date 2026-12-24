import fs from 'node:fs';
import path from 'node:path';
import { BLOG_POSTS } from '../src/data/posts.js';

export const SITE_URL = 'https://saadibra.mooo.com';
export const SITE_NAME = "The Nomad's Land Gazette";
export const AUTHOR_NAME = 'Saad Ibra';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/doodle-island.png`;
export const DEFAULT_OG_WIDTH = '577';
export const DEFAULT_OG_HEIGHT = '433';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

export function toIsoDate(dateStr) {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return '2026-01-01';
  return parsed.toISOString().slice(0, 10);
}

export function toRssDate(dateStr) {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return new Date('2026-01-01T00:00:00Z').toUTCString();
  return parsed.toUTCString();
}

export function buildExcerpt(post, maxLen = 158) {
  const first = post.content?.[0] || post.subtitle || post.title;
  if (first.length <= maxLen) return first;
  return `${first.slice(0, maxLen).replace(/\s+\S*$/, '').replace(/[.,;:!?]+$/, '')}…`;
}

export function parseReadMinutes(readTime = '') {
  const m = String(readTime).match(/(\d+)/);
  return m ? Math.max(1, Number(m[1])) : 3;
}

export function getWordCount(post) {
  return (post.content || []).join(' ').trim().split(/\s+/).filter(Boolean).length;
}

export function getPostUrl(post) {
  return `${SITE_URL}/blogs/${encodeURIComponent(post.id)}/`;
}

function buildFontsAndHeadBase() {
  return [
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />',
    '<meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />',
    '<meta name="theme-color" content="#f4f1ea" />',
    '<link rel="icon" type="image/svg+xml" href="/favicon.svg?v=4" />',
    '<link rel="icon" type="image/png" href="/apple-touch-icon.png" />',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
    `<link rel="alternate" type="application/rss+xml" title="${escapeHtml(SITE_NAME)} RSS" href="${SITE_URL}/blogs/rss.xml" />`,
    '<link rel="preconnect" href="https://fonts.googleapis.com" />',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
    '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;0,900;1,400&display=swap" rel="stylesheet" />',
  ].join('\n    ');
}

export function buildArticleHead(post) {
  const url = getPostUrl(post);
  const isoDate = toIsoDate(post.date);
  const desc = buildExcerpt(post);
  const fullTitle = post.subtitle
    ? `${post.title} (${post.subtitle}) · ${SITE_NAME}`
    : `${post.title} · ${SITE_NAME}`;
  const keywords = [...(post.tags || []), AUTHOR_NAME, SITE_NAME, "Nomad's Land", 'essay'].join(', ');
  const wordCount = getWordCount(post);
  const readMins = parseReadMinutes(post.readTime);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        headline: post.title,
        ...(post.subtitle ? { alternativeHeadline: post.subtitle } : {}),
        description: desc,
        image: {
          '@type': 'ImageObject',
          url: DEFAULT_OG_IMAGE,
          width: Number(DEFAULT_OG_WIDTH),
          height: Number(DEFAULT_OG_HEIGHT),
        },
        datePublished: isoDate,
        dateModified: isoDate,
        inLanguage: 'en-US',
        wordCount,
        timeRequired: `PT${readMins}M`,
        keywords: (post.tags || []).join(', '),
        articleSection: post.tags?.[0] || 'Essays',
        articleBody: (post.content || []).join('\n\n'),
        author: {
          '@type': 'Person',
          name: post.author || AUTHOR_NAME,
          url: `${SITE_URL}/`,
          sameAs: [
            'https://github.com/saad-ibra',
            'https://linkedin.com/in/saadibrahimkhan',
            'https://www.goodreads.com/user/show/198640001',
          ],
        },
        publisher: {
          '@type': 'Person',
          name: AUTHOR_NAME,
          url: `${SITE_URL}/`,
          image: DEFAULT_OG_IMAGE,
        },
        isPartOf: {
          '@type': 'Blog',
          '@id': `${SITE_URL}/blogs/#blog`,
          name: SITE_NAME,
          url: `${SITE_URL}/blogs/`,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': url,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: SITE_NAME, item: `${SITE_URL}/blogs/` },
          { '@type': 'ListItem', position: 3, name: post.title, item: url },
        ],
      },
    ],
  };

  const articleTags = (post.tags || [])
    .map((t) => `<meta property="article:tag" content="${escapeHtml(t)}" />`)
    .join('\n    ');

  return `${buildFontsAndHeadBase()}
    <title>${escapeHtml(fullTitle)}</title>
    <meta name="title" content="${escapeHtml(fullTitle)}" />
    <meta name="description" content="${escapeHtml(desc)}" />
    <meta name="keywords" content="${escapeHtml(keywords)}" />
    <meta name="author" content="${escapeHtml(post.author || AUTHOR_NAME)}" />
    <link rel="canonical" href="${escapeHtml(url)}" />

    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${escapeHtml(url)}" />
    <meta property="og:title" content="${escapeHtml(post.title)}" />
    <meta property="og:description" content="${escapeHtml(desc)}" />
    <meta property="og:image" content="${DEFAULT_OG_IMAGE}" />
    <meta property="og:image:width" content="${DEFAULT_OG_WIDTH}" />
    <meta property="og:image:height" content="${DEFAULT_OG_HEIGHT}" />
    <meta property="og:image:alt" content="${escapeHtml(post.title)}" />
    <meta property="article:published_time" content="${isoDate}" />
    <meta property="article:modified_time" content="${isoDate}" />
    <meta property="article:author" content="${escapeHtml(post.author || AUTHOR_NAME)}" />
    <meta property="article:section" content="${escapeHtml(post.tags?.[0] || 'Essays')}" />
    ${articleTags}

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:url" content="${escapeHtml(url)}" />
    <meta name="twitter:title" content="${escapeHtml(post.title)}" />
    <meta name="twitter:description" content="${escapeHtml(desc)}" />
    <meta name="twitter:image" content="${DEFAULT_OG_IMAGE}" />
    <meta name="twitter:image:alt" content="${escapeHtml(post.title)}" />

    <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>`;
}

export function buildArticleNoscript(post) {
  const isoDate = toIsoDate(post.date);
  const paras = (post.content || []).map((p) => `<p>${escapeHtml(p)}</p>`).join('\n        ');
  const tags = (post.tags || []).map((t) => `<span>${escapeHtml(t)}</span>`).join(' · ');
  return `<noscript>
      <article style="max-width:740px;margin:0 auto;padding:32px 20px;font-family:Georgia,serif;color:#1a1a1a;line-height:1.7;">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blogs/">${escapeHtml(SITE_NAME)}</a> / ${escapeHtml(post.title)}</nav>
        <h1>${escapeHtml(post.title)}</h1>
        ${post.subtitle ? `<h2>${escapeHtml(post.subtitle)}</h2>` : ''}
        <p><strong>By ${escapeHtml(post.author || AUTHOR_NAME)}</strong> · <time datetime="${isoDate}">${escapeHtml(post.date)}</time>${post.readTime ? ` · ${escapeHtml(post.readTime)}` : ''}</p>
        ${paras}
        ${tags ? `<p>${tags}</p>` : ''}
      </article>
    </noscript>`;
}

export function buildGazetteIndexHead(posts = BLOG_POSTS) {
  const url = `${SITE_URL}/blogs/`;
  const title = `${SITE_NAME} · Essays, Book Reviews & Dispatches by ${AUTHOR_NAME}`;
  const desc = `Essays, book reviews, philosophy notes, and dispatches by ${AUTHOR_NAME} inside ${SITE_NAME}.`;
  const allTags = Array.from(new Set(posts.flatMap((p) => p.tags || [])));
  const keywords = [SITE_NAME, AUTHOR_NAME, "Nomad's Land", 'blog', 'book reviews', 'essays', ...allTags].join(', ');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Blog',
        '@id': `${url}#blog`,
        name: SITE_NAME,
        url,
        description: desc,
        inLanguage: 'en-US',
        author: { '@type': 'Person', name: AUTHOR_NAME, url: `${SITE_URL}/` },
        publisher: { '@type': 'Person', name: AUTHOR_NAME, url: `${SITE_URL}/` },
        blogPost: posts.map((p) => ({
          '@type': 'BlogPosting',
          headline: p.title,
          url: getPostUrl(p),
          datePublished: toIsoDate(p.date),
          author: { '@type': 'Person', name: p.author || AUTHOR_NAME },
        })),
      },
      {
        '@type': 'ItemList',
        name: `${SITE_NAME} Issues`,
        itemListElement: posts.map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: p.title,
          url: getPostUrl(p),
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: SITE_NAME, item: url },
        ],
      },
    ],
  };

  return `${buildFontsAndHeadBase()}
    <title>${escapeHtml(title)}</title>
    <meta name="title" content="${escapeHtml(title)}" />
    <meta name="description" content="${escapeHtml(desc)}" />
    <meta name="keywords" content="${escapeHtml(keywords)}" />
    <meta name="author" content="${escapeHtml(AUTHOR_NAME)}" />
    <link rel="canonical" href="${url}" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(desc)}" />
    <meta property="og:image" content="${DEFAULT_OG_IMAGE}" />
    <meta property="og:image:width" content="${DEFAULT_OG_WIDTH}" />
    <meta property="og:image:height" content="${DEFAULT_OG_HEIGHT}" />
    <meta property="og:image:alt" content="${escapeHtml(SITE_NAME)}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:url" content="${url}" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(desc)}" />
    <meta name="twitter:image" content="${DEFAULT_OG_IMAGE}" />
    <meta name="twitter:image:alt" content="${escapeHtml(SITE_NAME)}" />

    <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>`;
}

export function buildGazetteIndexNoscript(posts = BLOG_POSTS) {
  const items = posts
    .map(
      (p) =>
        `<li><a href="/blogs/${encodeURIComponent(p.id)}/">${escapeHtml(p.title)}</a>${p.subtitle ? ` — ${escapeHtml(p.subtitle)}` : ''} (${escapeHtml(p.date)})</li>`
    )
    .join('\n          ');
  return `<noscript>
      <main style="max-width:740px;margin:0 auto;padding:32px 20px;font-family:Georgia,serif;color:#1a1a1a;">
        <h1>${escapeHtml(SITE_NAME)}</h1>
        <p>Essays, book reviews, and dispatches by ${escapeHtml(AUTHOR_NAME)}.</p>
        <ul>
          ${items}
        </ul>
        <p><a href="/">Back to ${escapeHtml(AUTHOR_NAME)}</a></p>
      </main>
    </noscript>`;
}

export function buildRssXml(posts = BLOG_POSTS) {
  const items = posts
    .map((p) => {
      const url = getPostUrl(p);
      const cats = (p.tags || []).map((t) => `      <category>${escapeXml(t)}</category>`).join('\n');
      return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${escapeXml(toRssDate(p.date))}</pubDate>
      <author>saadibrahimkhan@nomadsland (${escapeXml(p.author || AUTHOR_NAME)})</author>
      <description>${escapeXml(buildExcerpt(p, 260))}</description>
${cats}
    </item>`;
    })
    .join('\n');

  const latestBuildDate = posts[0] ? toRssDate(posts[0].date) : new Date().toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${SITE_URL}/blogs/</link>
    <description>${escapeXml(`Essays, book reviews, and dispatches by ${AUTHOR_NAME}.`)}</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(latestBuildDate)}</lastBuildDate>
    <atom:link href="${SITE_URL}/blogs/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

export function buildSitemapXml(posts = BLOG_POSTS) {
  const latestPostDate = posts[0] ? toIsoDate(posts[0].date) : '2026-01-01';
  const staticUrls = [
    { loc: `${SITE_URL}/`, lastmod: latestPostDate, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_URL}/nomadsland/`, changefreq: 'weekly', priority: '0.95' },
    { loc: `${SITE_URL}/relatrix/`, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/blogs/`, lastmod: latestPostDate, changefreq: 'weekly', priority: '0.85' },
    { loc: `${SITE_URL}/contact/`, changefreq: 'monthly', priority: '0.5' },
  ];
  const postUrls = posts.map((p) => ({
    loc: getPostUrl(p),
    lastmod: toIsoDate(p.date),
    changefreq: 'monthly',
    priority: '0.8',
  }));
  const entries = [...staticUrls, ...postUrls]
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

/**
 * Generates static per-article HTML pages (`dist/blogs/<slug>/index.html`),
 * enhanced Gazette index (`dist/blogs/index.html`), RSS feed (`dist/blogs/rss.xml`),
 * and up-to-date `dist/sitemap.xml` after Vite builds `dist/`.
 */
export function generateGazetteArtifacts(distDir) {
  const blogsIndexPath = path.join(distDir, 'blogs', 'index.html');
  if (!fs.existsSync(blogsIndexPath)) return;

  const builtIndexHtml = fs.readFileSync(blogsIndexPath, 'utf8');
  const scriptMatches = builtIndexHtml.match(/<script\b[^>]*type="module"[^>]*><\/script>/gi) || [];
  const preloadMatches = builtIndexHtml.match(/<link\b[^>]*rel="(?:stylesheet|modulepreload)"[^>]*>/gi) || [];
  const bundleTags = [...preloadMatches, ...scriptMatches].join('\n    ');

  // 1. Upgrade dist/blogs/index.html with full Gazette SEO + JSON-LD + noscript index
  const upgradedIndexHtml = `<!doctype html>
<html lang="en">
  <head>
    ${buildGazetteIndexHead(BLOG_POSTS)}
    ${bundleTags}
  </head>
  <body style="background-color:#f4f1ea;margin:0;padding:0;color:#1a1a1a;">
    ${buildGazetteIndexNoscript(BLOG_POSTS)}
    <div id="root"></div>
  </body>
</html>
`;
  fs.writeFileSync(blogsIndexPath, upgradedIndexHtml, 'utf8');

  // 2. Generate dist/blogs/<slug>/index.html for every article in BLOG_POSTS
  for (const post of BLOG_POSTS) {
    const postDir = path.join(distDir, 'blogs', post.id);
    fs.mkdirSync(postDir, { recursive: true });
    const postHtml = `<!doctype html>
<html lang="en">
  <head>
    ${buildArticleHead(post)}
    ${bundleTags}
  </head>
  <body style="background-color:#f4f1ea;margin:0;padding:0;color:#1a1a1a;">
    ${buildArticleNoscript(post)}
    <div id="root"></div>
  </body>
</html>
`;
    fs.writeFileSync(path.join(postDir, 'index.html'), postHtml, 'utf8');
  }

  // 3. Generate RSS 2.0 feed & fresh sitemap.xml
  fs.writeFileSync(path.join(distDir, 'blogs', 'rss.xml'), buildRssXml(BLOG_POSTS), 'utf8');
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), buildSitemapXml(BLOG_POSTS), 'utf8');
}
