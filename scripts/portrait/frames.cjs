// Builds public/media/eva-frames.webp from the windy-hair GIF:
//   1. crops every frame to the silhouette they share
//   2. smooths the GIF's one-bit edge
//   3. stacks the frames in one tall strip (one webp, one request)
// and prints, per frame, where her irises sit (GIF px, found by fitting a dark
// disc below the lash line): src/portrait.jsx groups the frames by it (GAZE).
// usage: node scripts/portrait/frames.cjs path/to/portrait.gif
const sharp = require('sharp');
const path = require('path');

const SRC = process.argv[2];
const OUT = path.join(__dirname, '../../public/media/eva-frames.webp');
// each eye: the span searched for the iris, its height, and the lash line
const EYES = [[134, 152, 159.5, 157], [200, 218, 153.5, 150]];
const R = 4.5;

(async () => {
  const meta = await sharp(SRC, { animated: true }).metadata();
  const W = meta.width, H = meta.pageHeight, n = meta.pages;
  const frames = [];
  for (let i = 0; i < n; i++) frames.push(await sharp(SRC, { page: i }).ensureAlpha().raw().toBuffer());

  // the silhouette all frames share, plus a pixel of air
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (const f of frames) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (f[(y * W + x) * 4 + 3] > 8) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;

  // where each iris sits: the darkest disc below the lash line
  const lum = (f, x, y) => { const k = (y * W + x) * 4; return (f[k] + f[k + 1] + f[k + 2]) / 3; };
  const gaze = frames.map((f) => EYES.map(([xs, xe, cy, top]) => {
    let best = xs, low = Infinity;
    for (let cx = xs; cx <= xe; cx += 0.25) {
      let s = 0, n = 0;
      for (let y = Math.ceil(cy - R); y <= cy + R; y++) for (let x = Math.ceil(cx - R); x <= cx + R; x++)
        if (y >= top && (x - cx) ** 2 + (y - cy) ** 2 <= R * R) { s += lum(f, x, y); n++; }
      if (s / n < low) { low = s / n; best = cx; }
    }
    return best;
  }));

  const tiles = [];
  for (let i = 0; i < n; i++) {
    const cut = sharp(frames[i], { raw: { width: W, height: H, channels: 4 } }).extract({ left: x0, top: y0, width: cw, height: ch });
    const rgb = await cut.clone().removeAlpha().raw().toBuffer();
    const alpha = await cut.clone().extractChannel(3).blur(0.7).raw().toBuffer();
    const tile = await sharp(rgb, { raw: { width: cw, height: ch, channels: 3 } })
      .joinChannel(alpha, { raw: { width: cw, height: ch, channels: 1 } }).png().toBuffer();
    tiles.push({ input: tile, left: 0, top: i * ch });
  }
  await sharp({ create: { width: cw, height: ch * n, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(tiles).webp({ quality: 88, alphaQuality: 100 }).toFile(OUT);
  console.log(JSON.stringify({ frame: [cw, ch], frames: n, crop: [x0, y0], gaze }));
})();
