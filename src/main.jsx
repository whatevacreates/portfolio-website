import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Earth, Heart, Menu, MessageSquareText, PartyPopper, Play, Repeat2, Send, ThumbsUp, X } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Goosebumps from './goosebumps.jsx';
import { CubeRow, CubeTurn } from './cube.jsx';
import Portrait from './portrait.jsx';
import Pointer from './pointer.jsx';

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
  // Photography and Illustration are hidden for now; their pages still
  // answer at #photography and #illustration
  ['blog', 'Blog', 'Blog'],
  ['about', 'About', 'Über mich']
];

function Header({ page, navigate, setLang }) {
  const tr = useT(), lang = useContext(LangContext);
  return <header className="topbar grid">
    <button className="topbar-name" onClick={() => navigate('work')} aria-label={tr('Go home', 'Zur Startseite')}>Eva Przybyla</button>
    <div className="topbar-nav" role="navigation" aria-label={tr('Pages', 'Seiten')}>
      {nav.map(([key, en, de]) => <button key={key} className={page === key ? 'active' : ''} onClick={() => navigate(key)}>{tr(en, de)}</button>)}
      {/* the other language, by its short name */}
      <button className="topbar-lang" lang={lang === 'de' ? 'en' : 'de'} onClick={() => setLang?.(lang === 'de' ? 'en' : 'de')}
        aria-label={lang === 'de' ? 'Switch to English' : 'Auf Deutsch lesen'}>{lang === 'de' ? 'EN' : 'DE'}</button>
    </div>
  </header>;
}

// Selected work, in this order: [slug, client, project line, discipline,
// the peek: the visual or film that shows on the row's sides, an image
// optionally per language (srcDe), then the line and discipline in German,
// and optionally a few words under the client's name that say who they are
// ({ note: [en, de] })]
const selected = [
  ['team-nl', 'TeamNL', 'Turning a nation into a team.', 'Brand strategy, integrated campaign', { film: '/media/team-nl-film-loop.mp4', poster: '/media/team-nl-film-loop.jpg' }, 'Aus einer Nation ein Team machen.', 'Markenstrategie, integrierte Kampagne', { note: ['Dutch National Team', 'Niederländisches Nationalteam'] }],
  ['schole-ai', 'Scholé AI', 'Making learning everyone’s business.', 'Brand positioning, growth marketing', { film: '/media/schole-ai-128-hands-dirty-side.mp4', poster: '/media/schole-ai-128-hands-dirty-side.jpg', depth: 2 }, 'Lernen zur Sache aller machen.', 'Markenpositionierung, Growth-Marketing', { note: ['Berkeley / EPFL tech startup', 'Tech-Startup aus Berkeley / EPFL'] }],
  ['new-page', 'Dobbi by Persil', 'Life’s too short for laundry.', 'Go-to-market strategy, service launch', { film: '/media/new-page-side-loop.mp4', poster: '/media/new-page-side-loop.jpg' }, 'Das Leben ist zu kurz für Wäsche.', 'Go-to-Market-Strategie, Service-Launch'],
  ['mcwalk', 'McDonald’s', 'Taking the drive out of Drive-Thru.', 'Brand activation, experiential marketing', { src: '/media/mcwalk-side-en.webp', srcDe: '/media/mcwalk-side-de.webp' }, 'Drive-Thru, ganz ohne Drive.', 'Markenaktivierung, Erlebnismarketing'],
  ['adidas-ub', 'adidas', 'Running beyond the forecast.', 'Product launch, art direction', { src: '/media/adidas-ub-02-screen-shot-2018-08-05-at-22-14-22.webp', focus: '50% 70%', depth: 2.5 }, 'Laufen, was auch immer der Wetterbericht sagt.', 'Produkt-Launch, Art Direction'],
  ['slime', 'Wall’s', 'Making gross delicious.', 'Global campaign, product marketing', { film: '/media/slime-side-loop.mp4', poster: '/media/slime-side-loop.jpg', depth: 2 }, 'Aus eklig wird lecker.', 'Globale Kampagne, Produktmarketing'],
  ['adidas-email', 'adidas', 'From inbox to obsession.', 'CRM, digital marketing', { src: '/media/adidas-email-07-hand-red-shoe.webp' }, 'Vom Posteingang zur Obsession.', 'CRM, Digitalmarketing'],
  ['reebok', 'Reebok', 'Go Elemental.', 'Digital campaign, creative concept', { src: '/media/reebok-02-header-rbk.webp', depth: 1785 / 1004 }, 'Go Elemental.', 'Digitale Kampagne, Kreativkonzept'],
  ['royal-canin-social-campaign-2', 'Royal Canin', 'Better habits. Healthier pets.', 'Consumer insights, brand strategy', { src: '/media/royal-canin-side.webp', depth: 0.713 }, 'Bessere Gewohnheiten. Gesündere Haustiere.', 'Consumer Insights, Markenstrategie'],
];

// four equal fields on the grid, one item each: the line, the client, and
// the two halves of the discipline ("Brand strategy, integrated campaign")
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const rowText = (line, client, discipline, under) => {
  const [first, second = ''] = discipline.split(/,\s*/);
  return <>
    <span className="row-line">{line}</span>
    <span className="row-client">{client}
      {under?.note && <span className="row-client-note">{under.note}</span>}
    </span>
    <span className="row-discipline">{cap(first)}</span>
    <span className="row-discipline">{cap(second)}</span>
  </>;
};

function Work({ openProject }) {
  const tr = useT();
  // a row's words in the reading language: [line, client, discipline, under]
  const words = ([, client, line, discipline, , lineDe, disciplineDe, under]) =>
    [tr(line, lineDe), client, tr(discipline, disciplineDe), under && { ...under, note: under.note && tr(...under.note) }];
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
          <h1 className="skin-line">{tr(<>I make people get<br />what you do.<br />And care.</>, <>Ich sorge dafür, dass Menschen verstehen,<br />was Sie tun.<br />Und es ihnen wichtig ist.</>)}</h1>
        </div>
      </div>
      <div className="skin-portrait grid"><Portrait /></div>
    </Goosebumps>
    <section className="work-list" aria-label={tr('Selected work', 'Ausgewählte Arbeiten')}>
      <ol>
        {selected.map((row, i) => {
          const [slug, , , , peek] = row, [line, client, discipline, under] = words(row);
          const media = { ...peek, src: peek.src && asset(tr(peek.src, peek.srcDe)), film: peek.film && asset(peek.film), poster: peek.poster && asset(peek.poster) };
          return <CubeRow key={slug} media={media} label={`${line} ${tr('Client', 'Kunde')}: ${client}${under?.note ? `, ${under.note}` : ''}`} onOpen={(from) => open(slug, i, from)}>
            {rowText(line, client, discipline, under)}
          </CubeRow>;
        })}
      </ol>
    </section>
    {turn && <CubeTurn
      from={turn.from}
      front={<div className="face-front">{rowText(...words(turning))}</div>}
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

// on a phone, a landscape film turns sideways and fills the screen. Called
// from the tap itself: browsers only allow full screen from a user's gesture.
// Android: full screen, then the screen locked to landscape. iPhone: its own
// full-screen player (it turns with the phone; Safari can't force the turn)
const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
function playFullscreen(video) {
  if (video.requestFullscreen) {
    video.requestFullscreen({ navigationUI: 'hide' })
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {});
    const leave = () => { if (!document.fullscreenElement) { screen.orientation?.unlock?.(); document.removeEventListener('fullscreenchange', leave); } };
    document.addEventListener('fullscreenchange', leave);
  } else if (video.webkitEnterFullscreen) {
    try { video.webkitEnterFullscreen(); } catch { /* not ready yet: it plays in place */ }
  }
}

// a self-hosted film behind the same poster-and-play facade as the YouTube embeds.
// The film waits under the poster (only its first bytes load), so the tap can
// start it and, on a phone, take it full screen in the same gesture; the native
// controls only appear once it plays
function FilmPlayer({ film, poster, title, fullscreenOnPhone }) {
  const tr = useT();
  const ref = useRef();
  const [playing, setPlaying] = useState(false);
  const start = () => {
    track('video_played', { video_id: film, title });
    setPlaying(true);
    ref.current.play().catch(() => {});
    if (fullscreenOnPhone && isPhone()) playFullscreen(ref.current);
  };
  return <figure className="case-video case-video-film">
    <video ref={ref} src={asset(film)} poster={poster ? asset(poster) : undefined} controls={playing} playsInline preload="metadata" />
    {!playing && <button className="video-facade" onClick={start} aria-label={`${tr('Play video', 'Video abspielen')}: ${title || film}`}>
      <img src={asset(poster)} alt="" loading="lazy" />
      <span className="video-play"><Play /></span>
    </button>}
  </figure>;
}

// a downloaded copy of the film plays from the site itself: no YouTube
// chrome, no ads, and a sharp poster instead of YouTube's thumbnail
function VideoEmbed({ video, eager }) {
  return video.film
    ? <FilmPlayer film={video.film} poster={video.poster} title={video.title} fullscreenOnPhone />
    : <YouTubeEmbed video={video} eager={eager} />;
}

function YouTubeEmbed({ video, eager }) {
  const tr = useT();
  const [playing, setPlaying] = useState(false);
  return <figure className="case-video">
    {playing
      ? <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&modestbranding=1`}
          title={video.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen loading="lazy" />
      : <button className="video-facade" onClick={() => { track('video_played', { video_id: video.id, title: video.title }); setPlaying(true); }} aria-label={`${tr('Play video', 'Video abspielen')}: ${video.title}`}>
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
function LinkedInPost({ post, tr, className = "", style }) {
  const [slide, setSlide] = useState(0);
  const onScroll = (e) => { const el = e.currentTarget; setSlide(Math.round(el.scrollLeft / (el.firstChild.offsetWidth + 6))); };
  const fmt = (n) => n.toLocaleString(tr('en-US', 'de-CH'));
  return <figure className={`li-post ${className}`.trim()} style={style}>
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
        {post.text.map((para, i) => <p key={i}>{para.split(/(\[[^\]]+\])/).map((bit, j) => bit.startsWith('[') ? <b key={j}>{bit.slice(1, -1)}</b> : bit)}{post.more && i === post.text.length - 1 && <span className="li-more"> {tr('…more', '…mehr')}</span>}</p>)}
      </div>
      <div className="li-slides-wrap">
        <div className="li-slides" onScroll={onScroll}>
          {post.slides.map((s, i) => <img key={s} src={asset(s)} alt={i === 0 ? tr(post.alt, post.altDe) : ''} loading="lazy" />)}
        </div>
        <span className="li-count">{slide + 1}/{post.slides.length}</span>
      </div>
      <div className="li-stats">
        <span className="li-reacts"><i className="li-r li-r-like"><ThumbsUp /></i><i className="li-r li-r-cele"><PartyPopper /></i><i className="li-r li-r-love"><Heart /></i>{fmt(post.reactions)}</span>
        <span>{fmt(post.comments)} {tr('comments', 'Kommentare')} · {fmt(post.reposts)} {tr('reposts', 'Reposts')}</span>
      </div>
      <div className="li-actions" aria-hidden="true">
        <span><ThumbsUp />{tr('Like', 'Gefällt mir')}</span><span><MessageSquareText />{tr('Comment', 'Kommentieren')}</span><span><Repeat2 />{tr('Repost', 'Reposten')}</span><span><Send />{tr('Send', 'Senden')}</span>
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
          {mail.qr && <div className="mail-qr"><img src={asset(mail.qr)} alt={tr('QR code', 'QR-Code')} /><span>{mail.qrLabel}</span></div>}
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

// the app's own line icons, drawn on a 24 grid
const SOC_ICON = {
  heart: 'M12 20.3s-7.6-4.5-9.3-9.3C1.6 7.8 3.6 4.5 6.9 4.5c2.2 0 3.7 1.3 5.1 3 1.4-1.7 2.9-3 5.1-3 3.3 0 5.3 3.3 4.2 6.5-1.7 4.8-9.3 9.3-9.3 9.3z',
  comment: 'M20.7 16.9A9 9 0 1 0 17 20.5L21.5 21.5z',
  repost: 'M4 11V9a3 3 0 0 1 3-3h12m-3-3 3 3-3 3M20 13v2a3 3 0 0 1-3 3H5m3 3-3-3 3-3',
  share: 'M21.5 2.5 10.6 13.4M21.5 2.5l-7 19-3.9-8.1-8.1-3.9z',
  save: 'M19 21l-7-5.6L5 21V3.5h14z',
  home: 'M3.5 10.2 12 3l8.5 7.2V21h-6v-6.5h-5V21h-6z',
  reels: 'M3.5 3.5h17v17h-17zM3.5 8.5h17M9 3.5l3 5M14.5 3.5l3 5M10.5 11.5v6l5-3z',
  search: 'M10.5 3.5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM15.5 15.5l5.5 5.5',
  like: 'M7 10v10H3.5V10zM7 19.5h9.6a2 2 0 0 0 2-1.6l1.3-6.3a2 2 0 0 0-2-2.4H13l.8-3.6c.3-1.4-.8-2.6-2.2-2.6L7 10',
  video: 'M3 5.5h18v13H3zM10 9v6l5-3z',
  friends: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6zM16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.3c2 .7 3.5 2.6 3.5 5.7',
  market: 'M4 9.5V20h16V9.5M3 4h18l1 5.5H2zM9.5 20v-6h5v6',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
  menu: 'M4 6.5h16M4 12h16M4 17.5h16',
};
const SocIcon = ({ name, fill }) => <svg viewBox="0 0 24 24" aria-hidden="true" className={fill ? 'soc-ico soc-ico-fill' : 'soc-ico'}><path d={SOC_ICON[name]} /></svg>;

function SocialSet({ set, tr }) {
  const fb = set.app === 'facebook';
  const alt = (n) => `${set.name || set.handle}, ${tr('social post', 'Social-Post')} ${n}`;
  // the posts beside the phone are the post on its screen: same size, tops level.
  // Where the post starts on the screen depends on the text above it, so measure it
  const fig = useRef(null);
  useLayoutEffect(() => {
    const f = fig.current; if (!f) return;
    const media = f.querySelector('.soc-media');
    const fit = () => {
      const a = media.getBoundingClientRect(), b = f.getBoundingClientRect();
      f.style.setProperty('--soc-w', `${a.width}px`);
      f.style.setProperty('--soc-top', `${a.top - b.top}px`);
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(f);
    media.addEventListener('load', fit);
    return () => { ro.disconnect(); media.removeEventListener('load', fit); };
  }, []);
  return <figure className={`case-social${fb ? ' case-social-fb' : ''}`} ref={fig}>
    <div className="soc-phone"><div className="ig-phone">
      <div className="soc-screen">
        <div className="soc-status"><b>9:41</b><span><i className="soc-bars" /><i className="soc-wifi" /><i className="soc-batt" /></span></div>
        <div className="soc-feed">
          <div className="soc-head">
            <img className="soc-avatar" src={asset(set.avatar)} alt="" />
            <div className="soc-who">
              <b>{fb ? set.name : set.handle}{fb && <i className="soc-verified" />}</b>
              <span>{fb ? <>{tr('Sponsored', 'Gesponsert')} · <i className="soc-globe" /></> : tr('Sponsored', 'Gesponsert')}</span>
            </div>
            <span className="soc-more">···</span>{fb && <span className="soc-close">✕</span>}
          </div>
          {fb && <p className="soc-text">{tr(set.caption, set.captionDe)}</p>}
          <img className="soc-media" src={asset(set.post)} alt={alt(1)} loading="lazy" width="1080" height="1080" />
          {fb
            ? <div className="soc-cta soc-cta-fb"><span><small>MESSENGER</small><b>{tr(set.cta, set.ctaDe)}</b></span><em>{tr('Send message', 'Nachricht senden')}</em></div>
            : <div className="soc-cta"><b>{tr(set.cta, set.ctaDe)}</b><span>›</span></div>}
          {fb
            ? <div className="soc-actions soc-actions-fb"><span><SocIcon name="like" />{tr('Like', 'Gefällt mir')}</span><span><SocIcon name="comment" />{tr('Comment', 'Kommentieren')}</span><span><SocIcon name="share" />{tr('Share', 'Teilen')}</span></div>
            : <div className="soc-actions"><SocIcon name="heart" /><SocIcon name="comment" /><SocIcon name="repost" /><SocIcon name="share" /><SocIcon name="save" /></div>}
          {!fb && <p className="soc-text"><b>{set.handle}</b> {tr(set.caption, set.captionDe)}</p>}
        </div>
        <div className="soc-nav" aria-hidden="true">{(fb ? ['home', 'video', 'friends', 'market', 'bell', 'menu'] : ['home', 'reels', 'share', 'search']).map((n, k) => <SocIcon key={n} name={n} fill={k === 0} />)}
          {!fb && <img className="soc-me" src={asset(set.avatar)} alt="" />}</div>
      </div>
      <img className="ig-frame" src={asset('/media/schole-ai-146-iphone-frame-clean.webp')} alt="" aria-hidden="true" draggable="false" />
    </div></div>
    <div className="soc-cards" style={{ "--soc-n": set.cards.length }}>
      {set.cards.map((c, k) => <img key={c} src={asset(c)} alt={alt(k + 2)} loading="lazy" width="1080" height="1080" />)}
    </div>
  </figure>;
}

// an arrow typed into the copy (ORDER → PICK-UP) is drawn as the site's triangle
const withPointers = (text) => typeof text === 'string' && text.includes('→')
  ? text.split('→').map((bit, k) => <React.Fragment key={k}>{k > 0 && <Pointer className="pointer-inline" />}{bit}</React.Fragment>)
  : text;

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
          <img src={asset(image)} alt={`${title}, ${tr('project image', 'Projektbild')}`} loading={counter < 3 ? 'eager' : 'lazy'} />
        </figure>)}
      </div>;
      if (block.solo) return <figure className="case-image case-image-solo" key={block.solo}>
        <img src={asset(block.solo)} alt={`${title}, ${tr('project image', 'Projektbild')}`} loading={counter < 3 ? 'eager' : 'lazy'}
          style={{ maxWidth: `${data.meta[block.solo]?.w ?? 900}px` }} />
      </figure>;
      return <figure className="case-image" key={block.full}>
        <img src={asset(block.full)} alt={`${title}, ${tr('project image', 'Projektbild')}`} loading={counter < 3 ? 'eager' : 'lazy'} />
      </figure>;
    })}</div>);
  };
  const place = (item, i) => {
    // an image may come in a version per language (imgDe), like the copy
    if (item.img && !item.width && !item.col) { run.push(tr(item.img, item.imgDe)); return; }
    flush();
    // { col }: placed on the page's 12 columns ("4 / span 6"), the picture
    // as wide as its columns, so its edges land on the field lines
    // { cutout }: a picture cut out of its background (transparent), so it
    // sits on the paper with a shadow under it and no frame round it
    if (item.img && item.col) out.push(<figure className={`case-image case-on-grid${item.cutout ? ' case-cutout' : ''}`} key={i} style={{ gridColumn: item.col }}>
      <img src={asset(tr(item.img, item.imgDe))} alt={`${title}, ${tr('project image', 'Projektbild')}`} loading="lazy" width={data.meta?.[item.img]?.w} height={data.meta?.[item.img]?.h} />
      {item.caption && <figcaption className="case-caption">{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    else if (item.linkedin) out.push(<LinkedInPost key={i} post={item.linkedin} tr={tr} />);
    // { cards }: printed cards (85 × 55 mm) lying loose on the paper, one per
    // field, each card on its own line (front and back side by side): the flat print, the board's edge, its grain, its shadow
    else if (item.cards) out.push(<figure className="case-print-cards" key={i}>
      <div className="print-cards">
        {item.cards.map((card) => <div className="print-card" key={card.img + card.alt}>
          <img src={asset(card.img)} alt={tr(card.alt, card.altDe)} loading="lazy" width="1095" height="708" />
        </div>)}
      </div>
      {item.caption && <figcaption className="case-caption">{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    // a fixed pair/trio of images on one row, held to a given width, outside the gallery flow
    else if (item.row) out.push(<figure className={`case-row-figure${item.col ? ' case-on-grid' : ''}`} key={i} style={{ maxWidth: item.width && !item.col ? `${item.width}px` : undefined, gridColumn: item.col }}>
      <div className={`case-row ${item.natural ? 'case-row-natural' : 'case-row-fixed'}${item.rounded ? ' case-row-rounded' : ''}`}
        style={{ gridTemplateColumns: `repeat(${item.row.length},1fr)` }}>
        {item.row.map((image) => <span className="case-image case-image-small" key={image}>
          <img src={asset(image)} alt={`${title}, ${tr('project image', 'Projektbild')}`} loading="lazy" width={data.meta?.[image]?.w} height={data.meta?.[image]?.h} />
        </span>)}
      </div>
      {item.caption && <figcaption className="case-caption">{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    // a single image held to a given width (e.g. the text column), outside the gallery flow
    else if (item.img) out.push(<figure className={item.rounded ? 'case-image case-image-solo case-image-rounded' : 'case-image case-image-solo'} key={i}>
      <img src={asset(item.img)} alt={`${title}, ${tr('project image', 'Projektbild')}`} loading="lazy" style={{ maxWidth: `${item.width}px` }} width={data.meta?.[item.img]?.w} height={data.meta?.[item.img]?.h} />
      {item.caption && <figcaption className="case-caption">{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    // the mark goes before text: a closing { mark, text } block is a divider, not a paragraph
    else if (item.mark) out.push(<div className={item.text ? 'case-divider case-divider-close' : 'case-divider'} key={i}><Constellation />{item.text && <p className="case-mark-text">{tr(item.text, item.textDe)}</p>}</div>);
    else if (item.text) out.push(<p className={item.style === 'italic' ? 'case-text case-text-italic' : 'case-text'} key={i}>{item.lead && <strong className={item.leadCenter ? 'case-lead case-lead-center' : 'case-lead'}>{tr(item.lead, item.leadDe)}</strong>}{withPointers(tr(item.text, item.textDe))}{item.link && <> <a className="case-text-link" href={item.link.href} target="_blank" rel="noreferrer" onClick={() => track('case_link_clicked', { url: item.link.href })}>{tr(item.link.label, item.link.labelDe)} <Pointer /></a></>}</p>);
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
    // { social }: a paid post as it runs today, live in the photographed iPhone
    // (the feed scrolled, so the app's top bar has slid away), and the rest of
    // the set beside it on the grid: Instagram, or Facebook with its Messenger button
    else if (item.social) out.push(<SocialSet key={i} set={item.social} tr={tr} />);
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
          <img className="ig-frame" src={asset('/media/schole-ai-146-iphone-frame-clean.webp')} alt="" aria-hidden="true" draggable="false" />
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
          <img className="ig-frame" src={asset('/media/schole-ai-146-iphone-frame-clean.webp')} alt="" aria-hidden="true" draggable="false" />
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
        <img className="ig-frame" src={asset('/media/schole-ai-146-iphone-frame-clean.webp')} alt="" aria-hidden="true" draggable="false" />
      </div>
      {item.caption && <figcaption>{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
    // a film, a still or a live page inside the monitor ({ frame: "monitor" });
    // the monitor is drawn in CSS (face, neck, foot) and .case-monitor-screen
    // is the glass inside its bezel
    else if ((item.film || item.img || item.embed) && item.frame === 'monitor') out.push(<figure className="case-monitor" key={i} style={item.width ? { maxWidth: `${item.width}px` } : undefined}>
      <div className="case-monitor-body">
        <div className="case-monitor-face" aria-hidden="true" />
        <div className="case-monitor-neck" aria-hidden="true" />
        <div className="case-monitor-foot" aria-hidden="true" />
        <div className="case-monitor-screen">
          {item.embed
            ? <MonitorEmbed item={item} tr={tr} />
            : item.film
              ? <video src={asset(item.film)} poster={item.poster ? asset(item.poster) : undefined} autoPlay muted loop playsInline preload="auto" />
              : <img src={asset(item.img)} alt={tr(item.alt, item.altDe)} loading="lazy" />}
        </div>
      </div>
      {(item.caption || item.href) && <figcaption>{item.caption && tr(item.caption, item.captionDe)}{item.caption && item.href && ' · '}{item.href && <a href={item.href} target="_blank" rel="noreferrer" onClick={() => track('case_link_clicked', { url: item.href })}>{tr('Open the page', 'Seite öffnen')} <Pointer /></a>}</figcaption>}
    </figure>);
    else if (item.film) out.push(<figure className={`case-film${item.rounded ? ' case-film-rounded' : ''}${item.serifCaption ? ' case-film-serif' : ''}`} key={i} style={item.width ? { maxWidth: `${item.width}px` } : undefined}>
      {item.loop
        ? <video src={asset(item.film)} poster={item.poster ? asset(item.poster) : undefined} autoPlay muted loop playsInline preload="auto" />
        : <video src={asset(item.film)} poster={item.poster ? asset(item.poster) : undefined} controls playsInline preload="metadata" />}
      {item.caption && <figcaption>{tr(item.caption, item.captionDe)}</figcaption>}
    </figure>);
  };
  story.forEach((item, i) => {
    const before = out.length;
    place(item, i);
    // { col } on any block: it takes those columns of the page's grid
    // ("4 / span 6"), as wide as they are, its own held width dropped
    const el = out[out.length - 1];
    if (item.col && out.length > before && !String(el.props.className).includes('case-on-grid'))
      out[out.length - 1] = React.cloneElement(el, { className: `${el.props.className ?? ''} case-on-grid`.trim(), style: { ...el.props.style, gridColumn: item.col, maxWidth: 'none' } });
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
      if (!arrived) gsap.from('.case-title > *, .case-head > *', { y: 30, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out' });
      gsap.utils.toArray('.case-image, .case-video, .polaroid')
        // after the cube turn, what's already on screen stays put
        .filter((item) => !arrived || item.getBoundingClientRect().top > innerHeight)
        .forEach((item) => gsap.from(item, { y: 55, opacity: 0, duration: .9, scrollTrigger: { trigger: item, start: 'top 90%', once: true },
          // once in place it keeps no transform: a transformed picture would be a layer of its own and its lines could cross its neighbours
          clearProps: 'transform,translate,rotate,scale,opacity' }));
    }, root);
    return () => ctx.revert();
  }, [project.slug]);
  // the running lines under the pictures (.lined in v2.css): each framed
  // picture's wrapper gets its picture's top and height, kept up to date as
  // pictures load and the page resizes
  useEffect(() => {
    const el = root.current; if (!el) return;
    const wraps = [...el.querySelectorAll('.case-image, .case-film, .case-video')]
      .filter((w) => !w.closest('.case-row, .ph-screen-side') && !w.classList.contains('case-cutout'));
    const measure = () => wraps.forEach((w) => {
      const media = w.querySelector(':scope > img, :scope > video, :scope > iframe, :scope > .video-facade');
      if (!media) return;
      w.classList.add('lined');
      w.style.setProperty('--mt', `${media.offsetTop}px`);
      w.style.setProperty('--mh', `${media.offsetHeight}px`);
    });
    const ro = new ResizeObserver(measure);
    wraps.forEach((w) => ro.observe(w));
    measure();
    return () => ro.disconnect();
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
  // the head row: like the case's row on the home page, the way back in
  // field 1 where the line was, then the client and the two disciplines
  const row = selected.find(([slug]) => slug === project.slug);
  const [first, second = ''] = row ? tr(row[3], row[6]).split(/,\s*/) : [];
  return <main className={`case case-${project.slug}`} ref={root}>
    <div className="case-head grid">
      <button className="case-back" onClick={close}><Pointer dir="left" /> {tr('All work', 'Alle Projekte')}</button>
      {row && <>
        <span className="row-client">{row[1]}{row[7]?.note && <span className="row-client-note">{tr(...row[7].note)}</span>}</span>
        <span>{cap(first)}</span>
        <span>{cap(second)}</span>
      </>}
    </div>
    <section className="case-title grid">
      {project.titleImage
        ? <h1 className="case-logo"><img src={asset(project.titleImage.replace(/\.svg$/, '-light.svg'))} alt={tr(project.title, project.titleDe)} /></h1>
        : <h1>{tr(project.title, project.titleDe)}</h1>}
      {tagline && <p className={`case-tagline${tagline.includes('\n') ? ' case-tagline--stacked' : ''}`}>{tr(tagline, taglineDe)}</p>}
      {[].concat(tr(description, descriptionDe) ?? []).map((para, i) => <p className="case-description" key={i}>{para}</p>)}
    </section>
    {project.opener && <div className="case-opener">{renderStory([project.opener], tr(project.title, project.titleDe), tr)}</div>}
    {project.clip && <figure className="case-clip">
      <em className="clip-note">{tr('before rebranding', 'vor dem Rebranding')}</em>
      <video src={asset(project.clip.src)} poster={asset(project.clip.poster)} autoPlay muted loop playsInline preload="metadata" />
    </figure>}
    {project.polaroids && !project.polaroidsAfter && polaroids}
    {project.award && <div className="case-award">
      <em>{tr(project.award.text, project.award.textDe)}</em>
      <img src={asset(project.award.badge)} alt="Product Hunt — #1 Product of the Day" />
    </div>}
    {story ? <div className="case-story">{renderStory(story, tr(project.title, project.titleDe), tr)}</div> : <>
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
          <img src={asset(image)} alt={`${project.title}, ${tr('project image', 'Projektbild')} ${b + i + 1}`} loading={lazy} />
        </figure>)}
      </div>;
      if (block.solo) return <figure className="case-image case-image-solo" key={block.solo}>
        <img src={asset(block.solo)} alt={`${project.title}, ${tr('project image', 'Projektbild')} ${b + 1}`} loading={lazy}
          style={{ maxWidth: `${data.meta[block.solo]?.w ?? 900}px` }} />
      </figure>;
      return <figure className="case-image" key={block.full}>
        <img src={asset(block.full)} alt={`${project.title}, ${tr('project image', 'Projektbild')} ${b + 1}`} loading={lazy} />
      </figure>;
    })}</div>
    </>}
    {project.polaroids && project.polaroidsAfter && polaroids}
    <div className="case-end grid"><button className="next-button" onClick={close}>{tr('All work', 'Alle Projekte')} <Pointer dir="left" /></button></div>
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
    <div className="photo-grid">{data.photography.map((photo, i) => <figure key={photo} className={i % 5 === 0 ? 'photo photo-wide' : 'photo'}><img src={asset(photo)} alt={`${tr('Eva Przybyla photography', 'Eva Przybyla, Fotografie')} ${i + 1}`} loading={i < 6 ? 'eager' : 'lazy'} onLoad={(e) => { const im = e.currentTarget; if (im.naturalWidth / im.naturalHeight < 1.2) im.parentElement.classList.add('photo-square'); }} /></figure>)}</div>
  </main>;
}

function Illustration() {
  const tr = useT();
  const images = [...new Set(data.projects.find((p) => p.slug === 'drawings-illustrations').images)];
  return <main className="editorial-page">
    <section className="page-title"><h1>{tr('Illustration', 'Illustration')}</h1></section>
    <div className="photo-grid">{images.map((src, i) => <figure key={src} className="photo"><img src={asset(src)} alt={`${tr('Eva Przybyla illustration', 'Eva Przybyla, Illustration')} ${i + 1}`} loading={i < 6 ? 'eager' : 'lazy'} /></figure>)}</div>
  </main>;
}

// About, built like the home page: the skin with who I am, then rows like the
// work list's (about, services, clients, recognition,
// contact). Each row is one module high with a rule under it, one item per
// field: its name in field 1, the content in fields 2 to 4, in the one text size

// what I do, in the words Swiss briefs for strategy, creative, design, art
// direction and marketing roles use: [name, the specifics, then in German]
const services = [
  ['Brand strategy', 'Audience insight, positioning, brand platforms and messaging.', 'Markenstrategie', 'Audience-Insights, Positionierung, Markenplattformen und Messaging.'],
  ['Brand identity and design', 'Visual identities, design systems, guidelines, packaging and print.', 'Markenidentität und Design', 'Visuelle Identitäten, Designsysteme, Guidelines, Packaging und Print.'],
  ['Art direction', 'Key visuals, photo and film shoots, motion, talent and locations.', 'Art Direction', 'Key Visuals, Foto- und Filmshootings, Motion, Talente und Locations.'],
  ['Integrated campaigns', 'One idea across film, social, OOH, CRM and retail, in every market.', 'Integrierte Kampagnen', 'Eine Idee über Film, Social, OOH, CRM und Retail, in jedem Markt.'],
  ['Go-to-market and growth', 'Product launches, landing pages, paid social, email and A/B tests.', 'Go-to-Market und Wachstum', 'Produkt-Launches, Landingpages, Paid Social, E-Mail und A/B-Tests.'],
  ['Creative leadership', 'Leading teams across countries, pitching ideas, building AI tools.', 'Kreative Führung', 'Teams über Länder hinweg führen, Ideen pitchen, KI-Tools bauen.'],
];
// three columns: global brands, Unilever and food, then the Netherlands and Poland.
// A name that changes in German is [en, de]
const clients = [
  ['adidas', 'Reebok', 'McDonald’s', 'KLM', 'Volvo', 'Mercedes-Benz', '3M', 'Unilever'],
  ['Wall’s', 'Magnum', 'Cornetto', 'KitKat', 'Knorr', 'Lipton', 'Tazo', 'The Vegetarian Butcher'],
  ['TeamNL', 'Flower Council of Holland', 'TNW', 'Dobbi by Persil', 'Scholé AI', 'Dr Irena Eris', 'Bakoma', 'Ibuprom', ['Ministry of Environment, Poland', 'Umweltministerium, Polen']],
];
// awards and recognition, most recent first: [title, title in German, who gave it]
const awards = [
  ['2× #1 Product of the Day', '2× #1 Product of the Day', 'Product Hunt', 'Product Hunt'],
  ['Global Silver Award', 'Global Silver Award', 'Unilever', 'Unilever'],
  ['Praised for strong art direction', 'Gelobt für starke Art Direction', 'Effie Netherlands and Adformatie', 'Effie Netherlands und Adformatie'],
  ['Shortlist, Young Creatives Print', 'Shortlist, Young Creatives Print', 'Cannes Lions Poland', 'Cannes Lions Polen'],
  ['Winner, Creative Talent Pitch', 'Gewinnerin, Creative Talent Pitch', 'TBWA Amsterdam', 'TBWA Amsterdam'],
  ['Winner, Future Living', 'Gewinnerin, Future Living', 'Siemens', 'Siemens'],
  ['Winner, design competition', 'Gewinnerin, Designwettbewerb', 'Burn and Heyah', 'Burn und Heyah'],
  ['1st place, 24 Hours Movie Competition', '1. Platz, 24 Hours Movie Competition', 'London, with my team', 'London, mit meinem Team'],
  ['Shortlist', 'Shortlist', 'Futuwawa Creative', 'Futuwawa Creative'],
  ['2nd place, advertising competition', '2. Platz, Werbewettbewerb', 'Focus magazine', 'Magazin Focus'],
];
function About() {
  const tr = useT();
  const section = (en, de, children, className = '') => <section className={`about-band grid ${className}`.trim()}>
    {en && <h2 className="about-label">{tr(en, de)}</h2>}
    {children}
  </section>;
  return <main className="about">
    <Goosebumps>
      <div className="skin-grid grid">
        <div className="skin-copy" data-keep-clear>
          <h1 className="skin-line">{tr(<>Hi, I’m Eva.<br />Brand, creative and marketing,<br />from strategy to launch.</>, <>Hi, ich bin Eva.<br />Marke, Kreation und Marketing,<br />von der Strategie bis zum Launch.</>)}</h1>
        </div>
      </div>
    </Goosebumps>

    <div className="about-list">
    {section('About', 'Über mich', <p className="about-intro">{tr(
      'I find the idea that makes people care about your brand, then shape it, direct it and build it. Once it’s out in the world, I watch how it performs and keep making it better. I’ve done this for global brands and for startups finding their voice. Off the clock, I’m in the mountains or on the water.',
        'Ich finde die Idee, die Menschen für Ihre Marke begeistert, und dann gestalte, inszeniere und baue ich sie. Sobald sie in der Welt ist, beobachte ich, wie sie wirkt, und mache sie immer besser. Das habe ich für globale Marken getan und für Startups, die ihre Stimme finden. Nach Feierabend bin ich in den Bergen oder auf dem Wasser.')}</p>)}


    {section('Services', 'Leistungen', <ul className="about-cols">
      {services.map(([name, line, nameDe, lineDe]) => <li key={name}>
        <strong>{tr(name, nameDe)}</strong>
        <span>{tr(line, lineDe)}</span>
      </li>)}
    </ul>)}

    {section('Clients', 'Kunden', clients.map((col) => <ul key={col[0]} className="about-col">{col.map((c) => <li key={[].concat(c)[0]}>{Array.isArray(c) ? tr(...c) : c}</li>)}</ul>), 'about-clients')}

    {section('Recognition', 'Auszeichnungen', <ul className="about-cols">
      {awards.map(([title, titleDe, by, byDe]) => <li key={title}>
        <strong>{tr(title, titleDe)}</strong>
        <span>{tr(by, byDe)}</span>
      </li>)}
    </ul>)}

    {section('Contact', 'Kontakt', <>
      <a className="about-col" href="mailto:whatevacreates@gmail.com" onClick={() => track('contact_clicked', { method: 'email', from: 'about' })}>whatevacreates@gmail.com</a>
      <a className="about-col" href="tel:+41782154258" onClick={() => track('contact_clicked', { method: 'phone', from: 'about' })}>+41 78 215 42 58</a>
      <span className="about-col about-dim">{tr('Basel, Switzerland', 'Basel, Schweiz')}</span>
    </>, 'about-contact')}
    </div>
  </main>;
}

function Footer() {
  const tr = useT();
  // the footer is skin too: the same hair as the top of the page, clear of the words
  return <Goosebumps as="footer" className="foot">
    <div className="foot-grid grid">
      <span data-keep-clear>© {new Date().getFullYear()} Eva Przybyla</span>
      <a data-keep-clear href="mailto:whatevacreates@gmail.com" onClick={() => track('contact_clicked', { method: 'email', from: 'footer' })}>{tr('Tell me what you do. I’ll make people care', 'Erzählen Sie mir, was Sie tun. Ich sorge dafür, dass es Menschen berührt')}<Pointer /></a>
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
