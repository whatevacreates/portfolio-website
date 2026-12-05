import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowLeft, ArrowUpRight, Earth, Heart, Menu, MessageSquareText, PartyPopper, Play, Repeat2, Send, ThumbsUp, X } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import HoloMesh from './holomesh.jsx';
import Goosebumps from './goosebumps.jsx';
import { CubeRow, CubeTurn } from './cube.jsx';
import Portrait from './portrait.jsx';

// set when a case page is reached by the cube turn: the page is already on
// screen (it was the cube's top face), so it skips its intro animations
let cubeArrival = false;
import { Blog, BlogPost, posts } from './blog.jsx';
import { LangContext, useT, getLang, saveLang } from './i18n.jsx';
import data from './portfolio-data.json';
import { track } from './analytics.js';
import './styles.css';
import './v2.css';

gsap.registerPlugin(ScrollTrigger);

// media lives in public/media and is referenced as "/media/..." in the data.
// BASE_URL-relative resolution keeps those URLs working when the site is
// hosted under a subpath (e.g. GitHub Pages project sites).
// absolute URLs (a live page in the monitor) pass through untouched
const asset = (p) => /^https?:/.test(p) ? p : import.meta.env.BASE_URL + p.replace(/^\//, '');

const nav = [
  ['photography', 'Photography', 'Fotografie'],
  ['illustration', 'Illustration', 'Illustration'],
  ['about', 'About', 'Über mich']
];

function Header({ page, navigate, setLang }) {
  const tr = useT(), lang = useContext(LangContext);
  return <header className="topbar grid">
    <button className="topbar-name" onClick={() => navigate('work')} aria-label="Go home">Eva Przybyla</button>
    <div className="topbar-nav" role="navigation" aria-label="Pages">
      {nav.map(([key, en, de]) => <button key={key} className={page === key ? 'active' : ''} onClick={() => navigate(key)}>{tr(en, de)}</button>)}
      {/* the other language, by its short name */}
      <button className="topbar-lang" lang={lang === 'de' ? 'en' : 'de'} onClick={() => setLang?.(lang === 'de' ? 'en' : 'de')}
        aria-label={lang === 'de' ? 'Switch to English' : 'Auf Deutsch lesen'}>{lang === 'de' ? 'EN' : 'DE'}</button>
    </div>
  </header>;
}

// Selected work, in this order: [slug, client, project line, discipline,
// the peek: the visual or film that shows on the row's sides, an image
// optionally per language (srcDe)]
const selected = [
  ['team-nl', 'TeamNL', 'Turning a nation into a team.', 'Brand strategy, integrated campaign', { film: '/media/team-nl-film-loop.mp4', poster: '/media/team-nl-film-loop.jpg' }],
  ['schole-ai', 'Scholé AI', 'Making learning everyone’s business.', 'Brand positioning, growth marketing', { film: '/media/schole-ai-128-hands-dirty-side.mp4', poster: '/media/schole-ai-128-hands-dirty-side.jpg', depth: 2 }],
  ['new-page', 'Dobbi by Persil', 'Life’s too short for laundry.', 'Go-to-market strategy, service launch', { film: '/media/new-page-side-loop.mp4', poster: '/media/new-page-side-loop.jpg' }],
  ['mcwalk', 'McDonald’s', 'Taking the drive out of Drive-Thru.', 'Brand activation, experiential marketing', { src: '/media/mcwalk-side-en.webp', srcDe: '/media/mcwalk-side-de.webp' }],
  ['adidas-ub', 'adidas', 'Running beyond the forecast.', 'Product launch, art direction', { src: '/media/adidas-ub-02-screen-shot-2018-08-05-at-22-14-22.webp', focus: '50% 70%', depth: 2.5 }],
  ['slime', 'Wall’s', 'Making gross delicious.', 'Global campaign, product marketing', { film: '/media/slime-side-loop.mp4', poster: '/media/slime-side-loop.jpg', depth: 2 }],
  ['adidas-email', 'adidas', 'From inbox to obsession.', 'CRM, digital marketing', { src: '/media/adidas-email-07-hand-red-shoe.webp' }],
  ['reebok', 'Reebok', 'Go Elemental.', 'Digital campaign, creative concept', { src: '/media/reebok-02-header-rbk.webp', depth: 1785 / 1004 }],
  ['royal-canin-social-campaign-2', 'Royal Canin', 'Better habits. Healthier pets.', 'Consumer insights, brand strategy', { src: '/media/royal-canin-side.webp', depth: 0.713 }],
];

// four equal fields on the grid, one item each: the line, the client, and
// the two halves of the discipline ("Brand strategy, integrated campaign")
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const rowText = (line, client, discipline) => {
  const [first, second = ''] = discipline.split(/,\s*/);
  return <>
    <span className="row-line">{line}</span>
    <span className="row-client">{client}</span>
    <span className="row-discipline">{cap(first)}</span>
    <span className="row-discipline">{cap(second)}</span>
  </>;
};

function Work({ openProject }) {
  const tr = useT();
  const [turn, setTurn] = useState(null);
  const open = (slug, i, from) => {
    if (turn) return;
    track('project_opened', { project: slug, position: i + 1 });
    setTurn({ slug, i, from });
  };
  const turning = turn && selected[turn.i];
  return <main className="home">
    <Goosebumps>
      <div className="skin-grid grid">
        <div className="skin-copy" data-keep-clear>
          <h1 className="skin-line">Goosebumps for commercial purposes.</h1>
          <p className="skin-intro">I bring together consumer psychology, brand strategy and creativity to make brands people feel something about — and businesses grow. Global agencies, international brands and technology startups.</p>
        </div>
      </div>
      <div className="skin-portrait grid"><Portrait /></div>
    </Goosebumps>
    <section className="work-list" aria-label="Selected work">
      <ol>
        {selected.map(([slug, client, line, discipline, peek], i) => {
          const media = { ...peek, src: peek.src && asset(tr(peek.src, peek.srcDe)), film: peek.film && asset(peek.film), poster: peek.poster && asset(peek.poster) };
          return <CubeRow key={slug} media={media} label={`${line} Client: ${client}`} onOpen={(from) => open(slug, i, from)}>
            {rowText(line, client, discipline)}
          </CubeRow>;
        })}
      </ol>
    </section>
    {turn && <CubeTurn
      from={turn.from}
      front={<div className="face-front">{rowText(turning[2], turning[1], turning[3])}</div>}
      page={<div className="cube-page"><Header page="work" navigate={() => {}} /><Project project={data.projects.find((p) => p.slug === turn.slug)} close={() => {}} preview /></div>}
      onDone={() => { cubeArrival = true; openProject(turn.slug); }}
    />}
  </main>;
}

// Small assets (banners, animated icons) look upscaled and soft when stretched
// across the full gallery width, so they run three-up at their intrinsic size.
// Runs of consecutive small images are chunked in place to keep the case order.
const SMALL_WIDTH = 1000;

function layoutGallery(images) {
  const blocks = [];
  let run = [];
  const flush = () => {
    // a lone small image would sit at a third-width with two empty cells,
    // so it gets centred at its own size instead of forced into a row
    if (run.length === 1) { blocks.push({ solo: run.pop() }); return; }
    const rows = [];
    while (run.length) rows.push(run.splice(0, 3));
    // a run of 4 chunks to [3,1], stranding one — rebalance the tail to [2,2]
    const last = rows[rows.length - 1];
    if (rows.length > 1 && last.length === 1) last.unshift(rows[rows.length - 2].pop());
    rows.forEach((row) => blocks.push({ row }));
  };
  for (const image of images) {
    const meta = data.meta?.[image];
    // ultra-tall pieces (scrolling email mockups and the like) never share a
    // row: they stand alone, centred, under whatever came before them
    if (meta && meta.h > meta.w * 2) { flush(); blocks.push({ solo: image }); }
    else if (meta && (meta.animated || meta.w < SMALL_WIDTH)) run.push(image);
    else { flush(); blocks.push({ full: image }); }
  }
  flush();
  return blocks;
}

// a self-hosted film behind the same poster-and-play facade as the YouTube embeds:
// nothing loads until the click, and the native controls only appear once it plays
function FilmPlayer({ film, poster, title }) {
  const [playing, setPlaying] = useState(false);
  return <figure className="case-video">
    {playing
      ? <video src={asset(film)} poster={poster ? asset(poster) : undefined} controls autoPlay playsInline preload="auto" />
      : <button className="video-facade" onClick={() => { track('video_played', { video_id: film, title }); setPlaying(true); }} aria-label={`Play video: ${title || film}`}>
          <img src={asset(poster)} alt="" loading="lazy" />
          <span className="video-play"><Play /></span>
        </button>}
  </figure>;
}

function VideoEmbed({ video, eager }) {
  const [playing, setPlaying] = useState(false);
  return <figure className="case-video">
    {playing
      ? <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&modestbranding=1`}
          title={video.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen loading="lazy" />
      : <button className="video-facade" onClick={() => { track('video_played', { video_id: video.id, title: video.title }); setPlaying(true); }} aria-label={`Play video: ${video.title}`}>
          <img src={asset(video.poster)} alt="" loading={eager ? 'eager' : 'lazy'} />
          <span className="video-play"><Play /></span>
        </button>}
  </figure>;
}

// story-driven case pages: text, quotes and films interleaved with the
// imagery, in the order the original whatevacreates.com page tells it.
// consecutive images run through the same size-aware gallery layout.
// live pages embedded in a case: a self-contained copy of the page sits in
// public/<slug>/ and loads inside a browser-like frame. Copies are static
// (no API, no LLM calls), so they keep working when the live sites change.
// a live page inside the monitor ({ embed, frame: "monitor" }): the poster shows
// until the monitor scrolls near the viewport, then the page loads in an iframe
// the visitor can scroll vertically. The embed is the static copy in public/, so
// it keeps working if the original page goes offline.
// An absolute embed URL (the Learn Anywhere page on schole.ai) loads the live
// page instead; its poster stays underneath if the site is ever unreachable.
// On a phone the monitor's screen is ~250 px wide, so an unscaled iframe would
// show the page's own mobile layout blown up inside a desktop monitor. Below
// MONITOR_MIN the page is laid out at MONITOR_W and scaled down to the screen,
// so the monitor shows the desktop page, the way a real monitor would.
const MONITOR_W = 1280;
const MONITOR_MIN = 700;

function MonitorEmbed({ item, tr }) {
  const ref = useRef();
  const [live, setLive] = useState(false);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setLive(true); io.disconnect(); } }, { rootMargin: '240px' });
    io.observe(ref.current);
    // { pageWidth } lays the page out at that width at every size (a site that
    // would otherwise switch to its tablet layout inside a ~900 px screen)
    const W = item.pageWidth || MONITOR_W, min = item.pageWidth ? Infinity : MONITOR_MIN;
    const ro = new ResizeObserver(() => {
      const w = ref.current?.clientWidth || 0;
      setScale(w && w < min ? Math.min(1, w / W) : 1);
    });
    ro.observe(ref.current);
    return () => { io.disconnect(); ro.disconnect(); };
  }, []);
  const fit = scale < 1 ? { width: `${100 / scale}%`, height: `${100 / scale}%`, transform: `scale(${scale})`, transformOrigin: '0 0' } : undefined;
  return <div className="case-monitor-live" ref={ref}>
    {item.poster && <img src={asset(item.poster)} alt="" aria-hidden="true" loading="lazy" />}
    {live && <iframe src={asset(item.embed)} title={tr(item.caption, item.captionDe)} style={fit} />}
  </div>;
}

function CaseEmbed({ item, tr }) {
  const [open, setOpen] = useState(false);
  return <figure className="case-embed" style={item.height ? { '--embed-h': item.height } : undefined}>
    <div className="case-embed-frame">
      <div className="case-embed-bar"><i /><i /><i /><span>{item.url}</span></div>
      {open
        ? <iframe src={asset(item.embed)} title={tr(item.caption, item.captionDe)} loading="lazy" />
        : <button className="case-embed-poster" onClick={() => { track('embed_opened', { url: item.url }); setOpen(true); }} aria-label={tr('Open the interactive page', 'Interaktive Seite öffnen')}>
            <img src={asset(item.poster)} alt="" loading="lazy" />
            <span>{tr('Click to explore the page', 'Klicken, um die Seite zu erkunden')}</span>
          </button>}
    </div>
  </figure>;
}

// the three-star constellation, drawn in the order the Content Studio logo
// animation uses (circle, diamond, star: back.out, staggered) when it scrolls
// into view. Used as a chapter opener ({ mark: true } in a story).
function Constellation() {
  const ref = useRef();
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const shapes = ref.current.querySelectorAll('.mark-shape');
    // same entrance as the product's splash screen (schole_backend
    // ConstellationLogo): circle, diamond, star, half a second apart,
    // each bouncing in over .6s with a cubic-bezier(.34,1.56,.64,1) overshoot
    gsap.set(shapes, { opacity: 0, scale: .5, y: 20, transformOrigin: '50% 50%' });
    const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: 'top 85%', once: true } });
    tl.to(shapes[0], { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'back.out(1.7)' }, 0)
      .to(shapes[1], { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'back.out(1.7)' }, .5)
      .to(shapes[2], { opacity: 1, scale: 1, y: 0, duration: .6, ease: 'back.out(1.7)' }, 1);
    return () => { tl.scrollTrigger?.kill(); tl.kill(); };
  }, []);
  return <svg className="case-mark" ref={ref} viewBox="-6 -6 200 226" aria-hidden="true">
    <defs>
      <linearGradient id="mk-lg-1" x1="96.38" y1="55.66" x2="183.02" y2="55.66" gradientUnits="userSpaceOnUse"><stop offset=".18" stopColor="#959ef2" /><stop offset=".33" stopColor="#95a4f2" /><stop offset=".96" stopColor="#97bef2" /></linearGradient>
      <linearGradient id="mk-lg-2" x1="0" y1="192.98" x2="35.94" y2="192.98" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#b8abf2" /><stop offset="1" stopColor="#b4a8f2" /></linearGradient>
      <linearGradient id="mk-lg-3" x1="64.04" y1="148.21" x2="115.44" y2="148.21" gradientUnits="userSpaceOnUse"><stop offset=".28" stopColor="#a49ff2" /><stop offset="1" stopColor="#9fa8f2" /></linearGradient>
    </defs>
    <circle className="mark-shape" fill="url(#mk-lg-2)" cx="17.97" cy="192.98" r="17.97" />
    <path className="mark-shape" fill="url(#mk-lg-3)" d="M113.46,144.16l-5.41-4.22c-3.74-2.92-7.12-6.29-10.04-10.04l-4.22-5.41c-2.06-2.64-6.05-2.64-8.11,0l-4.22,5.41c-2.92,3.74-6.29,7.12-10.04,10.04l-5.41,4.22c-2.64,2.06-2.64,6.05,0,8.11l5.41,4.22c3.74,2.92,7.12,6.29,10.04,10.04l4.22,5.41c2.06,2.64,6.05,2.64,8.11,0l4.22-5.41c2.92-3.74,6.29-7.12,10.04-10.04l5.41-4.22c2.64-2.06,2.64-6.05,0-8.11Z" />
    <path className="mark-shape" fill="url(#mk-lg-1)" d="M178.68,51.35s-.04,0-.06,0c-15.01,0-27.74-20.58-28.28-45.3.01-.59.02-1.18.02-1.78,0-2.16-1.61-3.93-3.74-4.23-2.15-.3-4.19,1.07-4.79,3.15-.11.39-.17.8-.17,1.21,0,.55,0,1.1.01,1.64-.58,24.67-13.3,45.18-28.28,45.18-.13,0-.25.05-.38.06h-12.29c-2.4,0-4.34,1.94-4.34,4.34s1.94,4.34,4.34,4.34h13.79c14.85,1,27.19,22.07,27.19,47.01,0,2.4,1.94,4.34,4.34,4.34s4.34-1.94,4.34-4.34c0-25.45,12.96-46.95,28.3-46.95,2.4,0,4.34-1.94,4.34-4.34s-1.94-4.34-4.34-4.34Z" />
  </svg>;
}

// the AI Fluency Plan constellation, in the style of its ads (white four-point
// star with a glow, diamond nodes, a dotted line), drawn over the sky of an
// email header ({ stars: true } on the email). It sits in the right of the
// sky, where Olé never walks: the star nearest him is the first one, pulsing
// because it is waiting; the rest of the plan waits dim behind it.
// Coordinates are the header at the email's 600 px width (600 x 210).
const SPARK = (x, y, R) => { const r = R * 0.13; return `M${x},${y - R}C${x + r},${y - r} ${x + r},${y - r} ${x + R},${y}C${x + r},${y + r} ${x + r},${y + r} ${x},${y + R}C${x - r},${y + r} ${x - r},${y + r} ${x - R},${y}C${x - r},${y - r} ${x - r},${y - r} ${x},${y - R}Z`; };
const DIAMOND = (x, y, s) => `M${x},${y - s}L${x + s},${y}L${x},${y + s}L${x - s},${y}Z`;
function MailStars() {
  const first = [474, 70];
  const plan = [[505, 98], [533, 62], [562, 88], [585, 38]];
  const path = [first, ...plan].map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join('');
  const specks = [[452, 18, 1.1], [520, 16, .9], [590, 14, 1.2], [552, 34, .8], [498, 44, 1], [590, 118, 1], [470, 128, .9], [544, 124, 1.2], [510, 136, .8], [578, 66, .8]];
  return <svg className="mail-stars" viewBox="0 0 600 210" aria-hidden="true">
    <defs>
      <radialGradient id="mail-star-glow"><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset=".35" stopColor="#fff" stopOpacity=".35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    </defs>
    {specks.map(([x, y, r], i) => <circle className="mail-speck" key={i} cx={x} cy={y} r={r} fill="#fff" style={{ animationDelay: `${(i * .37) % 2.4}s` }} />)}
    <path d={path} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1" strokeDasharray="1.5 4" strokeLinecap="round" />
    {plan.map(([x, y], i) => <path key={i} d={DIAMOND(x, y, 3.2)} fill="#fff" fillOpacity=".7" />)}
    <g className="mail-star-first" style={{ transformOrigin: `${first[0]}px ${first[1]}px` }}>
      <circle cx={first[0]} cy={first[1]} r="30" fill="url(#mail-star-glow)" />
      <path d={SPARK(first[0], first[1], 13)} fill="#fff" />
    </g>
  </svg>;
}

// a real LinkedIn post shown as it looked in the feed ({ linkedin: {...} } in a
// story): page header, the post copy (cut with "…more" like the feed does),
// the image carousel (swipeable, with the 1/3 counter) and the engagement
// it earned. Built in HTML rather than pasted as a screenshot, so the copy
// stays sharp and the slides stay the original artwork.
function LinkedInPost({ post, tr }) {
  const [slide, setSlide] = useState(0);
  const onScroll = (e) => { const el = e.currentTarget; setSlide(Math.round(el.scrollLeft / (el.firstChild.offsetWidth + 6))); };
  const fmt = (n) => n.toLocaleString('en-US');
  return <figure className="li-post">
    <div className="li-card">
      <div className="li-head">
        <svg className="li-logo" viewBox="-6 -6 200 226" aria-hidden="true">
          <circle fill="#b6aaf2" cx="17.97" cy="192.98" r="17.97" />
          <path fill="#a2a3f2" d="M113.46,144.16l-5.41-4.22c-3.74-2.92-7.12-6.29-10.04-10.04l-4.22-5.41c-2.06-2.64-6.05-2.64-8.11,0l-4.22,5.41c-2.92,3.74-6.29,7.12-10.04,10.04l-5.41,4.22c-2.64,2.06-2.64,6.05,0,8.11l5.41,4.22c3.74,2.92,7.12,6.29,10.04,10.04l4.22,5.41c2.06,2.64,6.05,2.64,8.11,0l4.22-5.41c2.92-3.74,6.29-7.12,10.04-10.04l5.41-4.22c2.64-2.06,2.64-6.05,0-8.11Z" />
          <path fill="#96aef2" d="M178.68,51.35s-.04,0-.06,0c-15.01,0-27.74-20.58-28.28-45.3.01-.59.02-1.18.02-1.78,0-2.16-1.61-3.93-3.74-4.23-2.15-.3-4.19,1.07-4.79,3.15-.11.39-.17.8-.17,1.21,0,.55,0,1.1.01,1.64-.58,24.67-13.3,45.18-28.28,45.18-.13,0-.25.05-.38.06h-12.29c-2.4,0-4.34,1.94-4.34,4.34s1.94,4.34,4.34,4.34h13.79c14.85,1,27.19,22.07,27.19,47.01,0,2.4,1.94,4.34,4.34,4.34s4.34-1.94,4.34-4.34c0-25.45,12.96-46.95,28.3-46.95,2.4,0,4.34-1.94,4.34-4.34s-1.94-4.34-4.34-4.34Z" />
        </svg>
        <div><strong>{post.author}</strong><span>{post.date} · <Earth /></span></div>
      </div>
      <div className="li-text">
        {post.text.map((para, i) => <p key={i}>{para.split(/(\[[^\]]+\])/).map((bit, j) => bit.startsWith('[') ? <b key={j}>{bit.slice(1, -1)}</b> : bit)}{post.more && i === post.text.length - 1 && <span className="li-more"> …more</span>}</p>)}
      </div>
      <div className="li-slides-wrap">
        <div className="li-slides" onScroll={onScroll}>
          {post.slides.map((s, i) => <img key={s} src={asset(s)} alt={i === 0 ? tr(post.alt, post.altDe) : ''} loading="lazy" />)}
        </div>
        <span className="li-count">{slide + 1}/{post.slides.length}</span>
      </div>
      <div className="li-stats">
        <span className="li-reacts"><i className="li-r li-r-like"><ThumbsUp /></i><i className="li-r li-r-cele"><PartyPopper /></i><i className="li-r li-r-love"><Heart /></i>{fmt(post.reactions)}</span>
        <span>{fmt(post.comments)} comments · {fmt(post.reposts)} reposts</span>
      </div>
      <div className="li-actions" aria-hidden="true">
        <span><ThumbsUp />Like</span><span><MessageSquareText />Comment</span><span><Repeat2 />Repost</span><span><Send />Send</span>
      </div>
    </div>
    {post.caption && <figcaption className="case-caption">{tr(post.caption, post.captionDe)}</figcaption>}
  </figure>;
}

// a HubSpot email rendered live, so the animated header keeps moving: the
// email is laid out at its real 600 px width and scaled down to the column
// it sits in (ResizeObserver sets the scale and the reserved height)
function EmailPreview({ mail }) {
  const tr = useT();
  const wrap = useRef();
  const inner = useRef();
  useEffect(() => {
    const fit = () => {
      if (!wrap.current || !inner.current) return;
      const scale = Math.min(1, wrap.current.clientWidth / 600);
      inner.current.style.transform = `scale(${scale})`;
      wrap.current.style.height = `${inner.current.offsetHeight * scale}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap.current);
    inner.current.querySelectorAll('img').forEach((img) => img.addEventListener('load', fit));
    return () => ro.disconnect();
  }, []);
  return <figure className="case-mail">
    {mail.label && <span className={`mail-label${mail.proposed ? ' mail-label-proposed' : ''}`}>{tr(mail.label, mail.labelDe)}</span>}
    <div className="mail-meta">
      <i className="mail-avatar" />
      <div><strong>Scholé AI</strong><span>hello@schole.ai</span></div>
      <em>{mail.subject}</em>
    </div>
    <div className="mail-fit" ref={wrap}>
      <div className="mail" ref={inner}>
        {mail.stars
          ? <div className="mail-header-wrap"><img className="mail-header" src={asset(mail.header)} alt="" /><MailStars /></div>
          : <img className="mail-header" src={asset(mail.header)} alt="" />}
        <div className="mail-body">
          <h3>{mail.title}</h3>
          {mail.body.map((para, i) => <p key={i}>{para}</p>)}
          {mail.qr && <div className="mail-qr"><img src={asset(mail.qr)} alt="QR code" /><span>{mail.qrLabel}</span></div>}
          <span className="mail-button">{mail.button}</span>
          {mail.closing && <p className="mail-closing">{mail.closing}</p>}
        </div>
        <div className="mail-footer">
          <p><span>Find your path <i>forward.</i></span>AI-guided learning, grounded in science.</p>
          <img src={asset('/media/schole-ai-logo-white.svg')} alt="Scholé AI" />
        </div>
        <p className="mail-legal">Scholé AI · EPFL Innovation Park, Lausanne · team@schole.ai · Unsubscribe · Manage preferences</p>
      </div>
    </div>
  </figure>;
}

function renderStory(story, title, tr) {
  const out = [];
  let run = [];
  let counter = 0;
  const flush = () => {
    if (!run.length) return;
    const imgs = run; run = [];
    out.push(<div className="case-gallery" key={`g${out.length}`}>{layoutGallery(imgs).map((block, b) => {
      counter += 1;
      if (block.row) return <div className="case-row" key={`row-${b}-${block.row[0]}`} style={{ gridTemplateColumns: `repeat(${Math.min(block.row.length, 3)},1fr)` }}>
        {block.row.map((image) => <figure className="case-image case-image-small" key={image}>
          <img src={asset(image)} alt={`${title}, project image`} loading={counter < 3 ? 'eager' : 'lazy'} />
        </figure>)}
      </div>;
      if (block.solo) return <figure className="case-image case-image-solo" key={block.solo}>
        <img src={asset(block.solo)} alt={`${title}, project image`} loading={counter < 3 ? 'eager' : 'lazy'}
          style={{ maxWidth: `${data.meta[block.solo]?.w ?? 900}px` }} />
      </figure>;
      return <figure className="case-image" key={block.full}>
        <img src={asset(block.full)} alt={`${title}, project image`} loading={counter < 3 ? 'eager' : 'lazy'} />
      </figure>;
    })}</div>);
  };
  story.forEach((item, i) => {
    // an image may come in a version per language (imgDe), like the copy
    if (item.img && !item.width) { run.push(tr(item.img, item.imgDe)); return; }
    flush();
    if (item.linkedin) out.push(<LinkedInPost key={i} post={item.linkedin} tr={tr} />);
    // a fixed pair/trio of images on one row, held to a given width, outside the gallery flow
    else if (item.row) out.push(<figure className="case-row-figure" key={i} style={{ maxWidth: item.width ? `${item.width}px` : undefined }}>
      <div className={`case-row ${item.natural ? 'case-row-natural' : 'case-row-fixed'}${item.rounded ? ' case-row-rounded' : ''}`}
        style={{ gridTemplateColumns: `repeat(${item.row.length},1fr)` }}>
        {item.row.map((image) => <span className="case-image case-image-small" key={image}>
          <img src={asset(image)} alt={`${title}, project image`} loading="lazy" width={data.meta?.[image]?.w} height={data.meta?.[image]?.h} />
        </span>)}
      </div>
      {item.caption && <figcaption className="case-caption">{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    // a single image held to a given width (e.g. the text column), outside the gallery flow
    else if (item.img) out.push(<figure className={item.rounded ? 'case-image case-image-solo case-image-rounded' : 'case-image case-image-solo'} key={i}>
      <img src={asset(item.img)} alt={`${title}, project image`} loading="lazy" style={{ maxWidth: `${item.width}px` }} width={data.meta?.[item.img]?.w} height={data.meta?.[item.img]?.h} />
      {item.caption && <figcaption className="case-caption">{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    // the mark goes before text: a closing { mark, text } block is a divider, not a paragraph
    else if (item.mark) out.push(<div className={item.text ? 'case-divider case-divider-close' : 'case-divider'} key={i}><Constellation />{item.text && <p className="case-mark-text">{tr(item.text, item.textDe)}</p>}</div>);
    else if (item.text) out.push(<p className={item.style === 'italic' ? 'case-text case-text-italic' : 'case-text'} key={i}>{item.lead && <strong className={item.leadCenter ? 'case-lead case-lead-center' : 'case-lead'}>{tr(item.lead, item.leadDe)}</strong>}{tr(item.text, item.textDe)}{item.link && <> <a className="case-text-link" href={item.link.href} target="_blank" rel="noreferrer" onClick={() => track('case_link_clicked', { url: item.link.href })}>{tr(item.link.label, item.link.labelDe)} <ArrowUpRight /></a></>}</p>);
    else if (item.quote) out.push(<blockquote className={`case-quote${item.tone === 'brand' ? ' case-quote-brand' : ''}${item.align === 'center' ? ' case-quote-center' : ''}`} key={i}>{tr(item.quote, item.quoteDe)}</blockquote>);
    // the Product Hunt badge, placed inside the story (next to the launch it belongs to)
    else if (item.award) out.push(<div className="case-award case-award-inline" key={i}>
      <em>{tr(item.award.text, item.award.textDe)}</em>
      <img src={asset(item.award.badge)} alt="Product Hunt — #1 Product of the Day" />
    </div>);
    // a chapter whose title is artwork (the hand-lettered campaign headline)
    else if (item.headingImg) out.push(<h2 className="case-h2 case-h2-img" key={i}>
      <img src={asset(item.headingImg)} alt={tr(item.alt, item.altDe)} style={item.width ? { width: `min(100%, ${item.width}px)` } : undefined} />
    </h2>);
    else if (item.heading) {
      // numbered chapters, each opening with a rule, so one campaign visibly
      // ends before the next begins (the animated mark can carry the rule)
      const afterMark = story[i - 1]?.mark;
      const brand = item.tone === 'brand';
      out.push(<h2 className={`case-h2${afterMark ? ' case-h2-after-mark' : ''}${brand ? ' case-h2-brand' : ''}${item.align === 'center' ? ' case-h2-center' : ''}`} key={i}>
        {tr(item.heading, item.headingDe)}
        {item.sub && <em className="case-h2-sub">{tr(item.sub, item.subDe)}</em>}
      </h2>);
    }
    // a YouTube film in the photographed iPhone lying on its side ({ video, frame: "phone" }),
    // same phone as the upright ones (schole-ai-146 rotated), with a shadow and the stand ellipse
    else if ((item.video && item.frame === 'phone') || (item.film && item.frame === 'phone-side')) out.push(<figure className="case-phone-side" key={i} style={item.width ? { maxWidth: `${item.width}px` } : undefined}>
      <div className="ig-phone-side">
        <div className="ph-screen-side">{item.video
          ? <VideoEmbed video={item.video} eager />
          : <FilmPlayer film={item.film} poster={item.poster} title={tr(item.caption, item.captionDe)} />}</div>
        <img className="ig-frame" src={asset('/media/schole-ai-146-iphone-frame-side.webp')} alt="" aria-hidden="true" draggable="false" />
      </div>
      <i className="case-phone-stand" aria-hidden="true" />
      {item.caption && <figcaption>{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    else if (item.video) out.push(<div className={`case-videos${item.rounded ? ' case-videos-rounded' : ''}`} key={i}><div className="video-grid"><VideoEmbed video={item.video} eager /></div></div>);
    // launch-page boards: a two-up grid of landscape slides, a lone last one centred
    else if (item.boards) out.push(<figure className="case-boards-figure" key={i}>
      <div className="case-boards">
        {item.boards.map((b, k) => <span className="case-image case-board" key={b.img}>
          <img src={asset(b.img)} alt={tr(b.alt, b.altDe)} loading="lazy" width={data.meta?.[b.img]?.w} height={data.meta?.[b.img]?.h} />
        </span>)}
      </div>
      {item.caption && <figcaption className="case-caption">{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    else if (item.embed && item.frame !== 'monitor') out.push(<CaseEmbed item={item} tr={tr} key={i} />);
    else if (item.stats) out.push(<div className="case-stats" key={i}>
      {item.stats.map((st, k) => <div className="case-stat" key={k}><strong>{st.n}</strong><span>{tr(st.l, st.lDe)}</span></div>)}
      {item.source && <em className="case-stats-source">{tr(item.source, item.sourceDe)}</em>}
    </div>);
    else if (item.scope) out.push(<div className="case-scope" key={i}>
      {item.scope.map((g, k) => <div className="case-scope-group" key={k}>
        <strong>{tr(g.t, g.tDe)}</strong>
        <ul>{g.items.map((it, j) => <li key={j}>{tr(it, g.itemsDe?.[j])}</li>)}</ul>
      </div>)}
    </div>);
    else if (item.flow) out.push(<ol className="case-flow" key={i}>
      {item.flow.map((st, k) => <li key={k}><strong>{tr(st.t, st.tDe)}</strong><span>{tr(st.s, st.sDe)}</span></li>)}
    </ol>);
    // an Instagram carousel the way the Royal Canin case shows its Facebook ones:
    // the first card inside a photographed iPhone (a cut-out frame laid over the
    // post chrome, screen and island transparent), the rest trailing right
    else if (item.carousel) out.push(<figure className="case-carousel" key={i}>
      <div className="case-carousel-row">
        <div className="case-ig-wrap"><div className="ig-phone">
          <div className="ig-screen">
            <div className="ig-head"><i className="ig-avatar" /><b>{item.carousel.handle}</b><span>···</span></div>
            <div className="ig-media"><video src={asset(item.carousel.cards[0].film)} poster={asset(item.carousel.cards[0].poster)} autoPlay muted loop playsInline preload="metadata" /></div>
            <div className="ig-actions">
              <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5.5 6.2 5.5c2 0 3.3 1.1 4 2.3h1.6c.7-1.2 2-2.3 4-2.3 3.2 0 5 3.1 3.7 6.3C19.5 16.4 12 21 12 21z" /></svg>
              <svg viewBox="0 0 24 24"><path d="M12 3C7 3 3 6.6 3 11c0 2.3 1.1 4.3 2.9 5.8L5 21l4.4-1.8c.8.2 1.7.3 2.6.3 5 0 9-3.6 9-8S17 3 12 3z" /></svg>
              <svg viewBox="0 0 24 24"><path d="M21 3L3 10.5l7.5 2L13 21l8-18z" /></svg>
              <span className="ig-dots">{item.carousel.cards.map((_, j) => <i key={j} className={j === 0 ? 'on' : ''} />)}</span>
              <svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>
            </div>
            <div className="ig-caption"><b>{item.carousel.handle}</b> {tr(item.carousel.caption, item.carousel.captionDe)}</div>
          </div>
          <img className="ig-frame" src={asset('/media/schole-ai-146-iphone-frame.webp')} alt="" aria-hidden="true" draggable="false" />
        </div></div>
        {item.carousel.cards.slice(1).map((c, j) => <div className="case-carousel-card" key={j}>
          <video src={asset(c.film)} poster={asset(c.poster)} autoPlay muted loop playsInline preload="metadata" />
        </div>)}
      </div>
    </figure>);
    else if (item.emails) out.push(<figure className="case-mails-figure" key={i}>
      <div className={`case-mails${item.emails.length === 1 ? ' case-mails-one' : item.emails.length === 2 ? ' case-mails-two' : ''}`}>
        {item.emails.map((mail, k) => <EmailPreview mail={mail} key={k} />)}
      </div>
      {item.caption && <figcaption className="case-caption">{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    else if (item.phones) out.push(<div className={item.full ? 'case-phones case-phones-full' : 'case-phones'} key={i}>
      {item.phones.map((ph, k) => <figure className="case-phone-p" key={k}>
        <div className="ig-phone">
          {ph.img
            ? <div className={item.full ? 'ph-screen ph-screen-full' : 'ph-screen ph-screen-post'}><img src={asset(ph.img)} alt={tr(ph.alt, ph.altDe) || ''} loading="lazy" /></div>
            : <div className="ph-screen"><video src={asset(ph.film)} poster={ph.poster ? asset(ph.poster) : undefined} autoPlay muted loop playsInline preload="metadata" /></div>}
          <img className="ig-frame" src={asset('/media/schole-ai-146-iphone-frame.webp')} alt="" aria-hidden="true" draggable="false" />
        </div>
        {(ph.title || ph.insight) && <figcaption><strong>{tr(ph.title, ph.titleDe)}</strong>{tr(ph.insight, ph.insightDe)}</figcaption>}
      </figure>)}
    </div>);
    // a looping film filling the same photographed iPhone ({ film, frame: "phone" })
    else if (item.film && item.frame === 'phone') out.push(<figure className="case-phone-up" key={i} style={item.width ? { maxWidth: `${item.width}px` } : undefined}>
      <div className="ig-phone">
        {/* { fit: "contain" }: a film that isn't phone-shaped (the 3:4 NEXT ad)
            sits centred on the dark screen, like the ad films in .case-phones */}
        <div className={item.fit === 'contain' ? 'ph-screen' : 'ph-screen ph-screen-fill'}><video src={asset(item.film)} poster={item.poster ? asset(item.poster) : undefined} autoPlay muted loop playsInline preload="auto" /></div>
        <img className="ig-frame" src={asset('/media/schole-ai-146-iphone-frame.webp')} alt="" aria-hidden="true" draggable="false" />
      </div>
      {item.caption && <figcaption>{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    // a film (or a still) playing inside the photographed monitor on the Scholé
    // gradient ({ film, frame: "monitor" }); the screen rectangle is measured
    // from schole-ai-164-monitor.webp and set in .case-monitor-screen
    else if ((item.film || item.img || item.embed) && item.frame === 'monitor') out.push(<figure className="case-monitor" key={i} style={item.width ? { maxWidth: `${item.width}px` } : undefined}>
      <div className="case-monitor-body">
        <img className="case-monitor-photo" src={asset('/media/schole-ai-164-monitor.webp')} alt="" aria-hidden="true" draggable="false" width="2080" height="1370" />
        <div className="case-monitor-screen">
          {item.embed
            ? <MonitorEmbed item={item} tr={tr} />
            : item.film
              ? <video src={asset(item.film)} poster={item.poster ? asset(item.poster) : undefined} autoPlay muted loop playsInline preload="auto" />
              : <img src={asset(item.img)} alt={tr(item.alt, item.altDe)} loading="lazy" />}
        </div>
      </div>
      {(item.caption || item.href) && <figcaption>{item.caption && tr(item.caption, item.captionDe)}{item.caption && item.href && ' · '}{item.href && <a href={item.href} target="_blank" rel="noreferrer" onClick={() => track('case_link_clicked', { url: item.href })}>{tr('Open the page', 'Seite öffnen')} <ArrowUpRight /></a>}</figcaption>}
    </figure>);
    else if (item.film) out.push(<figure className={`case-film${item.rounded ? ' case-film-rounded' : ''}${item.serifCaption ? ' case-film-serif' : ''}`} key={i} style={item.width ? { maxWidth: `${item.width}px` } : undefined}>
      {item.loop
        ? <video src={asset(item.film)} poster={item.poster ? asset(item.poster) : undefined} autoPlay muted loop playsInline preload="auto" />
        : <video src={asset(item.film)} poster={item.poster ? asset(item.poster) : undefined} controls playsInline preload="metadata" />}
      {item.caption && <figcaption>{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
  });
  flush();
  return out;
}

function Project({ project, close, preview = false }) {
  const root = useRef();
  useEffect(() => { if (!preview) scrollTo(0, 0); }, [project.slug]);
  useLayoutEffect(() => {
    // the cube's top face is a still copy of the page: no animation
    if (preview || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const arrived = cubeArrival; cubeArrival = false;
    const ctx = gsap.context(() => {
      if (!arrived) gsap.from('.case-title > *, .case-back', { y: 30, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out' });
      gsap.utils.toArray('.case-image, .case-video, .polaroid')
        // after the cube turn, what's already on screen stays put
        .filter((item) => !arrived || item.getBoundingClientRect().top > innerHeight)
        .forEach((item) => gsap.from(item, { y: 55, opacity: 0, duration: .9, scrollTrigger: { trigger: item, start: 'top 90%', once: true } }));
    }, root);
    return () => ctx.revert();
  }, [project.slug]);
  const tr = useT();
  // a case can carry a shortened live version (liveStory and its opening): it
  // renders instead of the full story, which stays in the data, unrendered
  const live = Boolean(project.liveStory);
  const story = live ? project.liveStory : project.story;
  const tagline = live ? project.liveTagline : project.tagline;
  const taglineDe = live ? project.liveTaglineDe : project.taglineDe;
  const description = live ? project.liveDescription : project.description;
  const descriptionDe = live ? project.liveDescriptionDe : project.descriptionDe;
  const polaroids = project.polaroids && <section className="case-offline">
      <div className="case-polaroids">
        {project.polaroids.map((p) => <figure className="polaroid" key={p.img}>
          {p.print ? <div className="tee-mockup" role="img" aria-label={tr(p.caption, p.captionDe)}>
            <div className="tee-mockup-person">
              <img className="tee-mockup-model" src={asset(p.img)} alt="" loading="lazy" />
              <img className="tee-mockup-print" src={asset(p.print)} alt="" loading="lazy" />
            </div>
          </div> : <img src={asset(p.img)} alt={tr(p.caption, p.captionDe)} loading="lazy" style={p.focus ? { objectPosition: p.focus } : undefined} />}
          <figcaption>{tr(p.caption, p.captionDe)}</figcaption>
        </figure>)}
      </div>
      <h2 className="co-heading">{tr('Offline · Learning Technologies London', 'Offline · Learning Technologies London')}</h2>
      <p className="co-caption">{tr('Stand & tee — my concept and design, printed and produced with a London agency.',
        'Stand & Shirt — mein Konzept und Design, gedruckt und produziert mit einer Londoner Agentur.')}</p>
    </section>;
  return <main className={`case case-${project.slug}`} ref={root}>
    <button className="case-back" onClick={close}><ArrowLeft /> {tr('All work', 'Alle Projekte')}</button>
    <section className="case-title">
      {project.titleImage
        ? <h1 className="case-logo"><img src={asset(project.titleImage)} alt={project.title} /></h1>
        : <h1>{project.title}</h1>}
      {tagline && <p className={`case-tagline${tagline.includes('\n') ? ' case-tagline--stacked' : ''}`}>{tr(tagline, taglineDe)}</p>}
      {[].concat(tr(description, descriptionDe) ?? []).map((para, i) => <p className="case-description" key={i}>{para}</p>)}
    </section>
    {project.opener && <div className="case-opener">{renderStory([project.opener], project.title, tr)}</div>}
    {project.clip && <figure className="case-clip">
      <em className="clip-note">{tr('before rebranding', 'vor dem Rebranding')}</em>
      <video src={asset(project.clip.src)} poster={asset(project.clip.poster)} autoPlay muted loop playsInline preload="metadata" />
    </figure>}
    {project.polaroids && !project.polaroidsAfter && polaroids}
    {project.award && <div className="case-award">
      <em>{tr(project.award.text, project.award.textDe)}</em>
      <img src={asset(project.award.badge)} alt="Product Hunt — #1 Product of the Day" />
    </div>}
    {story ? <div className="case-story">{renderStory(story, project.title, tr)}</div> : <>
    {project.videos?.length > 0 && <section className="case-videos">
      <h2 className="case-videos-heading">{project.videos.length > 1 ? tr(`Films · ${project.videos.length}`, `Filme · ${project.videos.length}`) : 'Film'}</h2>
      <div className={`video-grid${project.videos.length > 1 ? ' video-grid-multi' : ''}`}>
        {project.videos.map((video, i) => <VideoEmbed key={video.id} video={video} eager={i < 2} />)}
      </div>
    </section>}
    <div className="case-gallery">{layoutGallery(project.images.slice(1)).map((block, b) => {
      const lazy = b < 2 ? 'eager' : 'lazy';
      if (block.row) return <div className="case-row" key={`row-${b}`} style={{ gridTemplateColumns: `repeat(${Math.min(block.row.length, 3)},1fr)` }}>
        {block.row.map((image, i) => <figure className="case-image case-image-small" key={image}>
          <img src={asset(image)} alt={`${project.title}, project image ${b + i + 1}`} loading={lazy} />
        </figure>)}
      </div>;
      if (block.solo) return <figure className="case-image case-image-solo" key={block.solo}>
        <img src={asset(block.solo)} alt={`${project.title}, project image ${b + 1}`} loading={lazy}
          style={{ maxWidth: `${data.meta[block.solo]?.w ?? 900}px` }} />
      </figure>;
      return <figure className="case-image" key={block.full}>
        <img src={asset(block.full)} alt={`${project.title}, project image ${b + 1}`} loading={lazy} />
      </figure>;
    })}</div>
    </>}
    {project.polaroids && project.polaroidsAfter && polaroids}
    <button className="next-button" onClick={close}>{tr('All work', 'Alle Projekte')}<ArrowDown /></button>
  </main>;
}

function Photography() {
  const root = useRef();
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => gsap.utils.toArray('.photo').forEach((photo, i) => gsap.from(photo, { opacity: 0, y: 45, duration: .7, delay: (i % 3) * .06, scrollTrigger: { trigger: photo, start: 'top 90%', once: true } })), root);
    return () => ctx.revert();
  }, []);
  const tr = useT();
  return <main className="editorial-page" ref={root}>
    <section className="page-title"><h1>{tr('Photography', 'Fotografie')}</h1></section>
    <div className="photo-grid">{data.photography.map((photo, i) => <figure key={photo} className={i % 5 === 0 ? 'photo photo-wide' : 'photo'}><img src={asset(photo)} alt={`Eva Przybyla photography ${i + 1}`} loading={i < 6 ? 'eager' : 'lazy'} onLoad={(e) => { const im = e.currentTarget; if (im.naturalWidth / im.naturalHeight < 1.2) im.parentElement.classList.add('photo-square'); }} /></figure>)}</div>
  </main>;
}

function Illustration() {
  const tr = useT();
  const images = [...new Set(data.projects.find((p) => p.slug === 'drawings-illustrations').images)];
  return <main className="editorial-page">
    <section className="page-title"><h1>{tr('Illustration', 'Illustration')}</h1></section>
    <div className="photo-grid">{images.map((src, i) => <figure key={src} className="photo"><img src={asset(src)} alt={`Eva Przybyla illustration ${i + 1}`} loading={i < 6 ? 'eager' : 'lazy'} /></figure>)}</div>
  </main>;
}

function About() {
  const tr = useT();
  return <main className="about-page">
    <section className="about-hero"><div><p className="lead">{tr(
      'I combine brand strategy, creative leadership and technical understanding to turn audience insight into distinctive brands, campaigns and product launches.',
      'Ich verbinde Markenstrategie, kreative Führung und technisches Verständnis, um aus Audience-Insights unverwechselbare Marken, Kampagnen und Produkt-Launches zu machen.')}</p></div><img src={asset(data.aboutImage)} alt="Eva Przybyla" /></section>
    <section className="about-copy">
      <p className="lead">{tr(
        'I always thought my calling was to be a writer. But I couldn’t let go of images. So I learned to combine the two, telling stories through words, visuals and the relationship between them.',
        'Ich dachte immer, meine Berufung sei das Schreiben. Aber ich konnte die Bilder nicht loslassen. Also habe ich gelernt, beides zu verbinden — Geschichten zu erzählen durch Worte, Bilder und die Beziehung zwischen ihnen.')}</p>
      <div>
        <p>{tr(
          'That took me to leading international advertising agencies — the door opened when I won a one-day creative competition, coming up with a concept for Heineken in a single day and beating 400 Dutch creatives. At TBWA, DDB and OLIVER (Unilever’s in-house marketing agency), I developed campaign concepts, helped win accounts and directed multidisciplinary teams across markets. I worked with brands including adidas, McDonald’s, KitKat, Mercedes-Benz, TeamNL, Lipton, Magnum, Cornetto, Reebok and Wall’s.',
          'Das führte mich zu führenden internationalen Werbeagenturen — die Tür öffnete sich, als ich einen eintägigen Kreativwettbewerb gewann: ein Konzept für Heineken an einem einzigen Tag, gegen 400 niederländische Kreative. Bei TBWA, DDB und OLIVER (Unilevers Inhouse-Marketingagentur) entwickelte ich Kampagnenkonzepte, half, Etats zu gewinnen, und leitete multidisziplinäre Teams über Märkte hinweg. Ich arbeitete mit Marken wie adidas, McDonald’s, KitKat, Mercedes-Benz, TeamNL, Lipton, Magnum, Cornetto, Reebok und Wall’s.')}</p>
        <p>{tr(
          'Over a decade, I learned how to turn audience insight into a clear strategic direction, bring people behind an idea and carry it through production. My work involved aligning clients, strategists, designers, writers, filmmakers and developers, including directing teams across India, Kuala Lumpur and South Africa.',
          'In über einem Jahrzehnt habe ich gelernt, Audience-Insights in eine klare strategische Richtung zu übersetzen, Menschen hinter einer Idee zu versammeln und sie durch die Produktion zu tragen. Dazu gehörte, Kunden, Strategen, Designer, Texter, Filmemacher und Entwickler aufeinander abzustimmen — einschließlich der Leitung von Teams in Indien, Kuala Lumpur und Südafrika.')}</p>
        <p>{tr(
          'Along the way, the work earned recognition. TeamNL’s “Zo Doen We Dat!” campaign received praise from Effie Netherlands for its art direction and strong visual brand expression. My campaign for Wall’s “Ice Cream Slime” earned a Unilever Global Silver award. For Dobbi I worked on both the app and the launch campaign; the service went on to be named a top-5 Disrupter in the Netherlands at the 2019 Dutch Interactive Awards.',
          'Unterwegs wurde die Arbeit ausgezeichnet. TeamNLs Kampagne „Zo Doen We Dat!“ erhielt Lob von Effie Netherlands für ihre Art Direction und starke visuelle Markensprache. Meine Kampagne für Wall’s „Ice Cream Slime“ gewann einen Unilever Global Silver Award. Für Dobbi arbeitete ich an der App und an der Launch-Kampagne; der Service wurde bei den Dutch Interactive Awards 2019 als Top-5-Disrupter der Niederlande ausgezeichnet.')}</p>
        <p>{tr(
          'My creative background also includes a Print shortlist in Poland’s Young Creatives competition for Cannes Young Lions, a shared Siemens Future Living distinction for an architectural design concept, first place with my team in a short-film competition in London, and second place in a Focus magazine advertising competition.',
          'Zu meinem kreativen Hintergrund gehören außerdem eine Print-Shortlist bei Polens Young-Creatives-Wettbewerb für die Cannes Young Lions, eine geteilte Siemens-Future-Living-Auszeichnung für ein Architekturkonzept, der erste Platz mit meinem Team bei einem Kurzfilmwettbewerb in London und der zweite Platz bei einem Werbewettbewerb des Focus-Magazins.')}</p>
        <p>{tr(
          'I hold two master’s degrees: in Visual Communication from Poland’s prestigious Academy of Fine Arts and Design in Wrocław, and in Graphic Moving Image — focused on advertising and branding — from University of the Arts London (London College of Communication).',
          'Ich habe zwei Masterabschlüsse: in Visueller Kommunikation von Polens renommierter Akademie der Bildenden Künste in Wrocław und in Graphic Moving Image — mit Fokus auf Werbung und Branding — von der University of the Arts London (London College of Communication).')}</p>
      </div>
    </section>
    <section className="about-copy">
      <p className="lead">{tr(
        'Curiosity about how products work took me to 42 Lausanne, where I completed the intensive software-engineering common core over two years. Programming sharpened my analytical thinking and gave me another way to bring ideas to life.',
        'Die Neugier, wie Produkte funktionieren, führte mich ans 42 Lausanne, wo ich in zwei Jahren den intensiven Software-Engineering-Core abschloss. Programmieren hat mein analytisches Denken geschärft und mir einen weiteren Weg gegeben, Ideen zum Leben zu erwecken.')}</p>
      <div>
        <p>{tr(
          'Today, I can question technical assumptions, work closely with engineers and build tools myself. I developed a content studio that lets anyone on my team generate branded assets and content on demand, turning brand guidelines into something people can actually use.',
          'Heute kann ich technische Annahmen hinterfragen, eng mit Engineers zusammenarbeiten und selbst Tools bauen. Ich habe ein Content-Studio entwickelt, mit dem jede und jeder im Team markenkonforme Assets und Inhalte auf Abruf erstellen kann — Brand Guidelines werden so zu etwas, das Menschen wirklich nutzen.')}</p>
        <p>{tr(
          'I also built a marketing platform that connects our big ideas, goals, campaigns and ideal customer profiles with performance metrics and audience insights. It gives the team a shared view of what we’re trying to achieve, what’s working and what we’re learning, helping us make better decisions about where to focus next.',
          'Außerdem habe ich eine Marketing-Plattform gebaut, die unsere großen Ideen, Ziele, Kampagnen und Ideal Customer Profiles mit Performance-Metriken und Audience-Insights verbindet. Sie gibt dem Team einen gemeinsamen Blick darauf, was wir erreichen wollen, was funktioniert und was wir lernen — und hilft uns, besser zu entscheiden, worauf wir uns als Nächstes konzentrieren.')}</p>
        <p>{tr(
          'At Scholé AI, I bring these disciplines together in a broad marketing role. I’ve led rebranding, developed positioning and integrated campaigns, and planned advertising budgets. My work connects landing pages, email automation and marketing funnels with sales decks and pitch narratives, giving each stage of the customer journey a clear purpose.',
          'Bei Scholé AI bringe ich diese Disziplinen in einer breiten Marketingrolle zusammen. Ich habe das Rebranding geleitet, Positionierung und integrierte Kampagnen entwickelt und Werbebudgets geplant. Meine Arbeit verbindet Landingpages, E-Mail-Automatisierung und Marketing-Funnels mit Sales-Decks und Pitch-Narrativen — jede Stufe der Customer Journey bekommt einen klaren Zweck.')}</p>
        <p>{tr(
          <>I led three product launches in five months; two took <strong>#1 Product of the Day</strong> on Product Hunt, including Scholé’s debut on 2 May 2026, ranking ahead of Microsoft Copilot Health, YouTube TV Custom Multiview and Cloud Computer by Manus.</>,
          <>Ich habe in fünf Monaten drei Produkt-Launches geleitet; zwei davon wurden <strong>#1 Product of the Day</strong> auf Product Hunt, darunter Scholés Debüt am 2. Mai 2026, vor Microsoft Copilot Health, YouTube TV Custom Multiview und Cloud Computer von Manus.</>)}</p>
        <p>{tr(
          'Working directly with founders, product and engineering, I also help improve onboarding and the platform experience, using feedback and performance data to guide decisions. I’ve directed creative execution, designed event booths and represented the company at industry events.',
          'In direkter Zusammenarbeit mit Foundern, Produkt und Engineering helfe ich außerdem, Onboarding und Plattform-Erlebnis zu verbessern — auf Basis von Feedback und Performance-Daten. Ich habe die kreative Umsetzung geleitet, Messestände gestaltet und das Unternehmen auf Branchen-Events vertreten.')}</p>
        <p>{tr(
          'I bring the experience to set direction and the practical understanding to deliver it. I connect positioning, people, budgets and execution, taking responsibility for the decisions that shape the work and using results to decide what comes next.',
          'Ich bringe die Erfahrung mit, Richtung vorzugeben, und das praktische Verständnis, sie umzusetzen. Ich verbinde Positionierung, Menschen, Budgets und Umsetzung — übernehme Verantwortung für die Entscheidungen, die die Arbeit prägen, und nutze Ergebnisse, um zu entscheiden, was als Nächstes kommt.')}</p>
        <p><strong>{tr(
          'Based in Switzerland.',
          'Wohnhaft in der Schweiz.')}</strong></p>
      </div>
    </section>
    <div className="case-polaroids about-polaroids">
      {[
        // pinned in three rows — 4 / 4 / 3
        [
          ['04', 'still slightly excited by mountains', 'Berge begeistern mich immer noch', 'rotate(-2.6deg) translateY(4px)'],
          ['12', 'shot while shooting', 'fotografiert beim Fotografieren', 'rotate(-1.8deg) translateY(-3px)'],
          ['08', 'morning meditation', 'Morgenmeditation', 'rotate(-0.9deg) translateY(12px)'],
          ['02', 'hey, what is out there?', 'hey, was ist da draußen?', 'rotate(2.7deg) translateY(-4px)'],
        ],
        [
          ['14', 'Chamonix mornings', 'Chamonix-Morgen', 'rotate(3.6deg) translateY(3px)'],
          ['15', 'landed it this time', 'diesmal gestanden', 'rotate(-2.3deg) translateY(7px)'],
          ['17', 'board meeting', 'Board-Meeting', 'rotate(-2.1deg) translateY(6px)'],
          ['19', 'is it a bird', 'ist es ein Vogel', 'rotate(2.8deg) translateY(-8px)'],
        ],
        [
          ['16', 'hello', 'hallo', 'rotate(-1.2deg) translateY(9px)'],
          ['21', 'bowl for lunch', 'Bowl zum Lunch', 'rotate(3.2deg) translateY(-4px)'],
          ['18', 'whatever it takes', 'koste es, was es wolle', 'rotate(-3deg) translateY(5px)'],
        ],
      ].map((row, ri) => <React.Fragment key={ri}>
        {ri > 0 && <span className="polaroid-break" aria-hidden="true" />}
        {row.map(([n, caption, captionDe, tilt]) => <figure className="polaroid" key={n} style={{ transform: tilt }}>
          <img src={asset(`/media/about-life-${n}.webp`)} alt={tr(caption, captionDe)} loading="lazy" />
          <figcaption>{tr(caption, captionDe)}</figcaption>
        </figure>)}
      </React.Fragment>)}
    </div>
    <section className="contact"><a href="mailto:whatevacreates@gmail.com" onClick={() => track('contact_clicked', { method: 'email', from: 'about-banner' })}><HoloMesh /><span className="contact-ink">{tr('Let’s make something that works.', 'Lass uns etwas machen, das funktioniert.')} <ArrowUpRight /></span></a><div><a href="tel:+41782154258" onClick={() => track('contact_clicked', { method: 'phone', from: 'about' })}>+41 78 215 42 58</a><a href="mailto:whatevacreates@gmail.com" onClick={() => track('contact_clicked', { method: 'email', from: 'about' })}>whatevacreates@gmail.com</a></div></section>
  </main>;
}

function Footer() {
  const tr = useT();
  // the footer is skin too: the same hair as the top of the page, clear of the words
  return <Goosebumps as="footer" className="foot">
    <div className="foot-grid grid">
      <span data-keep-clear>© {new Date().getFullYear()} Eva Przybyla</span>
      <a data-keep-clear href="mailto:whatevacreates@gmail.com" onClick={() => track('contact_clicked', { method: 'email', from: 'footer' })}>{tr('Let’s talk', 'Lass uns reden')}</a>
    </div>
  </Goosebumps>;
}

// the Swiss grid, made visible: press G to toggle the 12 columns over the page
function GridOverlay() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const key = (e) => {
      if (e.key.toLowerCase() !== 'g' || e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
      setOn((v) => !v);
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);
  return on && <div className="grid-overlay grid" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <span key={i} />)}</div>;
}

function App() {
  const [route, setRoute] = useState(() => location.hash.slice(1) || 'work');
  const [lang, setLangState] = useState(getLang);
  const setLang = (next) => { setLangState(next); saveLang(next); document.documentElement.lang = next; };
  useEffect(() => {
    document.documentElement.lang = lang;
    const update = () => setRoute(location.hash.slice(1) || 'work');
    addEventListener('hashchange', update); return () => removeEventListener('hashchange', update);
  }, []);
  const navigate = (page) => { location.hash = page; scrollTo(0, 0); };
  const project = route.startsWith('project/') ? data.projects.find((item) => item.slug === route.split('/')[1]) : null;
  const post = route.startsWith('blog/') ? posts.find((item) => item.slug === route.split('/')[1]) : null;
  const page = project ? 'work' : post ? 'blog' : route;
  return <LangContext.Provider value={lang}><Header page={page} navigate={navigate} lang={lang} setLang={setLang} />{project ? <Project project={project} close={() => navigate('work')} /> : post ? <BlogPost post={post} close={() => navigate('blog')} /> : route === 'photography' ? <Photography /> : route === 'blog' ? <Blog openPost={(slug) => navigate(`blog/${slug}`)} /> : route === 'illustration' ? <Illustration /> : route === 'about' ? <About /> : <Work openProject={(slug) => navigate(`project/${slug}`)} />}<Footer /><GridOverlay /></LangContext.Provider>;
}

createRoot(document.getElementById('root')).render(<App />);
