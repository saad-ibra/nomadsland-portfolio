import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { BLOG_POSTS } from '../data/posts';

const GAZETTE_TITLE = "The Nomad's Land Gazette · Essays, Book Reviews & Dispatches by Saad Ibra";
const GAZETTE_DESC = "Essays, book reviews, philosophy notes, and dispatches by Saad Ibra inside The Nomad's Land Gazette.";
const SITE_ORIGIN = 'https://saadibra.mooo.com';

function toIsoDate(dateStr) {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return '2026-01-01';
  return parsed.toISOString().slice(0, 10);
}

function getExcerpt(post, maxLen = 158) {
  const first = post.content?.[0] || post.subtitle || post.title;
  if (first.length <= maxLen) return first;
  return `${first.slice(0, maxLen).replace(/\s+\S*$/, '').replace(/[.,;:!?]+$/, '')}…`;
}

function readSlugFromLocation() {
  if (typeof window === 'undefined') return null;
  const pathMatch = window.location.pathname.match(/^\/blogs\/([^/]+)\/?$/);
  if (pathMatch) {
    const candidate = decodeURIComponent(pathMatch[1]);
    if (BLOG_POSTS.some((p) => p.id === candidate)) return candidate;
  }
  const param = new URLSearchParams(window.location.search).get('post');
  if (param && BLOG_POSTS.some((p) => p.id === param)) return param;
  return null;
}

function syncHeadMeta(post) {
  const title = post
    ? `${post.subtitle ? `${post.title} (${post.subtitle})` : post.title} · The Nomad's Land Gazette`
    : GAZETTE_TITLE;
  const desc = post ? getExcerpt(post) : GAZETTE_DESC;
  const canonicalUrl = post
    ? `${SITE_ORIGIN}/blogs/${encodeURIComponent(post.id)}/`
    : `${SITE_ORIGIN}/blogs/`;

  document.title = title;

  const setMeta = (selector, attr, value) => {
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      const [key, val] = attr;
      el.setAttribute(key, val);
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  };

  setMeta('meta[name="description"]', ['name', 'description'], desc);
  setMeta('meta[property="og:title"]', ['property', 'og:title'], post ? post.title : title);
  setMeta('meta[property="og:description"]', ['property', 'og:description'], desc);
  setMeta('meta[property="og:url"]', ['property', 'og:url'], canonicalUrl);
  setMeta('meta[name="twitter:title"]', ['name', 'twitter:title'], post ? post.title : title);
  setMeta('meta[name="twitter:description"]', ['name', 'twitter:description'], desc);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);
}

export default function BlogApp() {
  const [selectedPostId, setSelectedPostId] = useState(() => readSlugFromLocation());

  // Normalize legacy ?post=<slug> URLs into clean /blogs/<slug>/ endpoints
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('post');
    if (param && BLOG_POSTS.some((p) => p.id === param)) {
      window.history.replaceState({ slug: param }, '', `/blogs/${encodeURIComponent(param)}/`);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => setSelectedPostId(readSlugFromLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.body.style.backgroundColor = '#f4f1ea';
    document.body.style.margin = '0';
    document.body.style.color = '#1a1a1a';
    document.body.classList.add('no-crt');
    return () => {
      document.body.classList.remove('no-crt');
    };
  }, []);

  const selectedIndex = BLOG_POSTS.findIndex((p) => p.id === selectedPostId);
  const selectedPost = selectedIndex >= 0 ? BLOG_POSTS[selectedIndex] : null;
  const prevPost = selectedIndex >= 0 && selectedIndex < BLOG_POSTS.length - 1 ? BLOG_POSTS[selectedIndex + 1] : null;
  const nextPost = selectedIndex > 0 ? BLOG_POSTS[selectedIndex - 1] : null;

  useEffect(() => {
    syncHeadMeta(selectedPost);
  }, [selectedPost]);

  const navigateTo = useCallback((slug, e) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)) return;
    if (e) e.preventDefault();
    const targetPath = slug ? `/blogs/${encodeURIComponent(slug)}/` : '/blogs/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ slug }, '', targetPath);
    }
    setSelectedPostId(slug);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const issueDateLabel = selectedPost
    ? selectedPost.date
    : new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="blog-app-wrapper">
      <main className="blog-main">
        {/* Newspaper Masthead — uses <p> when inside an article so the article title is the sole <h1> */}
        <header className="blog-header">
          <div className="blog-top-links">
            <a href="/" className="blog-site-link">← Saad Ibra</a>
            <a href="/blogs/rss.xml" className="blog-site-link">RSS Feed</a>
          </div>
          {selectedPost ? (
            <div className="blog-title">
              <a href="/blogs/" onClick={(e) => navigateTo(null, e)} className="blog-title-link">
                The Nomad&apos;s Land Gazette
              </a>
            </div>
          ) : (
            <h1 className="blog-title">
              <a href="/blogs/" onClick={(e) => navigateTo(null, e)} className="blog-title-link">
                The Nomad&apos;s Land Gazette
              </a>
            </h1>
          )}
          <div className="blog-meta-bar">
            <span>Vol. I, No. {BLOG_POSTS.length}</span>
            <span>{issueDateLabel}</span>
            <span>Free Edition</span>
          </div>
        </header>

        {!selectedPost ? (
          /* --- FRONT PAGE LIST VIEW --- */
          <section aria-label="Published issues">
            <div className="blog-grid">
              {BLOG_POSTS.map((post, index) => (
                <article
                  key={post.id}
                  className={`blog-card ${index % 2 === 0 ? 'even-card' : 'odd-card'}`}
                >
                  <a
                    href={`/blogs/${encodeURIComponent(post.id)}/`}
                    onClick={(e) => navigateTo(post.id, e)}
                    className="blog-card-link"
                  >
                    <h2 className="card-title">{post.title}</h2>

                    {post.subtitle && (
                      <h3 className="card-subtitle">{post.subtitle}</h3>
                    )}

                    <div className="card-meta">
                      By {post.author || 'Saad Ibra'} &nbsp; | &nbsp;{' '}
                      <time dateTime={toIsoDate(post.date)}>{post.date}</time>
                      {post.readTime ? `  |  ${post.readTime}` : ''}
                    </div>

                    <p className="card-excerpt">{post.content[0]}</p>

                    <div className="tags-container">
                      {(post.tags || []).map((tag) => (
                        <span key={tag} className="tag-pill">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </a>
                </article>
              ))}
            </div>
          </section>
        ) : (
          /* --- FULL ARTICLE VIEW --- */
          <article className="full-post" itemScope itemType="https://schema.org/BlogPosting">
            <nav className="post-breadcrumb" aria-label="Breadcrumb">
              <a href="/">Home</a>
              <span>/</span>
              <a href="/blogs/" onClick={(e) => navigateTo(null, e)}>Gazette</a>
              <span>/</span>
              <span aria-current="page">{selectedPost.title}</span>
            </nav>

            <a
              href="/blogs/"
              onClick={(e) => navigateTo(null, e)}
              className="post-return-btn"
            >
              <ArrowLeft size={16} />
              Return to Front Page
            </a>

            <header className="post-header">
              <h1 className="post-title" itemProp="headline">
                {selectedPost.title}
              </h1>

              {selectedPost.subtitle && (
                <h2 className="post-subtitle" itemProp="alternativeHeadline">
                  {selectedPost.subtitle}
                </h2>
              )}

              <div className="post-meta">
                <strong itemProp="author">By {selectedPost.author || 'Saad Ibra'}</strong> &nbsp; | &nbsp;{' '}
                <time dateTime={toIsoDate(selectedPost.date)} itemProp="datePublished">
                  {selectedPost.date}
                </time>
                {selectedPost.readTime && (
                  <>
                    {' '}
                    &nbsp; | &nbsp; {selectedPost.readTime}
                  </>
                )}
              </div>
            </header>

            <div className="post-content" itemProp="articleBody">
              {selectedPost.content.map((paragraph, index) => (
                <p key={index} className={index === 0 ? 'first-paragraph' : ''}>
                  {index === 0 ? (
                    <span className="dropcap">{paragraph.charAt(0)}</span>
                  ) : null}
                  {index === 0 ? paragraph.substring(1) : paragraph}
                </p>
              ))}
            </div>

            <footer className="post-footer">
              {(selectedPost.tags || []).map((tag) => (
                <span key={tag} className="footer-tag-pill">
                  {tag}
                </span>
              ))}
            </footer>

            {(prevPost || nextPost) && (
              <nav className="post-sibling-nav" aria-label="Adjacent issues">
                {prevPost ? (
                  <a href={`/blogs/${encodeURIComponent(prevPost.id)}/`} onClick={(e) => navigateTo(prevPost.id, e)}>
                    <ArrowLeft size={14} /> {prevPost.title}
                  </a>
                ) : <span />}
                {nextPost && (
                  <a href={`/blogs/${encodeURIComponent(nextPost.id)}/`} onClick={(e) => navigateTo(nextPost.id, e)}>
                    {nextPost.title} <ArrowRight size={14} />
                  </a>
                )}
              </nav>
            )}
          </article>
        )}
      </main>

      <style>{`
        .blog-app-wrapper {
          min-height: 100vh;
          background-color: #f4f1ea;
          background-image: radial-gradient(#e0ddd1 1px, transparent 1px);
          background-size: 32px 32px;
          color: #1a1a1a;
          font-family: "Georgia", "Times New Roman", serif;
          padding: 0 20px 80px;
          box-sizing: border-box;
          user-select: text;
          -webkit-user-select: text;
        }

        .blog-main {
          max-width: 900px;
          margin: 0 auto;
          background: #f4f1ea;
          padding: 36px 60px 48px;
          box-shadow: 0 0 40px rgba(0,0,0,0.05);
          border: 1px solid #e0ddd1;
        }

        .blog-header {
          text-align: center;
          border-bottom: 4px solid #1a1a1a;
          padding-bottom: 20px;
          margin-bottom: 36px;
          border-top: 1px solid #1a1a1a;
          padding-top: 14px;
        }

        .blog-top-links {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
          font-family: "Inter", "Helvetica Neue", sans-serif;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .blog-site-link {
          color: #444;
          text-decoration: none;
          font-weight: 600;
        }
        .blog-site-link:hover {
          color: #1a1a1a;
          text-decoration: underline;
        }

        .blog-title {
          font-family: "Playfair Display", "Georgia", serif;
          font-size: 56px;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: -1px;
          margin: 0 0 10px;
          line-height: 1.08;
        }

        .blog-title-link {
          color: inherit;
          text-decoration: none;
        }

        .blog-meta-bar {
          display: flex;
          justify-content: space-between;
          border-top: 1px solid #1a1a1a;
          border-bottom: 1px solid #1a1a1a;
          padding: 8px 0;
          font-family: "Inter", "Helvetica Neue", sans-serif;
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 1px;
          font-weight: 600;
        }

        .blog-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 40px;
          border-bottom: 2px solid #1a1a1a;
          padding-bottom: 40px;
          margin-bottom: 40px;
        }

        .blog-card.even-card {
          padding-right: 40px;
          border-right: 1px solid #d0ccc1;
        }

        .blog-card-link {
          display: block;
          color: inherit;
          text-decoration: none;
        }
        .blog-card-link:hover .card-title {
          text-decoration: underline;
          text-decoration-thickness: 2px;
          text-underline-offset: 4px;
        }

        .card-title {
          font-size: 28px;
          font-weight: 700;
          margin: 0 0 12px;
          line-height: 1.15;
          font-family: "Playfair Display", "Georgia", serif;
          color: #1a1a1a;
        }

        .card-subtitle {
          font-size: 16px;
          font-weight: 400;
          margin: 0 0 16px;
          color: #444;
          font-style: italic;
          line-height: 1.4;
        }

        .card-meta {
          font-family: "Inter", "Helvetica Neue", sans-serif;
          font-size: 11px;
          color: #555;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 16px;
          border-top: 1px solid #e0ddd1;
          border-bottom: 1px solid #e0ddd1;
          padding: 6px 0;
          display: inline-block;
        }

        .card-excerpt {
          font-family: "Georgia", serif;
          font-size: 15px;
          line-height: 1.6;
          color: #333;
          margin: 0 0 20px;
          display: -webkit-box;
          -webkit-line-clamp: 4;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .tags-container {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .tag-pill {
          font-family: "Inter", "Helvetica Neue", sans-serif;
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 1px;
          background: #e0ddd1;
          padding: 2px 8px;
          color: #1a1a1a;
        }

        .full-post {
          animation: fadeIn 0.45s ease;
        }

        .post-breadcrumb {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          margin-bottom: 14px;
          font-family: "Inter", "Helvetica Neue", sans-serif;
          font-size: 11px;
          color: #555;
          text-transform: uppercase;
          letter-spacing: 0.8px;
        }
        .post-breadcrumb a {
          color: #333;
          text-decoration: none;
        }
        .post-breadcrumb a:hover {
          text-decoration: underline;
        }

        .post-return-btn {
          background: transparent;
          border: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          font-size: 13px;
          font-family: "Inter", "Helvetica Neue", sans-serif;
          font-weight: 600;
          color: #1a1a1a;
          padding: 0 0 20px;
          text-transform: uppercase;
          letter-spacing: 1px;
          text-decoration: none;
        }
        .post-return-btn:hover {
          text-decoration: underline;
        }

        .post-header {
          margin-bottom: 40px;
          text-align: center;
        }

        .post-title {
          font-size: 46px;
          font-weight: 900;
          margin: 0 0 14px;
          line-height: 1.1;
          font-family: "Playfair Display", "Georgia", serif;
          color: #1a1a1a;
        }

        .post-subtitle {
          font-size: 22px;
          font-weight: 400;
          margin: 0 0 24px;
          color: #444;
          font-style: italic;
          font-family: "Playfair Display", "Georgia", serif;
        }

        .post-meta {
          font-family: "Inter", "Helvetica Neue", sans-serif;
          font-size: 12px;
          color: #1a1a1a;
          text-transform: uppercase;
          letter-spacing: 1px;
          border-top: 1px solid #1a1a1a;
          border-bottom: 1px solid #1a1a1a;
          padding: 12px 0;
          display: inline-block;
          min-width: 50%;
        }

        .post-content {
          font-size: 18px;
          line-height: 1.8;
          color: #222;
          column-count: 2;
          column-gap: 40px;
          column-rule: 1px solid #d0ccc1;
          text-align: justify;
        }

        .post-content p {
          margin: 0 0 24px;
          text-indent: 24px;
        }
        .post-content p.first-paragraph {
          text-indent: 0;
        }

        .dropcap {
          float: left;
          font-size: 64px;
          line-height: 52px;
          padding-top: 8px;
          padding-right: 8px;
          font-family: "Playfair Display", serif;
          font-weight: 900;
          color: #1a1a1a;
        }

        .post-footer {
          margin-top: 56px;
          padding-top: 28px;
          border-top: 2px solid #1a1a1a;
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          justify-content: center;
        }

        .footer-tag-pill {
          font-family: "Inter", "Helvetica Neue", sans-serif;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 1px;
          padding: 4px 12px;
          border: 1px solid #1a1a1a;
          color: #1a1a1a;
        }

        .post-sibling-nav {
          margin-top: 32px;
          padding-top: 20px;
          border-top: 1px solid #d0ccc1;
          display: flex;
          justify-content: space-between;
          gap: 16px;
          font-family: "Inter", "Helvetica Neue", sans-serif;
          font-size: 13px;
          font-weight: 600;
        }
        .post-sibling-nav a {
          color: #1a1a1a;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .post-sibling-nav a:hover {
          text-decoration: underline;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 768px) {
          .blog-app-wrapper {
            padding: 0 0 40px;
          }
          .blog-main {
            padding: 20px 16px 32px;
            box-shadow: none;
            border-left: none;
            border-right: none;
          }
          .blog-header {
            margin-bottom: 24px;
          }
          .blog-title {
            font-size: 32px;
          }
          .blog-meta-bar {
            flex-direction: column;
            gap: 8px;
            font-size: 10px;
            border-top: none;
            border-bottom: none;
            padding: 0;
          }
          .blog-meta-bar span {
            display: block;
            border-bottom: 1px solid #1a1a1a;
            padding-bottom: 4px;
          }
          .blog-meta-bar span:last-child {
            border-bottom: none;
          }
          .blog-grid {
            grid-template-columns: 1fr;
            gap: 24px;
          }
          .blog-card.even-card {
            padding-right: 0;
            border-right: none;
            border-bottom: 1px solid #d0ccc1;
            padding-bottom: 24px;
          }
          .card-title {
            font-size: 24px;
          }
          .post-header {
            margin-bottom: 24px;
          }
          .post-title {
            font-size: 28px;
          }
          .post-subtitle {
            font-size: 18px;
          }
          .post-meta {
            min-width: 100%;
            font-size: 10px;
            line-height: 1.6;
          }
          .post-content {
            column-count: 1;
            font-size: 16px;
            text-align: left;
          }
          .dropcap {
            font-size: 48px;
            line-height: 40px;
          }
        }
      `}</style>
    </div>
  );
}
