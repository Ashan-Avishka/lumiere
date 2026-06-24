import { test } from "node:test";
import assert from "node:assert/strict";
import {
  coverTransform,
  normToCanvas,
  canvasToNorm,
  simplifyPoints,
  nearestInsertIndex,
} from "./roofGeometry.mjs";

test("coverTransform: landscape image into square box overflows width, centered", () => {
  const { rendW, rendH, offX, offY } = coverTransform(2000, 1000, 600, 600);
  assert.equal(rendH, 600); // height fills
  assert.equal(rendW, 1200); // width overflows (2:1)
  assert.equal(offX, -300); // centered horizontally
  assert.equal(offY, 0);
});

test("coverTransform: portrait image into square box overflows height", () => {
  const { rendW, rendH, offX, offY } = coverTransform(1000, 2000, 600, 600);
  assert.equal(rendW, 600);
  assert.equal(rendH, 1200);
  assert.equal(offX, 0);
  assert.equal(offY, -300);
});

test("normToCanvas <-> canvasToNorm round-trip", () => {
  const iW = 1600, iH = 900, cW = 800, cH = 600;
  const pt = normToCanvas(0.5, 0.25, iW, iH, cW, cH);
  const back = canvasToNorm(pt.x, pt.y, iW, iH, cW, cH);
  assert.ok(Math.abs(back.x - 0.5) < 1e-9);
  assert.ok(Math.abs(back.y - 0.25) < 1e-9);
});

test("simplifyPoints: downsamples to target count, keeps endpoints", () => {
  const dense = Array.from({ length: 100 }, (_, i) => ({ x: i / 99, y: 0.3 }));
  const out = simplifyPoints(dense, 12);
  assert.equal(out.length, 12);
  assert.deepEqual(out[0], dense[0]);
  assert.deepEqual(out[out.length - 1], dense[dense.length - 1]);
});

test("simplifyPoints: returns copy when already small", () => {
  const few = [{ x: 0, y: 0 }, { x: 1, y: 1 }];
  const out = simplifyPoints(few, 12);
  assert.equal(out.length, 2);
  assert.notEqual(out, few); // copy, not same ref
});

test("nearestInsertIndex: inserts on the nearest segment", () => {
  const pts = [{ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 1, y: 0 }];
  // a point near the second segment (between index 1 and 2) inserts at index 2
  assert.equal(nearestInsertIndex(pts, { x: 0.75, y: 0.05 }), 2);
  // a point near the first segment inserts at index 1
  assert.equal(nearestInsertIndex(pts, { x: 0.25, y: 0.05 }), 1);
});
