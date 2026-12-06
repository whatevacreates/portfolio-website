import { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// Each work row is a 3D bar (a prism). Its front face is the text; its side
// faces carry the project's best visual, and its back repeats the front.
// The pointer on either half turns the bar slowly toward it, a peek at the
// image; kept there a while, the bar goes on round, slower, to the back. On a
// touch screen a finger pressed and held on the bar does the same. Clicking turns a box 90°
// so the case page, on its top face, comes round to fill the window.
//
// The faces turn in a gentle perspective (CSS 3D). The lines do not live on
// the faces, where perspective would thin and thicken them: they are drawn on
// a flat SVG layer on top, from the same projection maths the browser uses,
// so they follow the 3D shape exactly and always keep one weight.
// The motion is mechanical: one fixed angle, constant speed, no easing.

const PEEK = 64;            // the pointer on either half: first a peek at the image (degrees)
const HOLD = 1200;          // the pointer staying that long at the peek…
const ROUND = 180;          // …turns the bar on, right round to the back
const SPEED = 200;          // how fast it turns to the peek and back (degrees per second, constant)
const ROUND_SPEED = 110;    // and, slower still, on round to the back
const PRESS = 170;          // a finger held this long (ms) is a press that turns the bar, not a tap
const CENTRE = 0.03;        // a thin still band in the middle, so the bar can't flicker
const DEPTH = 4;            // the bar's depth, in row heights: how wide the peek is (a row's media.depth can change it)
const PERSPECTIVE = 2600;   // the rows' perspective (px): higher = flatter, subtler
const TURN_PERSPECTIVE = 2200; // the click turn's perspective (px)
const TURN_MS = 700;        // the click turn (linear)
const LINE = 1;             // every line, always (px): matches --line in v2.css

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
const RAD = Math.PI / 180;
// a horizontal line at rest lands exactly on a pixel row
const crisp = (v) => Math.round(v - LINE / 2) + LINE / 2;
const seg = (a, b) => `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`;

function Peek({ media }) {
  return media.film
    ? <video src={media.film} poster={media.poster} muted loop playsInline preload="auto" style={{ objectPosition: media.focus }} />
    : <img src={media.src} alt="" loading="lazy" style={{ objectPosition: media.focus }} />;
}

export function CubeRow({ children, media, onOpen, label }) {
  const row = useRef(), prism = useRef(), lines = useRef();

  useEffect(() => {
    const li = row.current, box = prism.current, path = lines.current;
    let target = 0, angle = 0, last = 0, raf = 0, playing = false, W = 0, h = 0, D = 0;
    let side = 0, speed = SPEED, hold = 0;   // which half the pointer is on (-1 right, 1 left)
    const videos = [...li.querySelectorAll('video')];

    const size = () => {
      W = li.offsetWidth; h = li.offsetHeight; D = Math.round(h * (media.depth ?? DEPTH));
      li.style.setProperty('--w', W + 'px');
      li.style.setProperty('--d', D + 'px');
      li.style.setProperty('--persp', PERSPECTIVE + 'px');
      paint();
    };

    // a point on the bar (x, y from its centre; z toward the viewer from its
    // centre) through the same transform and perspective as the CSS faces
    const project = (x, y, z) => {
      const t = angle * RAD;
      const xr = x * Math.cos(t) + z * Math.sin(t);
      const zr = -x * Math.sin(t) + z * Math.cos(t) - D / 2;
      const k = PERSPECTIVE / (PERSPECTIVE - zr);
      return [W / 2 + xr * k, h / 2 + y * k];
    };

    // the bar's four faces, each as its corners (signs of x, z) left to right
    // as seen from outside, and its outward normal (x, z)
    const FACES = [
      { c: [[-1, 1], [1, 1]], n: [0, 1] },      // front: the words
      { c: [[1, 1], [1, -1]], n: [1, 0] },      // right: the image
      { c: [[1, -1], [-1, -1]], n: [0, -1] },   // back: the words again
      { c: [[-1, -1], [-1, 1]], n: [-1, 0] },   // left: the image
    ];
    const paint = () => {
      box.style.transform = `translateZ(${-D / 2}px) rotateY(${angle}deg)`;
      // square on (front or back facing us): at rest
      const off = ((angle % 180) + 180) % 180;
      const turning = Math.min(off, 180 - off) > 0.3;
      li.classList.toggle('turning', turning);
      if (!turning) {
        // at rest: just the row's two rules, crisp on the pixel grid, both inside
        // the row (the bottom one on its last pixel, where the next row's top rule
        // lies too), so the last row's is not painted over by the footer
        path.setAttribute('d', `${seg([0, crisp(0)], [W, crisp(0)])}${seg([0, crisp(h - LINE)], [W, crisp(h - LINE)])}`);
        return;
      }
      const hx = W / 2, hy = h / 2, hz = D / 2, t = angle * RAD, cos = Math.cos(t), sin = Math.sin(t);
      // every face turned toward the viewer gets its outline: top, bottom and
      // both ends (an edge two faces share is drawn once)
      const edges = new Map();
      for (const f of FACES) {
        const cx = (f.c[0][0] + f.c[1][0]) / 2 * hx, cz = (f.c[0][1] + f.c[1][1]) / 2 * hz;
        const nx = f.n[0] * cos + f.n[1] * sin, nz = -f.n[0] * sin + f.n[1] * cos;
        const px = cx * cos + cz * sin, pz = -cx * sin + cz * cos - D / 2;
        if (nx * (0 - px) + nz * (PERSPECTIVE - pz) <= 0) continue;   // facing away
        const [a, b] = f.c.map(([x, z]) => [x * hx, z * hz]);
        const key = (p, y) => `${p[0]},${p[1]},${y}`;
        for (const [p, q] of [[[a, -hy], [b, -hy]], [[a, hy], [b, hy]], [[a, -hy], [a, hy]], [[b, -hy], [b, hy]]]) {
          const k = [key(...p), key(...q)].sort().join('|');
          if (!edges.has(k)) edges.set(k, seg(project(p[0][0], p[1], p[0][1]), project(q[0][0], q[1], q[0][1])));
        }
      }
      path.setAttribute('d', [...edges.values()].join(''));
    };

    const loop = (now) => {
      // constant speed, straight to the angle, dead stop: no easing, no bounce
      const step = speed * Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      angle = Math.abs(target - angle) <= step ? target : angle + Math.sign(target - angle) * step;
      paint();
      const open = Math.abs(Math.sin(angle * RAD)) > 0.1;   // an image face is showing
      if (open !== playing) { playing = open; videos.forEach((v) => open ? v.play().catch(() => {}) : v.pause()); }
      if (angle !== target) raf = requestAnimationFrame(loop);
      else {
        raf = 0; last = 0;
        // arrived at the peek with the pointer still there: after a while, go on round
        if (side && target === side * PEEK) hold = setTimeout(() => aim(side * ROUND, ROUND_SPEED), HOLD);
      }
    };
    const aim = (next, at = SPEED) => {
      clearTimeout(hold);
      target = next; speed = at;
      if (!raf) raf = requestAnimationFrame(loop);
    };

    // which half of the bar a point is on: 1 the left, -1 the right, 0 the still middle
    const sideAt = (x) => {
      const r = li.getBoundingClientRect();
      const t = (x - r.left) / r.width - 0.5;            // -0.5 left edge … 0.5 right edge
      return Math.abs(t) < CENTRE ? 0 : t < 0 ? 1 : -1;
    };
    const turnTo = (next) => { if (next === side) return; side = next; aim(side * PEEK); };

    // a mouse: hovering either half peeks, staying goes round, leaving turns back
    const move = (e) => { if (e.pointerType === 'mouse') turnTo(sideAt(e.clientX)); };
    const leave = (e) => { if (e.pointerType === 'mouse') { side = 0; aim(0); } };

    // a finger: a quick tap still opens the case and a swipe still scrolls; a
    // press held a moment turns the bar toward the half it is on, held on it
    // goes round, slid across turns the other way, and lifted turns back.
    // A press that turned the bar does not also open the case.
    let finger = null, press = 0, turned = false;
    const down = (e) => {
      if (e.pointerType === 'mouse' || still()) return;
      finger = e.pointerId; turned = false;
      const x = e.clientX;
      clearTimeout(press);
      press = setTimeout(() => { turned = true; turnTo(sideAt(x) || 1); }, PRESS);
    };
    const drag = (e) => { if (e.pointerId === finger && turned) turnTo(sideAt(e.clientX) || side); };
    const lift = (e) => {
      if (e.pointerId !== finger) return;
      finger = null; clearTimeout(press);
      if (turned) { side = 0; aim(0); }
    };
    const swallow = (e) => { if (turned) { e.preventDefault(); e.stopPropagation(); turned = false; } };
    const noMenu = (e) => { if (finger !== null || turned) e.preventDefault(); };

    size();
    const ro = new ResizeObserver(size);
    ro.observe(li);
    const on = [];
    const listen = (type, fn, opts) => { li.addEventListener(type, fn, opts); on.push([type, fn, opts]); };
    if (!still()) {
      if (canHover()) { listen('pointermove', move); listen('pointerleave', leave); }
      listen('pointerdown', down); listen('pointermove', drag);
      listen('pointerup', lift); listen('pointercancel', lift);
      listen('click', swallow, true); listen('contextmenu', noMenu);
    }
    return () => {
      cancelAnimationFrame(raf); clearTimeout(hold); clearTimeout(press); ro.disconnect();
      on.forEach(([type, fn, opts]) => li.removeEventListener(type, fn, opts));
    };
  }, []);

  // the whole row opens the case, whichever face is showing: the words, the
  // image on either side, the back, or the empty corners while it turns. The
  // buttons stay for the keyboard; their clicks come up to the row
  return <li className="cube-row" ref={row} onClick={() => onOpen(row.current)}>
    <div className="prism" ref={prism}>
      <button className="face face-front" aria-label={label}>
        {children}
      </button>
      <div className="face face-side face-right" aria-hidden="true"><Peek media={media} /></div>
      <div className="face face-side face-left" aria-hidden="true"><Peek media={media} /></div>
      {/* the back: the same words as the front, so the bar can turn right round */}
      <button className="face face-front face-back" tabIndex={-1} aria-hidden="true">
        {children}
      </button>
    </div>
    <svg className="lines" aria-hidden="true"><path ref={lines} /></svg>
  </li>;
}

// The click: a box whose front face is the row and whose top face is the case
// page. It tips back 90° about the row's top edge while that edge slides to
// the bottom of the window, so the top face ends filling the window exactly
// where the real page draws. Its outlines are drawn flat on top, like the rows.
export function CubeTurn({ from, front, page, onDone }) {
  const box = useRef(), lines = useRef();
  useLayoutEffect(() => {
    const r = from.getBoundingClientRect();
    const W = innerWidth, H = innerHeight, h = r.height, P = TURN_PERSPECTIVE;
    const el = box.current, path = lines.current;
    el.style.top = r.top + 'px';
    el.style.height = h + 'px';
    from.style.visibility = 'hidden';

    // a point on the box (x from its centre, y down from the hinge, z toward
    // the viewer) through rotateX(a), the slide, and the stage's perspective
    const project = (x, y, z, a, ty) => {
      const Y = y * Math.cos(a) - z * Math.sin(a), Z = y * Math.sin(a) + z * Math.cos(a);
      const k = P / (P - Z), sy = r.top + ty + Y;
      return [W / 2 + x * k, H / 2 + (sy - H / 2) * k];
    };
    const paint = (p) => {
      const a = -90 * p * RAD, ty = p * (H - r.top);
      el.style.transform = `translateY(${ty}px) rotateX(${-90 * p}deg)`;
      const hl = project(-W / 2, 0, 0, a, ty), hr = project(W / 2, 0, 0, a, ty);         // the hinge
      const bl = project(-W / 2, h, 0, a, ty), br = project(W / 2, h, 0, a, ty);         // the row's bottom edge
      const tl = project(-W / 2, 0, -H, a, ty), tr = project(W / 2, 0, -H, a, ty);       // the page's far edge
      const d = [seg(hl, hr)];
      if (bl[1] - hl[1] > 0.5) d.push(seg(bl, br), seg(hl, bl), seg(hr, br));          // the row, while it shows
      if (hl[1] - tl[1] > 0.5) d.push(seg(tl, tr), seg(tl, hl), seg(tr, hr));          // the page, while it shows
      path.setAttribute('d', d.join(''));
    };
    paint(0);
    if (still()) { onDone(); return; }
    let raf = 0;
    const t0 = performance.now();
    const loop = (now) => {
      const p = Math.min(1, (now - t0) / TURN_MS);   // linear
      paint(p);
      if (p < 1) raf = requestAnimationFrame(loop); else onDone();
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); from.style.visibility = ''; };
  }, []);

  return createPortal(<div className="cube-stage" aria-hidden="true" style={{ perspective: TURN_PERSPECTIVE + 'px' }}>
    <div className="cube-box" ref={box}>
      <div className="cube-face cube-front">{front}</div>
      <div className="cube-face cube-top" style={{ height: innerHeight, top: -innerHeight }}>{page}</div>
    </div>
    <svg className="lines" aria-hidden="true"><path ref={lines} /></svg>
  </div>, document.body);
}
