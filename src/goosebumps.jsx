import { useEffect, useRef } from 'react';

// Goosebumps: an even, graphic field of identical short black hairs lying at
// one shared angle on the "skin". Where the cursor (or a finger) passes, the
// hairs stand straight up and flush from black into electric colour,
// then slowly settle back down, black again. Colour only ever comes from touch.

const REST = -0.32;         // lying down: one shared, shallow rise to the right (radians)
const UP = -Math.PI / 2;    // standing straight up
const LEN = 20;             // hair length (px)
const WEIGHT = 1;           // hair thickness (px): the same lying or standing
const DX = 20, DY = 20;     // grid spacing (px); every other row shifts by half
const RADIUS = 200;         // how far from the pointer hairs react (px)
const RISE = 0.22;          // how fast hairs stand up (per frame, 0–1)
const FALL = 0.015;         // how slowly they lie back down

// the flush: an electric palette, only ever on standing hairs.
// Around the touch, rings: acid chartreuse at the heart, then aqua, cobalt,
// ultraviolet. Hairs left in the trail fade out through FIELD, a gradient that
// slowly turns and leans toward the pointer.
const RINGS = ['#c4f500', '#00e0c6', '#2f4bff', '#8a2bff'];
const FIELD = ['#2f4bff', '#8a2bff', '#ff2e9a', '#00e0c6'];
const SPIN = 0.04;          // how fast the field gradient turns (turns per second)
const HOT_SIZE = 0.9;       // the rings' reach, as a share of RADIUS
const COLOR_AT = 2.2;       // how soon a rising hair turns full colour (higher = sooner)
const DRIFT = 0.12;         // how far the whole gradient leans toward the pointer (share of width)
const FOLLOW = 0.08;        // how lazily the glow trails the pointer (per frame)

// a strict staggered grid, centred in the panel, with a clear margin around
// the words that live on the skin
function grow(w, h, keepOut) {
  const hairs = [];
  const cols = Math.floor((w - DX) / DX), rows = Math.floor((h - DY) / DY);
  const x0 = (w - cols * DX) / 2, y0 = (h - rows * DY) / 2;
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols - (j % 2); i++) {
      const x = x0 + i * DX + (j % 2) * DX / 2, y = y0 + j * DY;
      if (keepOut.some((r) => x > r.left - 16 && x < r.right + 16 && y > r.top - 10 && y < r.bottom + 10)) continue;
      hairs.push({ x, y, lift: 0 });
    }
  }
  return hairs;
}

const alpha = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');

// `as` and `className` let another panel grow the same skin (the footer does)
export default function Goosebumps({ children, as: Tag = 'section', className = '' }) {
  const wrap = useRef();
  const canvas = useRef();

  useEffect(() => {
    const el = wrap.current, cv = canvas.current, ctx = cv.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let hairs = [], w = 0, h = 0, raf = 0, visible = true;
    // the hair is drawn in the page's ink (white ink on black paper)
    let ink = getComputedStyle(el).color;
    const pointer = { x: -9999, y: -9999, on: false };
    // the glow: where it is, and how strongly it shows (fades with the pointer)
    const glow = { x: 0, y: 0, power: 0 };
    // the gradient's lean toward the pointer, eased
    const lean = { x: 0, y: 0 };
    const start = performance.now();

    const layout = () => {
      const r = el.getBoundingClientRect();
      w = r.width; h = r.height;
      ink = getComputedStyle(el).color;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = w * dpr; cv.height = h * dpr;
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // keep the hair off the words that live on the skin: the words
      // themselves, not their box (a grid item's box runs on across its
      // whole field, and the hair would be missing right of the words)
      const range = document.createRange();
      const keepOut = [...el.querySelectorAll('[data-keep-clear]')].map((n) => {
        range.selectNodeContents(n);
        const b = range.getBoundingClientRect();
        return { left: b.left - r.left, right: b.right - r.left, top: b.top - r.top, bottom: b.bottom - r.top };
      });
      const old = hairs;
      hairs = grow(w, h, keepOut);
      if (!old.length) { glow.x = w * 0.5; glow.y = h * 0.5; }
      draw(still ? 0 : (performance.now() - start) / 1000);
    };

    // the colour layer lives on its own canvas, so it can be laid over the
    // black hair: a rising hair fades from black into colour as it stands
    const off = document.createElement('canvas'), octx = off.getContext('2d');
    const sizeOff = () => { off.width = cv.width; off.height = cv.height; octx.setTransform(ctx.getTransform()); };

    // hairs are stroked in batches by how far they've risen, so a rising
    // hair thickens (and colours) smoothly
    const STEPS = 8;
    const stroke = (c, s) => {
      c.lineWidth = WEIGHT;
      c.beginPath();
      let any = false;
      for (const p of hairs) {
        if (Math.round(p.lift * STEPS) !== s) continue;
        const a = REST + (UP - REST) * p.lift;
        const cx = Math.cos(a) * LEN / 2, cy = Math.sin(a) * LEN / 2;
        c.moveTo(p.x - cx, p.y - cy);
        c.lineTo(p.x + cx, p.y + cy);
        any = true;
      }
      if (any) c.stroke();
      return any;
    };

    const draw = (t) => {
      // 1. the lying hairs, in black. Standing hairs are never drawn in
      //    black underneath their colour, so no black edge shows around them
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = ink;
      ctx.lineCap = 'butt';
      stroke(ctx, 0);

      // 2. the standing hairs, opaque, on the colour layer
      if (off.width !== cv.width || off.height !== cv.height) sizeOff();
      octx.globalCompositeOperation = 'source-over';
      octx.clearRect(0, 0, w, h);
      octx.strokeStyle = '#000';
      octx.lineCap = 'butt';
      let any = false;
      for (let s = 1; s <= STEPS; s++) any = stroke(octx, s) || any;
      if (!any) return;

      // 3. paint the colour onto those hairs only, then lay them over
      octx.globalCompositeOperation = 'source-atop';
      const turn = t * SPIN * 6.283, cx = w / 2 + lean.x, cy = h / 2 + lean.y, reach = Math.hypot(w, h) / 2;
      const field = octx.createLinearGradient(cx - Math.cos(turn) * reach, cy - Math.sin(turn) * reach, cx + Math.cos(turn) * reach, cy + Math.sin(turn) * reach);
      FIELD.forEach((c, i) => field.addColorStop(i / (FIELD.length - 1), c));
      octx.fillStyle = field;
      octx.fillRect(0, 0, w, h);
      if (glow.power > 0.01) {
        const R = RADIUS * HOT_SIZE;
        const g = octx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, R);
        RINGS.forEach((c, i) => g.addColorStop(i / RINGS.length, alpha(c, glow.power)));
        g.addColorStop(1, alpha(RINGS[RINGS.length - 1], 0));
        octx.fillStyle = g;
        octx.fillRect(0, 0, w, h);
      }
      octx.globalCompositeOperation = 'source-over';
      ctx.drawImage(off, 0, 0, w, h);

      // 4. a hair only just rising is still mostly ink: tint it on top of
      //    its own colour (same line, same width), full colour by halfway up
      ctx.strokeStyle = ink;
      for (let s = 1; s <= STEPS; s++) {
        const dark = 1 - Math.min(1, (s / STEPS) * COLOR_AT);
        if (dark <= 0) break;
        ctx.globalAlpha = dark;
        stroke(ctx, s);
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now) => {
      for (const p of hairs) {
        let target = 0;
        if (pointer.on) {
          const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
          if (d < RADIUS) { const k = 1 - d / RADIUS; target = k * k * (3 - 2 * k); }
        }
        const k = target > p.lift ? RISE : FALL;
        const next = p.lift + (target - p.lift) * k;
        p.lift = Math.abs(next - target) < 0.002 ? target : next;
      }
      if (pointer.on) {
        glow.x += (pointer.x - glow.x) * FOLLOW;
        glow.y += (pointer.y - glow.y) * FOLLOW;
      }
      // the glow fades as slowly as the hair settles
      glow.power += ((pointer.on ? 1 : 0) - glow.power) * (pointer.on ? 0.06 : FALL * 1.5);
      const tx = pointer.on ? (pointer.x / w - 0.5) * DRIFT * w : 0;
      const ty = pointer.on ? (pointer.y / h - 0.5) * DRIFT * h : 0;
      lean.x += (tx - lean.x) * 0.03; lean.y += (ty - lean.y) * 0.03;
      draw((now - start) / 1000);
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    // the colours always drift, so the loop runs while the skin is on screen
    const wake = () => { if (!raf && !still && visible) raf = requestAnimationFrame(tick); };

    const move = (e) => {
      const r = el.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
      if (!pointer.on && glow.power < 0.05) { glow.x = pointer.x; glow.y = pointer.y; }
      pointer.on = true;
      wake();
    };
    const leave = () => { pointer.on = false; };
    const up = (e) => { if (e.pointerType !== 'mouse') leave(); };

    layout();
    const ro = new ResizeObserver(() => layout());
    ro.observe(el);
    // the words change size too (the language switch): the hair clears them again
    el.querySelectorAll('[data-keep-clear]').forEach((n) => ro.observe(n));
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !document.hidden;
      if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; }
    });
    io.observe(el);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerdown', move);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointerup', up);
    document.fonts?.ready.then(layout);
    wake();
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerdown', move);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerup', up);
    };
  }, []);

  return <Tag className={`skin ${className}`.trim()} ref={wrap}>
    <canvas ref={canvas} aria-hidden="true" />
    {children}
  </Tag>;
}
