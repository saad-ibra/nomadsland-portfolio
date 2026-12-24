import{i as e,l as t,t as n}from"./jsx-runtime-CJB3SCo8.js";import{t as r}from"./createLucideIcon-BZmrtRpM.js";import{a as i,r as a}from"./dist-gRd2ceNB.js";var o=r(`book-open`,[[`path`,{d:`M12 5v16`,key:`1f6ucr`}],[`path`,{d:`M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z`,key:`1fyvmf`}]]),s=r(`lock`,[[`rect`,{width:`18`,height:`11`,x:`3`,y:`11`,rx:`2`,ry:`2`,key:`1w4ew1`}],[`path`,{d:`M7 11V7a5 5 0 0 1 10 0v4`,key:`fwvmzm`}]]),c=r(`newspaper`,[[`path`,{d:`M15 18h-5`,key:`95g1m2`}],[`path`,{d:`M18 14h-8`,key:`sponae`}],[`path`,{d:`M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2`,key:`39pd36`}],[`rect`,{width:`8`,height:`4`,x:`10`,y:`6`,rx:`1`,key:`aywv1n`}]]),l=r(`star`,[[`path`,{d:`M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z`,key:`r04s7s`}]]),u=t(e(),1),d=n(),f=`
  @media (hover: hover) and (pointer: fine) {
    html.pf-custom-cursor,
    html.pf-custom-cursor * {
      cursor: none !important;
    }
  }

  .pf-cur-root {
    position: fixed;
    inset: 0;
    z-index: 99990;
    pointer-events: none;
    overflow: hidden;
    opacity: 0;
    transition: opacity 0.22s ease;
  }

  html.pf-custom-cursor .pf-cur-root {
    opacity: 1;
  }

  .pf-cur-trail,
  .pf-cur-lead {
    position: fixed;
    top: 0;
    left: 0;
    pointer-events: none;
    will-change: transform;
  }

  .pf-cur-ghost {
    position: fixed;
    top: 0;
    left: 0;
    width: 6px;
    height: 6px;
    margin: -3px 0 0 -3px;
    border-radius: 50%;
    border: 1px solid rgba(209, 77, 74, 0.55);
    pointer-events: none;
    will-change: transform, opacity;
  }

  .pf-cur-shape {
    display: none;
    transform-origin: center;
    transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.16s ease;
  }

  .pf-cur-root[data-shape="default"] .pf-shape-default,
  .pf-cur-root[data-shape="hero"] .pf-shape-hero,
  .pf-cur-root[data-shape="retro"] .pf-shape-retro,
  .pf-cur-root[data-shape="action"] .pf-shape-action,
  .pf-cur-root[data-shape="sketch"] .pf-shape-sketch,
  .pf-cur-root[data-shape="graph"] .pf-shape-graph,
  .pf-cur-root[data-shape="telemetry"] .pf-shape-telemetry,
  .pf-cur-root[data-shape="text"] .pf-shape-text {
    display: block;
  }

  /* Retro pixel glove grab vs pointer swap when dragging Nomad's Land map */
  .pf-cur-root[data-shape="retro"] .pf-retro-grab {
    display: none;
  }
  .pf-cur-root[data-shape="retro"][data-pressed="true"] .pf-retro-point {
    display: none;
  }
  .pf-cur-root[data-shape="retro"][data-pressed="true"] .pf-retro-grab {
    display: block;
  }

  .pf-cur-root[data-pressed="true"] .pf-shape-action {
    transform: scale(0.84) rotate(45deg);
  }

  .pf-cur-root[data-pressed="true"] .pf-shape-default,
  .pf-cur-root[data-pressed="true"] .pf-shape-hero,
  .pf-cur-root[data-pressed="true"] .pf-shape-graph {
    transform: scale(0.86);
  }

  .pf-cur-root[data-shape="hero"] .pf-cur-trail {
    mix-blend-mode: difference;
  }

  @keyframes pfCurSpinSlow {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @keyframes pfCurPulseRing {
    0% {
      transform: translate(-50%, -50%) scale(0.45);
      opacity: 0.95;
    }
    100% {
      transform: translate(-50%, -50%) scale(2.15);
      opacity: 0;
    }
  }

  @keyframes pfPixelBlink {
    0%, 49% { opacity: 1; }
    50%, 100% { opacity: 0.2; }
  }

  .pf-cur-spin {
    animation: pfCurSpinSlow 9s linear infinite;
    transform-origin: center;
  }

  .pf-cur-ripple {
    position: fixed;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 1.5px solid #d14d4a;
    pointer-events: none;
    animation: pfCurPulseRing 0.48s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  .pf-cur-ripple--retro {
    width: 18px;
    height: 18px;
    border-radius: 0;
    border: 2px solid #f6e09a;
    box-shadow: 0 0 0 1px #14161b;
  }
`;function p(e,t){if(!e||typeof e.closest!=`function`)return t;if(e.closest(`[data-cursor="retro"]`))return`retro`;if(e.closest(`a, button, [role="button"], label.pf-radio-label, .pf-waypoint-tab, .pf-inline-action`))return`action`;if(e.closest(`input, textarea, p`))return`text`;let n=e.closest(`[data-cursor]`);if(n){let e=n.getAttribute(`data-cursor`);if(e)return e}return t}function m({defaultShape:e=`default`}){let t=(0,u.useRef)(null),n=(0,u.useRef)(null),r=(0,u.useRef)(null),i=(0,u.useRef)([]),a=(0,u.useRef)(null);return(0,u.useEffect)(()=>{if(!window.matchMedia(`(hover: hover) and (pointer: fine)`).matches)return;let o=t.current,s=n.current,c=r.current;if(!o||!s||!c)return;let l=!1,u=null,d=-200,f=-200,m=-200,h=-200,g=e,_=0,v=[{x:-200,y:-200},{x:-200,y:-200},{x:-200,y:-200}],y=e=>{e!==g&&(g=e,o.setAttribute(`data-shape`,e))},b=(e,t,n)=>{if(!a.current)return;let r=document.createElement(`div`);r.className=n===`retro`?`pf-cur-ripple pf-cur-ripple--retro`:`pf-cur-ripple`,r.style.left=`${e}px`,r.style.top=`${t}px`,a.current.appendChild(r),setTimeout(()=>r.remove(),520)},x=t=>{t.pointerType&&t.pointerType!==`mouse`||(d=t.clientX,f=t.clientY,l||(l=!0,m=d,h=f,document.documentElement.classList.add(`pf-custom-cursor`)),s.style.transform=`translate3d(${d}px, ${f}px, 0)`,y(p(t.target,e)))},S=e=>{e.pointerType&&e.pointerType!==`mouse`||(o.setAttribute(`data-pressed`,`true`),b(e.clientX,e.clientY,g))},C=()=>{o.removeAttribute(`data-pressed`)},w=()=>{l=!1,document.documentElement.classList.remove(`pf-custom-cursor`)},T=()=>{let e=d-m,t=f-h;m+=e*.22,h+=t*.22;let n=Math.hypot(e,t);if(n>.6&&(_=Math.atan2(t,e)*180/Math.PI),g===`retro`)c.style.transform=`translate3d(${Math.round(d)}px, ${Math.round(f)}px, 0)`,s.style.opacity=`0`;else{s.style.opacity=`1`;let e=Math.min(.45,n*.018),t=(1+e).toFixed(3),r=(1-e*.48).toFixed(3),i=n>.6?_.toFixed(1):`0`,a=g==="default"||g===`telemetry`;c.style.transform=a?`translate3d(${m.toFixed(1)}px, ${h.toFixed(1)}px, 0) rotate(${i}deg) scale(${t}, ${r})`:`translate3d(${m.toFixed(1)}px, ${h.toFixed(1)}px, 0)`}for(let e=v.length-1;e>0;e--)v[e].x+=(v[e-1].x-v[e].x)*.45,v[e].y+=(v[e-1].y-v[e].y)*.45;v[0].x+=(m-v[0].x)*.55,v[0].y+=(h-v[0].y)*.55,i.current.forEach((e,t)=>{if(!e)return;let r=g===`retro`||n<1.2||!l?0:Math.min(.65,n/24*(.65-t*.18));e.style.opacity=r.toFixed(2),e.style.transform=`translate3d(${v[t].x.toFixed(1)}px, ${v[t].y.toFixed(1)}px, 0) scale(${(1-t*.22).toFixed(2)})`}),u=requestAnimationFrame(T)};return o.setAttribute(`data-shape`,e),window.addEventListener(`pointermove`,x,{passive:!0}),window.addEventListener(`pointerdown`,S,{passive:!0}),window.addEventListener(`pointerup`,C,{passive:!0}),document.addEventListener(`mouseleave`,w),u=requestAnimationFrame(T),()=>{u&&cancelAnimationFrame(u),window.removeEventListener(`pointermove`,x),window.removeEventListener(`pointerdown`,S),window.removeEventListener(`pointerup`,C),document.removeEventListener(`mouseleave`,w),document.documentElement.classList.remove(`pf-custom-cursor`)}},[e]),(0,d.jsxs)(d.Fragment,{children:[(0,d.jsx)(`style`,{children:f}),(0,d.jsxs)(`div`,{ref:t,className:`pf-cur-root`,"aria-hidden":`true`,children:[(0,d.jsx)(`div`,{ref:a}),[0,1,2].map(e=>(0,d.jsx)(`div`,{ref:t=>{i.current[e]=t},className:`pf-cur-ghost`,style:{opacity:0}},e)),(0,d.jsxs)(`div`,{ref:r,className:`pf-cur-trail`,children:[(0,d.jsxs)(`svg`,{className:`pf-cur-shape pf-shape-default`,width:`38`,height:`38`,viewBox:`0 0 38 38`,style:{margin:`-19px 0 0 -19px`},children:[(0,d.jsx)(`circle`,{cx:`19`,cy:`19`,r:`14`,fill:`none`,stroke:`rgba(242,240,236,0.34)`,strokeWidth:`1`,strokeDasharray:`3 5`,className:`pf-cur-spin`}),(0,d.jsx)(`path`,{d:`M19 2V7 M19 31V36 M2 19H7 M31 19H36`,stroke:`#ebe2d2`,strokeWidth:`1.2`})]}),(0,d.jsxs)(`svg`,{className:`pf-cur-shape pf-shape-hero`,width:`60`,height:`60`,viewBox:`0 0 60 60`,style:{margin:`-30px 0 0 -30px`},children:[(0,d.jsx)(`circle`,{cx:`30`,cy:`30`,r:`24`,fill:`rgba(242, 240, 236, 0.14)`,stroke:`rgba(242, 240, 236, 0.9)`,strokeWidth:`1.2`}),(0,d.jsx)(`circle`,{cx:`30`,cy:`30`,r:`28`,fill:`none`,stroke:`rgba(235, 226, 210, 0.65)`,strokeWidth:`1`,strokeDasharray:`2 7`,className:`pf-cur-spin`}),(0,d.jsx)(`path`,{d:`M30 2V10 M30 50V58 M2 30H10 M50 30H58`,stroke:`rgba(242, 240, 236, 0.85)`,strokeWidth:`1.1`})]}),(0,d.jsxs)(`div`,{className:`pf-cur-shape pf-shape-retro`,style:{margin:`-2px 0 0 -2px`,imageRendering:`pixelated`,filter:`drop-shadow(0 2px 0 rgba(9, 10, 14, 0.65))`},children:[(0,d.jsxs)(`svg`,{className:`pf-retro-point`,width:`34`,height:`34`,viewBox:`0 0 14 14`,shapeRendering:`crispEdges`,children:[(0,d.jsx)(`polygon`,{points:`1,1 2,1 2,2 4,2 4,3 6,3 6,4 8,4 8,5 10,5 10,6 11,6 11,8 8,8 8,9 9,9 9,12 7,12 7,10 6,10 6,9 4,9 4,11 2,11 2,7 1,7`,fill:`#14161b`}),(0,d.jsx)(`polygon`,{points:`2,2 3,2 3,3 5,3 5,4 7,4 7,5 9,5 9,6 10,6 10,7 7,7 7,9 8,9 8,11 7,11 7,9 5,9 5,8 3,8 3,10 2,10`,fill:`#ebe2d2`}),(0,d.jsx)(`rect`,{x:`2`,y:`2`,width:`2`,height:`5`,fill:`#faf6ee`}),(0,d.jsx)(`rect`,{x:`5`,y:`7`,width:`3`,height:`1`,fill:`#a89d8a`}),(0,d.jsx)(`rect`,{x:`11`,y:`2`,width:`2`,height:`2`,fill:`#ebe2d2`,style:{animation:`pfPixelBlink 0.7s step-end infinite`}})]}),(0,d.jsxs)(`svg`,{className:`pf-retro-grab`,width:`34`,height:`34`,viewBox:`0 0 14 14`,shapeRendering:`crispEdges`,children:[(0,d.jsx)(`rect`,{x:`3`,y:`2`,width:`8`,height:`9`,fill:`#14161b`}),(0,d.jsx)(`rect`,{x:`2`,y:`4`,width:`10`,height:`6`,fill:`#14161b`}),(0,d.jsx)(`rect`,{x:`4`,y:`3`,width:`6`,height:`7`,fill:`#ebe2d2`}),(0,d.jsx)(`rect`,{x:`3`,y:`5`,width:`8`,height:`4`,fill:`#d5cbb7`}),(0,d.jsx)(`rect`,{x:`4`,y:`3`,width:`2`,height:`3`,fill:`#faf6ee`}),(0,d.jsx)(`rect`,{x:`6`,y:`4`,width:`1`,height:`2`,fill:`#14161b`}),(0,d.jsx)(`rect`,{x:`8`,y:`4`,width:`1`,height:`2`,fill:`#14161b`}),(0,d.jsx)(`rect`,{x:`4`,y:`10`,width:`6`,height:`2`,fill:`#a89d8a`})]})]}),(0,d.jsxs)(`svg`,{className:`pf-cur-shape pf-shape-action`,width:`44`,height:`44`,viewBox:`0 0 44 44`,style:{margin:`-22px 0 0 -22px`,filter:`drop-shadow(0 1px 2px rgba(0,0,0,0.65))`},children:[(0,d.jsx)(`path`,{d:`M12 6H6V12 M32 6H38V12 M12 38H6V32 M32 38H38V32`,fill:`none`,stroke:`#f6f3ec`,strokeWidth:`1.9`}),(0,d.jsx)(`polygon`,{points:`22,16 28,22 22,28 16,22`,fill:`none`,stroke:`#ebe2d2`,strokeWidth:`1.4`,className:`pf-cur-spin`})]}),(0,d.jsxs)(`svg`,{className:`pf-cur-shape pf-shape-sketch`,width:`34`,height:`34`,viewBox:`0 0 34 34`,style:{margin:`-17px 0 0 -17px`},children:[(0,d.jsx)(`polygon`,{points:`17,3 24,17 17,31 10,17`,fill:`none`,stroke:`#ebe2d2`,strokeWidth:`1.2`}),(0,d.jsx)(`line`,{x1:`17`,y1:`3`,x2:`17`,y2:`17`,stroke:`rgba(242,240,236,0.75)`,strokeWidth:`1`}),(0,d.jsx)(`circle`,{cx:`17`,cy:`17`,r:`2`,fill:`#f2f0ec`})]}),(0,d.jsx)(`svg`,{className:`pf-cur-shape pf-shape-graph`,width:`42`,height:`42`,viewBox:`0 0 42 42`,style:{margin:`-21px 0 0 -21px`},children:(0,d.jsxs)(`g`,{className:`pf-cur-spin`,children:[(0,d.jsx)(`polygon`,{points:`21,4 36,21 21,38 6,21`,fill:`none`,stroke:`#8E9E5A`,strokeWidth:`1.2`}),(0,d.jsx)(`line`,{x1:`21`,y1:`4`,x2:`21`,y2:`38`,stroke:`rgba(235,226,210,0.45)`,strokeWidth:`1`}),(0,d.jsx)(`line`,{x1:`6`,y1:`21`,x2:`36`,y2:`21`,stroke:`rgba(235,226,210,0.45)`,strokeWidth:`1`}),(0,d.jsx)(`circle`,{cx:`21`,cy:`4`,r:`2`,fill:`#ebe2d2`}),(0,d.jsx)(`circle`,{cx:`36`,cy:`21`,r:`2`,fill:`#8E9E5A`})]})}),(0,d.jsxs)(`svg`,{className:`pf-cur-shape pf-shape-telemetry`,width:`32`,height:`32`,viewBox:`0 0 32 32`,style:{margin:`-16px 0 0 -16px`},children:[(0,d.jsx)(`path`,{d:`M9 5H5V27H9 M23 5H27V27H23`,fill:`none`,stroke:`rgba(209,77,74,0.8)`,strokeWidth:`1.3`}),(0,d.jsx)(`line`,{x1:`12`,y1:`16`,x2:`20`,y2:`16`,stroke:`#ebe2d2`,strokeWidth:`1.2`})]}),(0,d.jsxs)(`svg`,{className:`pf-cur-shape pf-shape-text`,width:`18`,height:`28`,viewBox:`0 0 18 28`,style:{margin:`-14px 0 0 -9px`},children:[(0,d.jsx)(`line`,{x1:`9`,y1:`3`,x2:`9`,y2:`25`,stroke:`#f2f0ec`,strokeWidth:`1.2`}),(0,d.jsx)(`line`,{x1:`4`,y1:`3`,x2:`14`,y2:`3`,stroke:`#ebe2d2`,strokeWidth:`1.3`}),(0,d.jsx)(`line`,{x1:`4`,y1:`25`,x2:`14`,y2:`25`,stroke:`#ebe2d2`,strokeWidth:`1.3`})]})]}),(0,d.jsx)(`div`,{ref:n,className:`pf-cur-lead`,children:(0,d.jsx)(`div`,{style:{width:5,height:5,margin:`-2.5px 0 0 -2.5px`,background:`#d14d4a`,borderRadius:`50%`,boxShadow:`0 0 8px rgba(209, 77, 74, 0.7)`}})})]})]})}var h=`~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,~~~~TTTTTTTTT~~~~~~~~~PPPPPPPPPPP~~~~~,~~~T..f......T~~~~~~~P.....f.....P~~~~,~~~T..HHHHH..T~~~~~~~P...HHHHH...P~~~~,~~D...HHHHH...T~~~~~~P...HHHHH....D~~~,~~~T..HHHHH...T~~~~~~P...HHHHH...P~~~~,~~~T....p.....T~~~~~~P.....p.....P~~~~,~~~T....pppppppBBBBBBppppppp.....P~~~~,~~~T..fTpT....T~~~~~~P........f..P~~~~,~~~~TTTTpTTTT~~~~~~~~~PPPPPPPPPPP~~~~~,~~~~~~TTpTTT~~~~~~~~~~~~~~~~~~~~~~~~~~,~~~~~TTTpTTTT~~~~~~~~~~~~~~~~~~~~~~~~~,~~~TTTT.p..HHHHHT~~~~~~OOOOOOOOOOO~~~~,~~~T....p..HHHHHT~~~~~O...........O~~~,~~~T....p..HHHHHT~~~~~O...HHHHH....D~~,~~~T....pppppp...D~~~~O...HHHHH...O~~~,~~~T....p........~~~~~O...HHHHH...O~~~,~~~T....pppppppppBBBBBBpppppp..f..O~~~,~~~TP.OTpTPTPOT~~~~~~~~O....p....O~~~~,~~~OTTPPpT.OTPT~~~~~~~~O....p....O~~~~,~~~TPT..p.PTO.T~~~~~~~~O...OpO...O~~~~,~~~C..T.pppppO.C~~~~~~~O..O.p.O..O~~~~,~~~CT...f...p.TC~~~~~~~~OOOOpOOOO~~~~~,~~~C.P......pPC~~~~~~~~~~~~~p~~~~~~~~~,~~~C..HHHHH.p.C~~~~~~~~~~~~~p~~~~~~~~~,~~~C..HHHHH.p.C~~~~~~~~~~~~DDDD~~~~~~~,~~~C..HHHHH.p.C~~~~~~~~~~~~DDDD~~~~~~~,~~Dpppppppppp.C~~~~~~~~~~~~DDDD~~~~~~~,~~~C..........C~~~~~~~~~~~~~~~~~~~~~~~,~~~CCCCCCCCCCCC~~~~~~~~~~~~~~~~~~~~~~~,~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~,~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~`.split(`,`),g={".":0,p:1,T:2,H:3,"~":4,P:5,f:6,O:7,C:8,S:9,B:10,D:11},_=h.map(e=>e.padEnd(38,`~`).slice(0,38).split(``).map(e=>g[e]??4)),v=[{id:`newsroom`,col:8,row:7,label:`THE PRESS`,scene:`newsroom`},{id:`library`,col:13,row:16,label:`LIBRARY`,scene:`library`},{id:`musicroom`,col:27,row:7,label:`MUSIC ROOM`,scene:`musicroom`},{id:`lab`,col:28,row:18,label:`THE LAB`,scene:`lab`},{id:`nomadshome`,col:8,row:28,label:`NOMADSHOME`,scene:`nomadshome`},{id:`dock`,col:29,row:28,label:`THE DOCK`,scene:null}],y=new Set(v.filter(e=>e.id!==`dock`).map(e=>`${e.col},${e.row}`)),b=[{col:5,row:7,sprite:`barrelWood`,solid:!0},{col:6,row:10,sprite:`fallenLog`,solid:!0},{col:23,row:7,sprite:`crateWood`,solid:!0},{col:31,row:7,sprite:`barrelWood`,solid:!0},{col:30,row:9,sprite:`flowerPotPurp`,solid:!0},{col:6,row:18,sprite:`stoneWell`,solid:!0,w:64,h:64},{col:5,row:20,sprite:`treeStump`,solid:!0},{col:25,row:17,sprite:`rockSmall`,solid:!0},{col:32,row:17,sprite:`crystalCyan`,solid:!0},{col:26,row:21,sprite:`boulderBig`,solid:!0,w:64,h:64},{col:31,row:21,sprite:`treeStump`,solid:!0},{col:5,row:30,sprite:`treeStump`,solid:!0}],x=new Set(b.filter(e=>e.solid).map(e=>`${e.col},${e.row}`)),S={col:8,row:29};function C(e,t){let n=(e*73856093^t*19349663^2654435769)>>>0,r=(e*83492791^t*2971215073)>>>0,i=e>=19&&t<=16,a=i?6:3,o=i?4:2,s=n%(a*2+1)-a,c=r%(o*2+1)-o,l=e=>e===1||e===3||e===4||e===10||e===11;return s<0&&l(_[e]?.[t-1])&&(s=0),s>0&&l(_[e]?.[t+1])&&(s=0),c<0&&l(_[e-1]?.[t])&&(c=0),c>0&&l(_[e+1]?.[t])&&(c=0),{ox:s,oy:c}}function w(e,t){let n=e-912,r=(t-560)*1.04,i=Math.atan2(r,n),a=Math.sin(i*4+.5)*34+Math.cos(i*7-1.1)*22+Math.sin(e*.042+t*.025)*14+Math.cos(t*.048-e*.022)*12,o=Math.hypot(n,r)-a;return{dist:o,severity:o<96?2:+(o<=168)}}function T(e,t){if(e<12||e>25||t<20||t>35)return 0;let n=_[e]?.[t];return n===void 0||n===4||n===10||n===11?0:w(t*32+16,e*32+16).severity}function E(e,t){if(e<12||e>25||t<20||t>36)return 0;let n=T(e,t);for(let r=-1;r<=1;r++)for(let i=-1;i<=1;i++){if(r===0&&i===0)continue;let a=T(e+r,t+i);a>n&&(n=a)}return n}var D=`https://nomadsland-telemetry.vercel.app/api/github`,O=6500,k=null;async function A(e,t){let n=new AbortController,r=setTimeout(()=>n.abort(),t);try{let t=await fetch(e,{signal:n.signal});if(!t.ok)return null;let r=await t.json();return!r||!Array.isArray(r.repos)?null:r}catch{return null}finally{clearTimeout(r)}}function j({forceFresh:e=!1}={}){return k&&!e||(k=(async()=>await A(D,O)||A(`/github.json?t=${Date.now()}`,5e3))().then(e=>(e||(k=null),e))),k}var M=new Map,N=new Map,P=null,F=null,I=null;function L(e){if(M.has(e))return Promise.resolve(M.get(e));if(N.has(e))return N.get(e);let t=new Promise((t,n)=>{let r=new Image;r.decoding=`async`,r.onload=async()=>{try{typeof r.decode==`function`&&await r.decode()}catch{}M.set(e,r),N.delete(e),t(r)},r.onerror=t=>{N.delete(e),n(Error(`Failed to load asset: ${e}`,{cause:t}))},r.src=e});return N.set(e,t),t}function R(e){return Promise.all(e.map(L))}function z(e){let t=Array(e.length);for(let n=0;n<e.length;n++){let r=M.get(e[n]);if(!r)return null;t[n]=r}return t}function B(){return P}function V(){return F}function H(e){if(I)return I;let t=Object.values(a).map(e=>e.src),n=[`/doodle-brain.png`,`/doodle-island.png`,`/doodle-butterflies.png`],r=[...new Set([...t,...i,...n])],o=r.length+2,s=0,c=()=>{s++,e&&e(Math.min(1,s/o))},l=r.map(e=>L(e).catch(()=>null).finally(c)),u=j().then(e=>{e&&(P=e)}).catch(()=>null).finally(c),d=fetch(`/goodreads.json`).then(e=>e.ok?e.json():null).then(e=>{e&&(F=e)}).catch(()=>null).finally(c);return I=Promise.all([...l,u,d]).then(()=>{e&&e(1)}),I}var U=[a.punyOverworld.src,a.overworldZelda.src,a.natureProps.src,a.dockPier.src,a.miniDockL.src,a.miniDockR.src],W=null;function G(e,t){return(e*73856093^t*19349663)>>>0}function K(e,t){return e<0||e>=34||t<0||t>=38?4:_[e][t]}function q(e,t){let n=K(e,t);return n!==4&&n!==10&&n!==11}function J(e,t){let n=K(e,t);return n!==4&&n!==10}function Y(e,t){let n=K(e,t);return n===1||n===9||n===10||n===11}function X(e,t){for(let n=1;n<=3;n++)for(let r=-n;r<=n;r++)for(let i=-n;i<=n;i++)if(Math.abs(r)+Math.abs(i)<=n&&J(e+r,t+i))return n;return 4}function Z(e,t,n,r,i,a,o,s){e.drawImage(t,n*16+i*8,r*16+a*8,8,8,o,s,16,16)}function Q(e,t,n,r,i,a){e.drawImage(t,n*16,r*16,16,16,i,a,32,32)}function ee(e,t,n,r,i){for(let a=-i;a<=i;a+=2){let o=(a+1)/i,s=Math.floor(r*Math.sqrt(Math.max(0,1-o*o))/2)*2;s>0&&e.fillRect(t-s,n+a,s*2,2)}}function te(e,t,n){let r=e.getImageData(0,0,t,n),i=r.data;for(let e=0;e<i.length;e+=4){if(i[e+3]===0)continue;let t=i[e],n=i[e+1],r=i[e+2];r>t+25&&n>t+15?(i[e]=Math.min(255,Math.round(t*.9+14)),i[e+1]=Math.min(255,Math.round(n*.92+12)),i[e+2]=Math.min(255,Math.round(r*1.06+18))):n>t&&n>=r&&(i[e]=Math.max(0,Math.round(t*.88)),i[e+1]=Math.min(255,Math.round(n*1.04+6)),i[e+2]=Math.min(255,Math.round(r*.95+10)))}e.putImageData(r,0,0)}function ne(e,t,n){let r=e.getImageData(0,0,t,n),i=r.data;for(let e=0;e<i.length;e+=4){if(i[e+3]===0)continue;let t=i[e],n=i[e+1],r=i[e+2];n>t+18&&n>r+20?(i[e]=Math.max(0,Math.round(t*.86)),i[e+1]=Math.min(255,Math.round(n*1.05+6)),i[e+2]=Math.min(255,Math.round(r*.92+10))):t>r+28&&t>=n-10&&(i[e]=Math.min(255,Math.round(t*1.06+4)),i[e+1]=Math.min(255,Math.round(n*1.01+2)),i[e+2]=Math.max(0,Math.round(r*.92)))}e.putImageData(r,0,0)}function re(e){let t=e.getImageData(640,416,512,384),n=t.data;for(let e=0;e<384;e+=2){let t=416+e,r=Math.floor(t/32);for(let i=0;i<512;i+=2){let a=640+i,o=K(r,Math.floor(a/32));if(o===4||o===8||o===9||o===10||o===11||n[(e*512+i)*4+3]===0)continue;let{dist:s,severity:c}=w(a,t);if(s>158)continue;let l=((a>>1)*374761393^(t>>1)*668265263)>>>0;if(l=Math.imul(l^l>>>13,1540483477)>>>0,l=(l^l>>>15)>>>0,s>152){let e=(158-s)/6;if(l%100>=e*100)continue}let u=c;if(s>=86&&s<=108){let e=(108-s)/22;u=l%100<e*100?2:1}for(let t=0;t<2;t++)for(let r=0;r<2;r++){let a=((e+t)*512+(i+r))*4;if(n[a+3]===0)continue;let s=n[a],c=n[a+1],d=n[a+2],f=(s*.3+c*.55+d*.15)/145,p=Math.max(.76,Math.min(1.18,f)),m=o===1?.91:1;u===2?l&63?(n[a]=Math.min(255,Math.round(118*p*m)),n[a+1]=Math.min(255,Math.round(100*p*m)),n[a+2]=Math.min(255,Math.round(106*p*m))):(n[a]=68,n[a+1]=52,n[a+2]=66):(l&127)==7?(n[a]=104,n[a+1]=88,n[a+2]=66):(n[a]=Math.min(255,Math.round(156*p*m)),n[a+1]=Math.min(255,Math.round(134*p*m)),n[a+2]=Math.min(255,Math.round(86*p*m)))}}}e.putImageData(t,640,416)}function $([e,t,n,r,i,a]){let o=1216,s=1088,c=[0,1].map(n=>{let r=document.createElement(`canvas`);r.width=o,r.height=s;let i=r.getContext(`2d`);i.imageSmoothingEnabled=!1;for(let r=0;r<34;r++)for(let a=0;a<38;a++){let o=_[r][a],s=G(r,a),c=a*32,l=r*32;if(o===4||o===10||o===11){let u=X(r,a);for(let t=0;t<2;t++)for(let o=0;o<2;o++){let s=t===0?-1:1,d=o===0?-1:1,f=q(r+s,a),p=q(r,a+d),m=q(r+s,a+d),h=8,g=11;!f&&!p&&!m?u>=4?(h=18,g=n===0?11:14):u===3?(h=18,g=11):(h=8,g=n===0?11:14):f&&p?(h=o===0?7:9,g=t===0?10:12):f&&!p?(h=8,g=t===0?10:12):!f&&p?(h=o===0?7:9,g=11):(h=o===0?10:11,g=t===0?10:11),Z(i,e,h,g,o,t,c+o*16,l+t*16)}if(o===4&&u>=2&&s%11==(n===0?0:3)){i.fillStyle=u>=3?`rgba(186, 240, 255, 0.36)`:`rgba(232, 252, 255, 0.44)`;let e=c+6+s%12,t=l+10+(s>>4)%10;i.fillRect(e,t,8,2),i.fillRect(e+2,t+2,4,2)}o===4&&u>=3&&s%43==0&&Q(i,t,4,0,c,l)}}return te(i,o,s),r}),l=document.createElement(`canvas`);l.width=o,l.height=s;let u=l.getContext(`2d`);u.imageSmoothingEnabled=!1;let d=[[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]],f=1/0,p=1/0,m=[],h=[];for(let t=0;t<34;t++)for(let r=0;r<38;r++){let i=_[t][r],a=G(t,r),o=r*32,s=t*32;if((i===2||i===5||i===7)&&h.push({r:t,c:r,tile:i}),i===11){K(t,r-1)===11||K(t,r+1)===11||K(t-1,r)===11||K(t+1,r)===11?(r<f&&(f=r),t<p&&(p=t)):m.push({r:t,c:r,x:o,y:s,shoreOnRight:q(t,r+1)});continue}if(i===4||i===10)continue;let[c,l]=a%3==0?d[a%d.length]:[0,0];if(Q(u,e,c,l,o,s),i===1)for(let n=0;n<2;n++)for(let i=0;i<2;i++){let a=n===0?-1:1,c=i===0?-1:1,l=Y(t+a,r),d=Y(t,r+c),f=8,p=1;l&&d?(f=8,p=1):!l&&!d?(f=i===0?4:6,p=n===0?0:2):!l&&d?(f=5,p=n===0?0:2):(f=i===0?4:6,p=1),Z(u,e,f,p,i,n,o+i*16,s+n*16)}else if(i===6){let e=a%3;e===0?(u.drawImage(n,128,32,16,16,o+2,s+4,16,16),u.drawImage(n,112,16,16,16,o+14,s+12,16,16)):e===1?(u.drawImage(n,112,16,16,16,o+4,s+6,16,16),u.drawImage(n,144,16,16,16,o+14,s+4,16,16)):(u.drawImage(n,128,32,16,16,o+10,s+10,16,16),u.drawImage(n,144,16,16,16,o+2,s+12,16,16))}else if(i===8){let n=K(t-1,r)===8||K(t-1,r)===9,i=K(t+1,r)===8||K(t+1,r)===9,a=K(t,r-1)===8||K(t,r-1)===9,c=K(t,r+1)===8||K(t,r+1)===9,l=!a&&!c&&q(t,r-1)&&!q(t,r+1),d=1,f=6;!n&&i?(d=l?2:a?c?1:2:0,f=4):n&&i?(d=l||a?2:0,f=5):(d=l?2:a?c?1:2:0,f=6),Q(u,e,d,f,o,s)}else i===9&&(Q(u,e,8,1,o,s),Q(u,e,4,6,o,s))}ne(u,o,s),re(u);let g=document.createElement(`canvas`);g.width=o,g.height=s;let v=g.getContext(`2d`);v.fillStyle=`#081e0e`;for(let{r:e,c:t,tile:n}of h){let{ox:r,oy:i}=C(e,t);ee(v,t*32+16+r,e*32+26+i,n===5?18:22,n===5?8:10)}u.save(),u.globalCompositeOperation=`source-atop`,u.globalAlpha=.24,u.drawImage(g,0,0),u.restore();let y=document.createElement(`canvas`);y.width=o,y.height=s;let b=y.getContext(`2d`);b.fillStyle=`#041c2e`;for(let e=0;e<34;e++)for(let t=0;t<38;t++)_[e][t]===10&&b.fillRect(t*32,e*32+30,32,8);f<1/0&&p<1/0&&b.fillRect(f*32+6,p*32+12,114,78);for(let e of m){let t=e.shoreOnRight?e.x-2:e.x-10,n=e.y-4;b.fillRect(t+4,n+14,36,26)}u.save(),u.globalAlpha=.32,u.drawImage(y,0,0),u.restore();for(let e of m){let t=e.shoreOnRight?e.x-2:e.x-10,n=e.y-4;u.drawImage(e.shoreOnRight?i:a,t,n)}return f<1/0&&p<1/0&&u.drawImage(r,f*32,p*32-3),{waterFrames:c,landCanvas:l}}async function ie(){return W||(W=$(z(U)||await R(U)),W)}function ae(){let e=(0,u.useRef)(null),t=(0,u.useRef)(null);return(0,u.useLayoutEffect)(()=>{let n=!1,r=null,i=e.current,a=t.current;if(!i||!a)return;i.width=1216,i.height=1088,a.width=1216,a.height=1088;let o=i.getContext(`2d`),s=a.getContext(`2d`);o.imageSmoothingEnabled=!1,s.imageSmoothingEnabled=!1;let c=e=>{if(n)return;s.drawImage(e.landCanvas,0,0),o.drawImage(e.waterFrames[0],0,0);let t=0;r=setInterval(()=>{t=1-t,o.clearRect(0,0,i.width,i.height),o.drawImage(e.waterFrames[t],0,0)},700)};if(W)c(W);else{let e=z(U);e?(W=$(e),c(W)):R(U).then(e=>{n||(W=$(e),c(W))}).catch(e=>{console.error(`Failed to load village terrain tilesets:`,e)})}return()=>{n=!0,r&&clearInterval(r)}},[]),{waterCanvasRef:e,landCanvasRef:t}}export{m as _,V as a,s as b,j as c,v as d,y as f,C as g,E as h,B as i,_ as l,b as m,ae as n,R as o,S as p,z as r,H as s,ie as t,x as u,l as v,o as x,c as y};