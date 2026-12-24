import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { BLOG_POSTS } from './src/data/posts.js';
import {
  buildArticleHead,
  buildArticleNoscript,
  buildGazetteIndexHead,
  buildGazetteIndexNoscript,
  buildRssXml,
  buildSitemapXml,
  generateGazetteArtifacts,
} from './scripts/gazette-seo.mjs';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

function gazetteSeoPlugin() {
  const distDir = resolve(__dirname, 'dist');

  const serveArticleRoute = async (req, res, next, isDev, server) => {
    const rawUrl = (req.url || '').split('?')[0];
    if (rawUrl === '/blogs/rss.xml') {
      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
      res.end(buildRssXml(BLOG_POSTS));
      return;
    }
    if (rawUrl === '/sitemap.xml') {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.end(buildSitemapXml(BLOG_POSTS));
      return;
    }
    const match = rawUrl.match(/^\/blogs\/([^/]+)\/?$/);
    if (!match || match[1].includes('.')) {
      next();
      return;
    }
    const slug = decodeURIComponent(match[1]);
    const post = BLOG_POSTS.find((p) => p.id === slug);
    if (!post) {
      next();
      return;
    }
    if (isDev && server) {
      const html = `<!doctype html>
<html lang="en">
  <head>
    ${buildArticleHead(post)}
  </head>
  <body style="background-color:#f4f1ea;margin:0;padding:0;color:#1a1a1a;">
    ${buildArticleNoscript(post)}
    <div id="root"></div>
    <script type="module" src="/src/blogs-main.jsx"></script>
  </body>
</html>`;
      const transformed = await server.transformIndexHtml(rawUrl, html);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(transformed);
      return;
    }
    // Preview mode: serve prebuilt static dist/blogs/<slug>/index.html directly
    const fs = await import('node:fs');
    const filePath = resolve(distDir, 'blogs', post.id, 'index.html');
    if (fs.existsSync(filePath)) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(fs.readFileSync(filePath, 'utf8'));
      return;
    }
    next();
  };

  return {
    name: 'gazette-seo',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = (req.url || '').split('?')[0];
        if (rawUrl === '/blogs' || rawUrl === '/blogs/') {
          const html = `<!doctype html>
<html lang="en">
  <head>
    ${buildGazetteIndexHead(BLOG_POSTS)}
  </head>
  <body style="background-color:#f4f1ea;margin:0;padding:0;color:#1a1a1a;">
    ${buildGazetteIndexNoscript(BLOG_POSTS)}
    <div id="root"></div>
    <script type="module" src="/src/blogs-main.jsx"></script>
  </body>
</html>`;
          const transformed = await server.transformIndexHtml(rawUrl, html);
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(transformed);
          return;
        }
        await serveArticleRoute(req, res, next, true, server);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use(async (req, res, next) => {
        await serveArticleRoute(req, res, next, false, null);
      });
    },
    closeBundle() {
      generateGazetteArtifacts(distDir);
    },
  };
}

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';
  return {
    plugins: [react(), gazetteSeoPlugin()],
    server: {
      host: true,
      port: 3000,
    },
    preview: {
      host: '127.0.0.1',
      port: 4173,
      strictPort: true,
    },
    build: {
      sourcemap: !isProd,
      minify: isProd,
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          nomadsland: resolve(__dirname, 'nomadsland/index.html'),
          blogs: resolve(__dirname, 'blogs/index.html'),
          contact: resolve(__dirname, 'contact/index.html'),
          relatrix: resolve(__dirname, 'relatrix/index.html'),
          credits: resolve(__dirname, 'credits/index.html'),
        },
      },
    },
  };
});
