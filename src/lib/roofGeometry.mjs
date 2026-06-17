// Pure geometry helpers for the roofline editor. No React/DOM imports so they
// can be unit-tested with node:test. Points are in normalized image space
// (x, y each 0..1) until mapped to canvas pixels for drawing/hit-testing.

// object-fit: cover maps an iW x iH image into a cW x cH box by scaling to
// fill and centering the overflow. Returns the rendered size and offset.
export function coverTransform(iW, iH, cW, cH) {
  const ir = iW / iH;
  const cr = cW / cH;
  let rendW, rendH, offX, offY;
  if (ir > cr) {
    rendH = cH;
    rendW = rendH * ir;
    offX = (cW - rendW) / 2;
    offY = 0;
  } else {
    rendW = cW;
    rendH = rendW / ir;
    offX = 0;
    offY = (cH - rendH) / 2;
  }
  return { rendW, rendH, offX, offY };
}

// normalized image point -> canvas pixel
export function normToCanvas(nx, ny, iW, iH, cW, cH) {
  const { rendW, rendH, offX, offY } = coverTransform(iW, iH, cW, cH);
  return { x: nx * rendW + offX, y: ny * rendH + offY };
}

// canvas pixel -> normalized image point (inverse of normToCanvas)
export function canvasToNorm(px, py, iW, iH, cW, cH) {
  const { rendW, rendH, offX, offY } = coverTransform(iW, iH, cW, cH);
  return { x: (px - offX) / rendW, y: (py - offY) / rendH };
}

// Evenly downsample a dense polyline to ~targetCount draggable control points.
export function simplifyPoints(points, targetCount = 12) {
  if (points.length <= targetCount) return points.slice();
  const out = [];
  const step = (points.length - 1) / (targetCount - 1);
  for (let i = 0; i < targetCount; i++) out.push(points[Math.round(i * step)]);
  return out;
}

function distToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1e-9;
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = a.x + t * dx;
  const cy = a.y + t * dy;
  return Math.hypot(p.x - cx, p.y - cy);
}

// Index at which to insert p so it lands on the nearest existing segment.
// Endpoints extend to the open ends so taps past either end append/prepend.
export function nearestInsertIndex(points, p) {
  if (points.length < 2) return points.length;
  let best = points.length;
  let bestD = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const d = distToSegment(p, points[i], points[i + 1]);
    if (d < bestD) {
      bestD = d;
      best = i + 1;
    }
  }
  return best;
}
