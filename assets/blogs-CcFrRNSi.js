import{i as e,l as t,n,t as r}from"./jsx-runtime-CJB3SCo8.js";import{t as i}from"./createLucideIcon-BZmrtRpM.js";import{t as a}from"./posts-BKoyQ__V.js";var o=i(`arrow-left`,[[`path`,{d:`m12 19-7-7 7-7`,key:`1l729n`}],[`path`,{d:`M19 12H5`,key:`x3x0zl`}]]),s=i(`arrow-right`,[[`path`,{d:`M5 12h14`,key:`1ays0h`}],[`path`,{d:`m12 5 7 7-7 7`,key:`xquz4c`}]]),c=t(n(),1),l=t(e(),1),u=r(),d=`The Nomad's Land Gazette · Essays, Book Reviews & Dispatches by Saad Ibra`,f=`Essays, book reviews, philosophy notes, and dispatches by Saad Ibra inside The Nomad's Land Gazette.`,p=`https://saadibra.mooo.com`;function m(e){let t=new Date(e);return Number.isNaN(t.getTime())?`2026-01-01`:t.toISOString().slice(0,10)}function h(e,t=158){let n=e.content?.[0]||e.subtitle||e.title;return n.length<=t?n:`${n.slice(0,t).replace(/\s+\S*$/,``).replace(/[.,;:!?]+$/,``)}…`}function g(){if(typeof window>`u`)return null;let e=window.location.pathname.match(/^\/blogs\/([^/]+)\/?$/);if(e){let t=decodeURIComponent(e[1]);if(a.some(e=>e.id===t))return t}let t=new URLSearchParams(window.location.search).get(`post`);return t&&a.some(e=>e.id===t)?t:null}function _(e){let t=e?`${e.subtitle?`${e.title} (${e.subtitle})`:e.title} · The Nomad's Land Gazette`:d,n=e?h(e):f,r=e?`${p}/blogs/${encodeURIComponent(e.id)}/`:`${p}/blogs/`;document.title=t;let i=(e,t,n)=>{let r=document.querySelector(e);if(!r){r=document.createElement(`meta`);let[e,n]=t;r.setAttribute(e,n),document.head.appendChild(r)}r.setAttribute(`content`,n)};i(`meta[name="description"]`,[`name`,`description`],n),i(`meta[property="og:title"]`,[`property`,`og:title`],e?e.title:t),i(`meta[property="og:description"]`,[`property`,`og:description`],n),i(`meta[property="og:url"]`,[`property`,`og:url`],r),i(`meta[name="twitter:title"]`,[`name`,`twitter:title`],e?e.title:t),i(`meta[name="twitter:description"]`,[`name`,`twitter:description`],n);let a=document.querySelector(`link[rel="canonical"]`);a||(a=document.createElement(`link`),a.setAttribute(`rel`,`canonical`),document.head.appendChild(a)),a.setAttribute(`href`,r)}function v(){let[e,t]=(0,l.useState)(()=>g());(0,l.useEffect)(()=>{let e=new URLSearchParams(window.location.search).get(`post`);e&&a.some(t=>t.id===e)&&window.history.replaceState({slug:e},``,`/blogs/${encodeURIComponent(e)}/`)},[]),(0,l.useEffect)(()=>{let e=()=>t(g());return window.addEventListener(`popstate`,e),()=>window.removeEventListener(`popstate`,e)},[]),(0,l.useEffect)(()=>(document.body.style.backgroundColor=`#f4f1ea`,document.body.style.margin=`0`,document.body.style.color=`#1a1a1a`,document.body.classList.add(`no-crt`),()=>{document.body.classList.remove(`no-crt`)}),[]);let n=a.findIndex(t=>t.id===e),r=n>=0?a[n]:null,i=n>=0&&n<a.length-1?a[n+1]:null,c=n>0?a[n-1]:null;(0,l.useEffect)(()=>{_(r)},[r]);let d=(0,l.useCallback)((e,n)=>{if(n&&(n.metaKey||n.ctrlKey||n.shiftKey||n.altKey||n.button!==0))return;n&&n.preventDefault();let r=e?`/blogs/${encodeURIComponent(e)}/`:`/blogs/`;window.location.pathname!==r&&window.history.pushState({slug:e},``,r),t(e),window.scrollTo({top:0,behavior:`smooth`})},[]),f=r?r.date:new Date().toLocaleDateString(`en-US`,{weekday:`long`,year:`numeric`,month:`long`,day:`numeric`});return(0,u.jsxs)(`div`,{className:`blog-app-wrapper`,children:[(0,u.jsxs)(`main`,{className:`blog-main`,children:[(0,u.jsxs)(`header`,{className:`blog-header`,children:[(0,u.jsxs)(`div`,{className:`blog-top-links`,children:[(0,u.jsx)(`a`,{href:`/`,className:`blog-site-link`,children:`← Saad Ibra`}),(0,u.jsx)(`a`,{href:`/blogs/rss.xml`,className:`blog-site-link`,children:`RSS Feed`})]}),r?(0,u.jsx)(`div`,{className:`blog-title`,children:(0,u.jsx)(`a`,{href:`/blogs/`,onClick:e=>d(null,e),className:`blog-title-link`,children:`The Nomad's Land Gazette`})}):(0,u.jsx)(`h1`,{className:`blog-title`,children:(0,u.jsx)(`a`,{href:`/blogs/`,onClick:e=>d(null,e),className:`blog-title-link`,children:`The Nomad's Land Gazette`})}),(0,u.jsxs)(`div`,{className:`blog-meta-bar`,children:[(0,u.jsxs)(`span`,{children:[`Vol. I, No. `,a.length]}),(0,u.jsx)(`span`,{children:f}),(0,u.jsx)(`span`,{children:`Free Edition`})]})]}),r?(0,u.jsxs)(`article`,{className:`full-post`,itemScope:!0,itemType:`https://schema.org/BlogPosting`,children:[(0,u.jsxs)(`nav`,{className:`post-breadcrumb`,"aria-label":`Breadcrumb`,children:[(0,u.jsx)(`a`,{href:`/`,children:`Home`}),(0,u.jsx)(`span`,{children:`/`}),(0,u.jsx)(`a`,{href:`/blogs/`,onClick:e=>d(null,e),children:`Gazette`}),(0,u.jsx)(`span`,{children:`/`}),(0,u.jsx)(`span`,{"aria-current":`page`,children:r.title})]}),(0,u.jsxs)(`a`,{href:`/blogs/`,onClick:e=>d(null,e),className:`post-return-btn`,children:[(0,u.jsx)(o,{size:16}),`Return to Front Page`]}),(0,u.jsxs)(`header`,{className:`post-header`,children:[(0,u.jsx)(`h1`,{className:`post-title`,itemProp:`headline`,children:r.title}),r.subtitle&&(0,u.jsx)(`h2`,{className:`post-subtitle`,itemProp:`alternativeHeadline`,children:r.subtitle}),(0,u.jsxs)(`div`,{className:`post-meta`,children:[(0,u.jsxs)(`strong`,{itemProp:`author`,children:[`By `,r.author||`Saad Ibra`]}),` \xA0 | \xA0`,` `,(0,u.jsx)(`time`,{dateTime:m(r.date),itemProp:`datePublished`,children:r.date}),r.readTime&&(0,u.jsxs)(u.Fragment,{children:[` `,`\xA0 | \xA0 `,r.readTime]})]})]}),(0,u.jsx)(`div`,{className:`post-content`,itemProp:`articleBody`,children:r.content.map((e,t)=>(0,u.jsxs)(`p`,{className:t===0?`first-paragraph`:``,children:[t===0?(0,u.jsx)(`span`,{className:`dropcap`,children:e.charAt(0)}):null,t===0?e.substring(1):e]},t))}),(0,u.jsx)(`footer`,{className:`post-footer`,children:(r.tags||[]).map(e=>(0,u.jsx)(`span`,{className:`footer-tag-pill`,children:e},e))}),(i||c)&&(0,u.jsxs)(`nav`,{className:`post-sibling-nav`,"aria-label":`Adjacent issues`,children:[i?(0,u.jsxs)(`a`,{href:`/blogs/${encodeURIComponent(i.id)}/`,onClick:e=>d(i.id,e),children:[(0,u.jsx)(o,{size:14}),` `,i.title]}):(0,u.jsx)(`span`,{}),c&&(0,u.jsxs)(`a`,{href:`/blogs/${encodeURIComponent(c.id)}/`,onClick:e=>d(c.id,e),children:[c.title,` `,(0,u.jsx)(s,{size:14})]})]})]}):(0,u.jsx)(`section`,{"aria-label":`Published issues`,children:(0,u.jsx)(`div`,{className:`blog-grid`,children:a.map((e,t)=>(0,u.jsx)(`article`,{className:`blog-card ${t%2==0?`even-card`:`odd-card`}`,children:(0,u.jsxs)(`a`,{href:`/blogs/${encodeURIComponent(e.id)}/`,onClick:t=>d(e.id,t),className:`blog-card-link`,children:[(0,u.jsx)(`h2`,{className:`card-title`,children:e.title}),e.subtitle&&(0,u.jsx)(`h3`,{className:`card-subtitle`,children:e.subtitle}),(0,u.jsxs)(`div`,{className:`card-meta`,children:[`By `,e.author||`Saad Ibra`,` \xA0 | \xA0`,` `,(0,u.jsx)(`time`,{dateTime:m(e.date),children:e.date}),e.readTime?`  |  ${e.readTime}`:``]}),(0,u.jsx)(`p`,{className:`card-excerpt`,children:e.content[0]}),(0,u.jsx)(`div`,{className:`tags-container`,children:(e.tags||[]).map(e=>(0,u.jsx)(`span`,{className:`tag-pill`,children:e},e))})]})},e.id))})})]}),(0,u.jsx)(`style`,{children:`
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
      `})]})}c.createRoot(document.getElementById(`root`)).render((0,u.jsx)(l.StrictMode,{children:(0,u.jsx)(v,{})}));