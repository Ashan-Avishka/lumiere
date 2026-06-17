import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hexToColorName,
  brightnessPhrase,
  buildLightingPrompt,
  validateSimulateRequest,
  fitDimensions,
  MAX_IMAGE_BYTES,
} from "./lightingPrompt.mjs";

test("hexToColorName: warm near-white", () => {
  assert.equal(hexToColorName("#ffdd99"), "warm white");
});

test("hexToColorName: cool near-white", () => {
  assert.equal(hexToColorName("#e8f4ff"), "cool white");
});

test("hexToColorName: rgb() string pink", () => {
  assert.equal(hexToColorName("rgb(255,68,136)"), "pink");
});

test("hexToColorName: saturated cyan", () => {
  assert.equal(hexToColorName("#33ccff"), "cyan");
});

test("brightnessPhrase: low/mid/high", () => {
  assert.equal(brightnessPhrase(20), "subtle and soft");
  assert.equal(brightnessPhrase(60), "balanced and inviting");
  assert.equal(brightnessPhrase(90), "bright and vivid");
});

test("buildLightingPrompt embeds color name, brightness phrase, and a night scene", () => {
  const p = buildLightingPrompt({ color: "#ffdd99", brightness: 90 });
  assert.match(p, /warm white/);
  assert.match(p, /bright and vivid/);
  assert.match(p, /night/i);
});

test("fitDimensions: landscape keeps aspect, multiples of 64, long side <= 768", () => {
  const { width, height } = fitDimensions(4000, 3000);
  assert.equal(width, 768);
  assert.equal(height, 576);
  assert.equal(width % 64, 0);
  assert.equal(height % 64, 0);
});

test("fitDimensions: portrait keeps aspect", () => {
  const { width, height } = fitDimensions(3000, 4000);
  assert.equal(width, 576);
  assert.equal(height, 768);
});

test("fitDimensions: falls back to 512 square on invalid input", () => {
  const { width, height } = fitDimensions(0, 0);
  assert.equal(width, 512);
  assert.equal(height, 512);
});

test("validateSimulateRequest: rejects missing image", () => {
  const r = validateSimulateRequest({ imageBase64: "", mimeType: "image/png", sizeBytes: 10 });
  assert.equal(r.ok, false);
  assert.equal(r.status, 400);
});

test("validateSimulateRequest: rejects non-image mime", () => {
  const r = validateSimulateRequest({ imageBase64: "abc", mimeType: "application/pdf", sizeBytes: 10 });
  assert.equal(r.ok, false);
  assert.equal(r.status, 400);
});

test("validateSimulateRequest: rejects oversize", () => {
  const r = validateSimulateRequest({ imageBase64: "abc", mimeType: "image/jpeg", sizeBytes: MAX_IMAGE_BYTES + 1 });
  assert.equal(r.ok, false);
  assert.equal(r.status, 413);
});

test("validateSimulateRequest: accepts valid", () => {
  const r = validateSimulateRequest({ imageBase64: "abc", mimeType: "image/jpeg", sizeBytes: 1000 });
  assert.equal(r.ok, true);
});
