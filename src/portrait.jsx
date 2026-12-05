import { useEffect, useRef } from 'react';

// Eva, small, sitting on the bottom edge of the skin. Only the GIF's own
// frames are shown, as they are: nothing drawn over them, nothing blended.
// Her gaze differs a little from frame to frame, so the frames are grouped by
// where her irises sit (measured by scripts/portrait/frames.cjs). The cursor
// picks the group, from glancing furthest left to nearest to us, and the
// frames within it keep cycling at the GIF's pace, so the hair never stops.
// With no cursor yet (or on a phone) the GIF simply plays.

const W = 409, H = 414, FRAMES = 9;
const DELAY = 160;                 // ms per frame, as in the GIF
const GAZE = [[0, 6, 8], [1, 2, 3, 7], [4, 5]];   // furthest left → nearest us
const EYES_AT = [163, 152];        // between her eyes (frame px)
const SPAN = 240;                  // cursor distance (screen px) that steps the gaze

export default function Portrait() {
  const canvas = useRef();

  useEffect(() => {
    const cv = canvas.current, ctx = cv.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const strip = new Image();
    strip.src = `${import.meta.env.BASE_URL}media/eva-frames.webp`;
    let group = null, shown = -1, tick = 0, timer = 0, visible = true, loaded = false;

    const show = (f) => {
      if (f === shown || !loaded) return;
      shown = f; cv.dataset.frame = f;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(strip, 0, f * H, W, H, 0, 0, W, H);
    };
    const step = () => {
      const set = group === null ? null : GAZE[group];
      show(set ? set[tick % set.length] : tick % FRAMES);
      tick++;
    };
    const run = () => {
      clearInterval(timer); timer = 0;
      if (!loaded) return;
      step();
      if (!still && visible) timer = setInterval(step, DELAY);
    };

    const look = (e) => {
      const r = cv.getBoundingClientRect(), s = r.width / W;
      const dx = e.clientX - (r.left + EYES_AT[0] * s);
      const next = dx < -SPAN / 2 ? 0 : dx > SPAN / 2 ? 2 : 1;
      if (next !== group) { group = next; tick = 0; run(); }
    };

    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; run(); });
    io.observe(cv);
    strip.onload = () => { loaded = true; run(); };
    if (strip.complete && strip.naturalWidth) strip.onload();
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', look);
    return () => { removeEventListener('pointermove', look); clearInterval(timer); io.disconnect(); strip.onload = null; };
  }, []);

  return <canvas className="portrait" ref={canvas} width={W} height={H} role="img" aria-label="Eva Przybyla" />;
}
