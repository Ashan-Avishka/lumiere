# AI Night-Render Simulator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the simulator's flaky client-side edge-detection + canvas glow with a server-side AI image edit that re-renders the user's actual house at night with realistic LED roofline lighting.

**Architecture:** A new Next.js API route (`/api/simulate`) sends the uploaded photo plus a generated lighting prompt to Google's `gemini-2.5-flash-image` model and returns the edited night image. The `Simulator` component drops its detection/canvas code and becomes an upload → pick color → "Generate Night Preview" → before/after flow. All prompt/validation logic lives in a pure, unit-tested helper module.

**Tech Stack:** Next.js 14 (App Router), React 18, plain JS (ESM), `@google/genai` SDK, Tailwind CSS, Node's built-in test runner (`node:test`).

## Global Constraints

- Plain JavaScript only (no TypeScript). ESM `import`/`export`.
- API routes follow the existing pattern in `src/app/api/contact/route.js`: `export async function POST(request)`, `NextResponse.json(...)`, `try/catch` with `console.error` and a safe message.
- No new test framework — use the built-in `node:test` + `node:assert` runner via `node --test`.
- Path alias `@/` maps to `src/` (already configured; used as `@/components/...`).
- Gold accent color is `#cba35c` (Tailwind class `bg-gold` / `text-gold`).
- Secret: `GOOGLE_API_KEY` read from `process.env` only on the server. Never expose it to the client.
- Image model: `gemini-2.5-flash-image`.
- Max upload ~5 MB.

---

## File Structure

- **Create** `src/lib/lightingPrompt.mjs` — pure helpers: color-name mapping, brightness phrasing, prompt assembly, request validation. No React/Next imports. (`.mjs` so the Node test runner and the server route can both import it cleanly.)
- **Create** `src/lib/lightingPrompt.test.mjs` — `node:test` unit tests for the helpers.
- **Create** `src/app/api/simulate/route.js` — the POST endpoint that calls Gemini.
- **Modify** `src/components/Simulator.js` — remove detection/canvas code; add the generate flow + before/after compare.
- **Modify** `package.json` — add `@google/genai` dependency and a `test` script.
- **Reference only** `.env.local` — user adds `GOOGLE_API_KEY` (not committed).

---

## Task 1: Lighting prompt + validation helpers (pure, TDD)

**Files:**
- Create: `src/lib/lightingPrompt.mjs`
- Test: `src/lib/lightingPrompt.test.mjs`
- Modify: `package.json` (add `test` script)

**Interfaces:**
- Produces:
  - `hexToColorName(color: string): string` — accepts `#rrggbb` or `rgb(r,g,b)`, returns a human color name (e.g. `"warm white"`, `"cool white"`, `"pink"`, `"cyan"`).
  - `brightnessPhrase(brightness: number): string` — returns `"subtle and soft"` | `"balanced and inviting"` | `"bright and vivid"`.
  - `buildLightingPrompt({ color: string, brightness: number }): string` — the full edit instruction.
  - `validateSimulateRequest({ imageBase64, mimeType, sizeBytes }): { ok: boolean, status?: number, error?: string }`.
  - `MAX_IMAGE_BYTES: number` (= `5 * 1024 * 1024`).

- [ ] **Step 1: Write the failing tests**

Create `src/lib/lightingPrompt.test.mjs`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hexToColorName,
  brightnessPhrase,
  buildLightingPrompt,
  validateSimulateRequest,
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

test("buildLightingPrompt embeds color, brightness, and the no-redesign guard", () => {
  const p = buildLightingPrompt({ color: "#ffdd99", brightness: 90 });
  assert.match(p, /warm white/);
  assert.match(p, /bright and vivid/);
  assert.match(p, /do not redesign/i);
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
```

- [ ] **Step 2: Add the test script and run to verify it fails**

In `package.json`, add to `"scripts"`:

```json
    "test": "node --test"
```

Run: `npm test`
Expected: FAIL — `Cannot find module './lightingPrompt.mjs'` (file doesn't exist yet).

- [ ] **Step 3: Write the helper implementation**

Create `src/lib/lightingPrompt.mjs`:

```js
// Pure helpers for the night-render simulator. No React/Next imports so this
// module is safe to import from the API route AND from node:test.

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function parseColor(input) {
  if (typeof input !== "string") return { r: 255, g: 221, b: 153 };
  const s = input.trim();
  const rgb = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) return { r: +rgb[1], g: +rgb[2], b: +rgb[3] };
  let hex = s.replace("#", "");
  if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
  if (hex.length === 6) {
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    };
  }
  return { r: 255, g: 221, b: 153 };
}

function toHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0, s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, l };
}

function hueName(h) {
  if (h < 15 || h >= 345) return "red";
  if (h < 45) return "amber";
  if (h < 70) return "golden yellow";
  if (h < 160) return "green";
  if (h < 200) return "cyan";
  if (h < 255) return "blue";
  if (h < 290) return "purple";
  return "pink";
}

export function hexToColorName(color) {
  const { h, l } = toHsl(parseColor(color));
  if (l > 0.78) {
    if (h < 70 || h >= 320) return "warm white";
    if (h >= 160 && h < 270) return "cool white";
    return "soft white";
  }
  return hueName(h);
}

export function brightnessPhrase(brightness) {
  const b = Number(brightness);
  if (b < 40) return "subtle and soft";
  if (b < 75) return "balanced and inviting";
  return "bright and vivid";
}

export function buildLightingPrompt({ color, brightness }) {
  const name = hexToColorName(color);
  const intensity = brightnessPhrase(brightness);
  return [
    "Edit this exact photo of a house.",
    "Keep the building, structure, landscaping, and camera angle identical — do not redesign the house.",
    "Change the time of day to evening dusk/night so the scene is naturally darker.",
    `Add realistic permanent LED architectural lighting running cleanly along the roofline, eaves, and gables, glowing ${name}.`,
    `The lights should be ${intensity}, with a soft realistic glow and gentle light spill onto the walls.`,
    "Photorealistic result, no text, no watermark.",
  ].join(" ");
}

export function validateSimulateRequest({ imageBase64, mimeType, sizeBytes }) {
  if (!imageBase64) return { ok: false, status: 400, error: "No image provided." };
  if (!mimeType || !mimeType.startsWith("image/")) {
    return { ok: false, status: 400, error: "File must be an image." };
  }
  if (sizeBytes && sizeBytes > MAX_IMAGE_BYTES) {
    return { ok: false, status: 413, error: "Image too large (max 5MB)." };
  }
  return { ok: true };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test`
Expected: PASS — all 11 tests green.

- [ ] **Step 5: Commit**

```bash
git add src/lib/lightingPrompt.mjs src/lib/lightingPrompt.test.mjs package.json
git commit -m "feat: pure lighting-prompt + validation helpers with unit tests"
```

---

## Task 2: `/api/simulate` route

**Files:**
- Create: `src/app/api/simulate/route.js`
- Modify: `package.json` (add `@google/genai` dependency)

**Interfaces:**
- Consumes: `buildLightingPrompt`, `validateSimulateRequest` from `@/lib/lightingPrompt.mjs` (Task 1).
- Produces: `POST /api/simulate`
  - Request JSON: `{ imageBase64: string (raw base64, no data: prefix), mimeType: string, color: string, brightness: number }`
  - Success: `200 { image: "data:image/png;base64,<...>" }`
  - Errors: `400` (bad input), `413` (too large), `500` (no key / failure), `502` (model returned no image), `429` (quota) — each `{ error: string }`.

- [ ] **Step 1: Install the SDK**

Run: `npm install @google/genai`
Expected: `package.json` gains `@google/genai` under `dependencies`; `package-lock.json` updates.

- [ ] **Step 2: Create the route**

Create `src/app/api/simulate/route.js`:

```js
import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { buildLightingPrompt, validateSimulateRequest } from "@/lib/lightingPrompt.mjs";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request) {
  try {
    const { imageBase64, mimeType, color = "#ffdd99", brightness = 80 } = await request.json();

    // Estimate decoded size from base64 length (~4/3 expansion).
    const sizeBytes = imageBase64 ? Math.floor(imageBase64.length * 0.75) : 0;
    const check = validateSimulateRequest({ imageBase64, mimeType, sizeBytes });
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }

    if (!process.env.GOOGLE_API_KEY) {
      return NextResponse.json({ error: "Image service is not configured." }, { status: 500 });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });
    const chat = ai.chats.create({ model: "gemini-2.5-flash-image" });
    const response = await chat.sendMessage({
      content: [
        { inlineData: { mimeType, data: imageBase64 } },
        buildLightingPrompt({ color, brightness }),
      ],
    });

    const parts = response?.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find((p) => p.inlineData?.data);
    if (!imgPart) {
      return NextResponse.json(
        { error: "Could not generate a preview from that photo. Try a clearer exterior shot." },
        { status: 502 }
      );
    }

    const outMime = imgPart.inlineData.mimeType || "image/png";
    return NextResponse.json({ image: `data:${outMime};base64,${imgPart.inlineData.data}` });
  } catch (err) {
    console.error("Simulate error:", err);
    const status = err?.status === 429 ? 429 : 500;
    const message =
      status === 429
        ? "Free generation limit reached. Please try again shortly."
        : "Failed to generate preview. Please try again.";
    return NextResponse.json({ error: message }, { status });
  }
}
```

- [ ] **Step 3: Verify input validation without a key (manual)**

Start the dev server: `npm run dev`
In a second terminal, send a non-image request:

```bash
curl -s -X POST http://localhost:3000/api/simulate \
  -H "Content-Type: application/json" \
  -d '{"imageBase64":"abc","mimeType":"application/pdf"}'
```

Expected: `{"error":"File must be an image."}` with HTTP 400. Then send `{"imageBase64":"","mimeType":"image/png"}` → `{"error":"No image provided."}` (400). This exercises the guard path before any model call.

- [ ] **Step 4: Verify the happy path (manual, needs key)**

Confirm `.env.local` contains `GOOGLE_API_KEY=...` (restart `npm run dev` after adding it). Base64-encode a small house JPG and POST it:

```bash
B64=$(base64 -w0 ./some-house.jpg)
curl -s -X POST http://localhost:3000/api/simulate \
  -H "Content-Type: application/json" \
  -d "{\"imageBase64\":\"$B64\",\"mimeType\":\"image/jpeg\",\"color\":\"#ffdd99\",\"brightness\":85}" \
  | head -c 120
```

Expected: response begins `{"image":"data:image/png;base64,` (a generated night image). If you instead get `429`, the free quota is temporarily exhausted — wait and retry.

- [ ] **Step 5: Commit**

```bash
git add src/app/api/simulate/route.js package.json package-lock.json
git commit -m "feat: /api/simulate route calling Gemini image edit"
```

---

## Task 3: Rewrite the Simulator component

**Files:**
- Modify: `src/components/Simulator.js`

**Interfaces:**
- Consumes: `POST /api/simulate` (Task 2).
- Produces: the user-facing simulator (no exported API change — still `export default function Simulator()`).

This is a near-total rewrite of the component's logic (the detection/canvas pipeline is deleted) while keeping the phone UI, color wheel, presets, audio, and the demo `HouseScene`. Replace the **entire** file contents.

- [ ] **Step 1: Replace `src/components/Simulator.js` with the new implementation**

```jsx
"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles, Home, UploadCloud, Trash2, SlidersHorizontal,
  Loader2, Wand2, AlertCircle, RotateCcw, Eye,
} from "lucide-react";
import HouseScene from "@/components/HouseScene";
import styles from "./simulator.module.css";

const PRESETS = [
  { color: "#ffdd99", shadow: "#cba35c", label: "Warm White" },
  { color: "#e8f4ff", shadow: "#99ccff", label: "Cool White" },
  { color: "#ff4488", shadow: "#ff3366", label: "Rose" },
  { color: "#33ccff", shadow: "#33ccff", label: "Arctic" },
];
const WHEEL_SIZE = 220;

export default function Simulator() {
  const [color, setColor] = useState("#ffdd99");
  const [photo, setPhoto] = useState(null);          // original upload (data URL)
  const [resultImage, setResultImage] = useState(null); // AI night render (data URL)
  const [brightness, setBrightness] = useState(80);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [dropping, setDropping] = useState(false);

  const hasPhoto = !!photo;
  const active = !!resultImage;                      // lights are "on" once rendered
  const displaySrc = showOriginal ? photo : (resultImage || photo);

  const sceneRef = useRef(null);
  const phoneRef = useRef(null);
  const wheelRef = useRef(null);
  const fileRef = useRef(null);
  const audioRef = useRef(null);
  const humRef = useRef({ osc: null, gain: null });

  // ── Audio ──────────────────────────────────────────────────────────────
  const getAudio = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioRef.current = new Ctx();
    }
    const ctx = audioRef.current;
    if (ctx?.state === "suspended") ctx.resume();
    return ctx;
  }, []);

  const playClick = useCallback(() => {
    const ctx = getAudio(); if (!ctx) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.05);
  }, [getAudio]);

  const controlHum = useCallback((isOn) => {
    const ctx = getAudio(); if (!ctx) return;
    if (isOn) {
      if (humRef.current.osc) return;
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = "triangle"; osc.frequency.value = 60;
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.03, ctx.currentTime + 1);
      osc.connect(gain); gain.connect(ctx.destination); osc.start();
      humRef.current = { osc, gain };
    } else {
      const { osc, gain } = humRef.current;
      if (gain) gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
      if (osc) setTimeout(() => { try { osc.stop(); osc.disconnect(); } catch {} }, 220);
      humRef.current = { osc: null, gain: null };
    }
  }, [getAudio]);

  useEffect(() => () => {
    try { humRef.current.osc?.stop(); } catch {}
    audioRef.current?.close();
  }, []);

  // ── Body scroll lock ─────────────────────────────────────────────────────
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  // ── Parallax (desktop) ───────────────────────────────────────────────────
  useEffect(() => {
    if (window.innerWidth <= 768) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fn = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 20;
      const y = (e.clientY / window.innerHeight - 0.5) * 20;
      if (phoneRef.current) phoneRef.current.style.transform = `translate(${-x}px,${-y}px)`;
      if (sceneRef.current && !photo)
        sceneRef.current.style.transform = `scale(1.05) translate(${x * 0.5}px,${y * 0.5}px)`;
    };
    document.addEventListener("mousemove", fn);
    return () => document.removeEventListener("mousemove", fn);
  }, [photo]);

  // ── Color wheel ──────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = wheelRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const r = canvas.width / 2;
    for (let a = 0; a < 360; a++) {
      const s = (a - 0.5) * (Math.PI / 180), e = (a + 1) * (Math.PI / 180);
      ctx.beginPath(); ctx.moveTo(r, r); ctx.arc(r, r, r, s, e); ctx.closePath();
      ctx.fillStyle = `hsl(${a},100%,50%)`; ctx.fill();
    }
    const g = ctx.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(r, r, r, 0, Math.PI * 2); ctx.fill();

    let drag = false;
    const sample = (cx, cy) => {
      const rect = canvas.getBoundingClientRect();
      const sx = canvas.width / rect.width, sy = canvas.height / rect.height;
      const x = (cx - rect.left) * sx, y = (cy - rect.top) * sy;
      if (Math.sqrt((x - r) ** 2 + (y - r) ** 2) > r) return;
      const p = ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data;
      setColor(`rgb(${p[0]},${p[1]},${p[2]})`);
    };
    const md = (e) => { drag = true; sample(e.clientX, e.clientY); };
    const mm = (e) => { if (drag) sample(e.clientX, e.clientY); };
    const mu = () => { drag = false; };
    const ts = (e) => { e.preventDefault(); drag = true; const t = e.touches[0]; if (t) sample(t.clientX, t.clientY); };
    const tm = (e) => { e.preventDefault(); const t = e.touches[0]; if (drag && t) sample(t.clientX, t.clientY); };
    const te = () => { drag = false; };
    canvas.addEventListener("mousedown", md);
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", mu);
    canvas.addEventListener("touchstart", ts, { passive: false });
    canvas.addEventListener("touchmove", tm, { passive: false });
    window.addEventListener("touchend", te);
    return () => {
      canvas.removeEventListener("mousedown", md);
      window.removeEventListener("mousemove", mm);
      window.removeEventListener("mouseup", mu);
      canvas.removeEventListener("touchstart", ts);
      canvas.removeEventListener("touchmove", tm);
      window.removeEventListener("touchend", te);
    };
  }, []);

  // ── File loading ─────────────────────────────────────────────────────────
  const loadFile = useCallback((file) => {
    if (!file?.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setPhoto(e.target.result);
      setResultImage(null);
      setError(null);
      setShowOriginal(false);
      controlHum(false);
    };
    reader.readAsDataURL(file);
  }, [controlHum]);

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDropping(false);
    loadFile(e.dataTransfer.files[0]);
  }, [loadFile]);

  const removePhoto = useCallback(() => {
    setPhoto(null); setResultImage(null); setError(null);
    setShowOriginal(false); controlHum(false);
    if (fileRef.current) fileRef.current.value = "";
  }, [controlHum]);

  // ── Generate ─────────────────────────────────────────────────────────────
  const generate = useCallback(async () => {
    if (!photo || generating) return;
    setGenerating(true); setError(null);
    try {
      const comma = photo.indexOf(",");
      const meta = photo.slice(0, comma);
      const imageBase64 = photo.slice(comma + 1);
      const mimeType = (meta.match(/data:(.*?);base64/) || [])[1] || "image/jpeg";

      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mimeType, color, brightness }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed.");

      setResultImage(data.image);
      setShowOriginal(false);
      playClick(); controlHum(true);
    } catch (e) {
      setError(e.message || "Something went wrong. Please try again.");
    } finally {
      setGenerating(false);
    }
  }, [photo, generating, color, brightness, playClick, controlHum]);

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className={styles.root}>
      {/* Nav */}
      <nav className={styles.nav}>
        <div className="max-w-8xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <span className="w-8 h-8 bg-gold rounded-full flex items-center justify-center">
              <Sparkles className="text-white w-5 h-5" />
            </span>
            <span className="text-2xl font-display font-bold tracking-tight text-white">Lumiere</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/" className="hidden md:block text-sm font-medium text-white/70 hover:text-white">
              Exit Simulator
            </Link>
            <Link href="/#contact" className="bg-gold text-white px-6 py-2.5 rounded-full text-sm font-bold hover:shadow-[0_0_15px_rgba(203,163,92,0.5)] transition-all">
              Get a Quote
            </Link>
          </div>
        </div>
      </nav>

      {/* Scene */}
      <div className={styles.scene} ref={sceneRef}>
        {photo ? (
          <div className="absolute inset-0 bg-black overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displaySrc}
              alt="Your house"
              className="w-full h-full object-cover select-none transition-opacity duration-700"
            />

            {/* Soft ambient wash once lights are rendered */}
            {active && !showOriginal && (
              <div
                className="absolute inset-0 pointer-events-none transition-all duration-700"
                style={{
                  background: `radial-gradient(ellipse 100% 45% at 50% 0%, ${color}14 0%, transparent 60%)`,
                  mixBlendMode: "screen",
                }}
              />
            )}

            {/* Generating overlay */}
            {generating && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/65 backdrop-blur-sm z-10">
                <div className="text-center">
                  <Loader2 className="w-12 h-12 animate-spin text-gold mx-auto mb-3" />
                  <p className="text-white font-bold text-sm">Rendering your night preview…</p>
                  <p className="text-white/40 text-xs mt-1">This can take a few seconds</p>
                </div>
              </div>
            )}

            {/* Error card */}
            {error && !generating && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/65 backdrop-blur-sm z-10 px-6">
                <div className="text-center max-w-sm">
                  <AlertCircle className="w-10 h-10 text-rose-400 mx-auto mb-3" />
                  <p className="text-white font-bold text-sm mb-1">Couldn&apos;t generate preview</p>
                  <p className="text-white/50 text-xs mb-5">{error}</p>
                  <button
                    type="button" onClick={generate}
                    className="inline-flex items-center gap-2 bg-gold text-white text-xs font-bold px-5 py-2.5 rounded-full hover:shadow-[0_0_15px_rgba(203,163,92,0.5)] transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Try Again
                  </button>
                </div>
              </div>
            )}

            {/* Change photo */}
            <button
              type="button" onClick={removePhoto}
              className="absolute top-24 left-6 z-20 flex items-center gap-2 bg-black/55 backdrop-blur-sm text-white/70 hover:text-white text-xs font-bold px-4 py-2 rounded-full border border-white/10 hover:border-white/30 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" /> Change Photo
            </button>

            {/* Before/After toggle — only once a result exists */}
            {active && !generating && (
              <button
                type="button"
                onMouseDown={() => setShowOriginal(true)}
                onMouseUp={() => setShowOriginal(false)}
                onMouseLeave={() => setShowOriginal(false)}
                onTouchStart={(e) => { e.preventDefault(); setShowOriginal(true); }}
                onTouchEnd={() => setShowOriginal(false)}
                className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/60 backdrop-blur-sm text-white text-xs font-bold px-5 py-2.5 rounded-full border border-white/15 hover:border-white/40 transition-all select-none"
              >
                <Eye className="w-3.5 h-3.5" /> {showOriginal ? "Showing Original" : "Hold to Compare"}
              </button>
            )}

            {/* Status pill */}
            <div className="absolute top-24 right-6 z-20 flex items-center gap-2 bg-black/55 backdrop-blur-sm px-4 py-2 rounded-full border border-white/10">
              <span
                className="w-2 h-2 rounded-full transition-all duration-700"
                style={{ backgroundColor: active ? color : "#555", boxShadow: active ? `0 0 8px ${color}` : "none" }}
              />
              <span className="text-xs font-bold text-white/70">{active ? "Lights Rendered" : "Ready to Generate"}</span>
            </div>
          </div>
        ) : (
          <>
            <HouseScene color={color} on={false} />
            <div
              className={`absolute inset-0 flex items-center justify-center cursor-pointer transition-all duration-200 ${dropping ? "bg-gold/10" : ""}`}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDropping(true); }}
              onDragLeave={() => setDropping(false)}
              onDrop={handleDrop}
            >
              <div
                className={`bg-black/60 backdrop-blur-md rounded-[2rem] px-10 py-10 text-center border-2 border-dashed max-w-sm mx-4 transition-all duration-200 ${
                  dropping ? "border-gold scale-105 bg-black/75" : "border-white/20 hover:border-white/45"
                }`}
              >
                <div className="w-16 h-16 rounded-2xl border-2 border-white/15 flex items-center justify-center mx-auto mb-5 bg-white/5">
                  <UploadCloud className="w-8 h-8 text-white/55" />
                </div>
                <p className="font-display font-bold text-white text-xl mb-2">Upload Your House Photo</p>
                <p className="text-white/45 text-sm leading-relaxed mb-5">
                  We&apos;ll render your home at night with LED roofline<br />
                  lighting in the color you choose.
                </p>
                <span className="inline-block text-gold text-xs font-bold uppercase tracking-widest border border-gold/30 px-4 py-1.5 rounded-full">
                  JPG · PNG · WEBP
                </span>
              </div>
            </div>
          </>
        )}

        <input ref={fileRef} type="file" accept="image/*" className="hidden"
          onChange={(e) => loadFile(e.target.files[0])} />
      </div>

      {/* Phone UI */}
      <div className={styles.phoneWrap} ref={phoneRef}>
        <div className={styles.phone}>
          <div className={styles.notch} />
          <div className={styles.appBg}>

            {/* Location header */}
            <div className="flex items-center justify-between mb-6 mt-2">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center shrink-0">
                  {generating
                    ? <Loader2 className="w-5 h-5 text-gold animate-spin" />
                    : <Home className="w-5 h-5 text-white" />}
                </span>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-bold">Location</p>
                  <p className="text-sm font-bold leading-tight">
                    {photo ? (generating ? "Rendering…" : "Your Home") : "Demo House"}
                  </p>
                </div>
              </div>
              {photo && !generating && (
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="text-xs text-gold font-bold border border-gold/30 px-3 py-1.5 rounded-full hover:bg-gold/10 transition-colors">
                  Change
                </button>
              )}
            </div>

            {/* Generate card */}
            <div className="bg-zinc-900 rounded-3xl p-5 mb-4 border border-zinc-800">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display font-bold text-base mb-0.5">Night Preview</h3>
                  <p className="text-xs font-medium transition-colors duration-500"
                    style={{ color: active ? color : "#9ca3af" }}>
                    {!hasPhoto ? "Upload a photo first" : active ? "Rendered — tweak & re-run" : "Pick a color, then generate"}
                  </p>
                </div>
              </div>
              <button
                type="button" onClick={generate} disabled={!hasPhoto || generating}
                className="w-full flex items-center justify-center gap-2 bg-gold text-white font-bold text-sm px-5 py-3.5 rounded-2xl transition-all hover:shadow-[0_0_18px_rgba(203,163,92,0.5)] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none"
              >
                {generating
                  ? (<><Loader2 className="w-4 h-4 animate-spin" /> Rendering…</>)
                  : (<><Wand2 className="w-4 h-4" /> {active ? "Re-generate" : "Generate Night Preview"}</>)}
              </button>
            </div>

            {/* Brightness slider */}
            {photo && (
              <div className="bg-zinc-900 rounded-3xl p-5 mb-4 border border-zinc-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-gold" />
                    <span className="text-xs text-gray-400 uppercase tracking-widest font-bold">Brightness</span>
                  </div>
                  <span className="text-xs font-bold tabular-nums" style={{ color }}>{brightness}%</span>
                </div>
                <input
                  type="range" min="15" max="100" value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full h-1.5 rounded-full cursor-pointer"
                  style={{ accentColor: color }}
                />
                <div className="flex justify-between mt-1.5 text-[9px] text-zinc-600 font-bold tracking-widest">
                  <span>DIM</span><span>VIVID</span>
                </div>
              </div>
            )}

            {/* Upload button (no photo) */}
            {!photo && (
              <button type="button" onClick={() => fileRef.current?.click()}
                className="w-full bg-zinc-900 border border-dashed border-gold/40 hover:border-gold rounded-3xl p-5 mb-4 flex items-center gap-4 text-left transition-all hover:bg-zinc-800 group">
                <span className="w-10 h-10 rounded-2xl bg-gold/10 flex items-center justify-center shrink-0 group-hover:bg-gold/20 transition-colors">
                  <UploadCloud className="w-5 h-5 text-gold" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">Upload House Photo</p>
                  <p className="text-xs text-gray-500 mt-0.5">Render LED lighting on your home at night</p>
                </div>
              </button>
            )}

            {/* Color presets */}
            <h4 className="text-xs text-gray-500 uppercase tracking-widest font-bold mb-3 ml-1">Quick Presets</h4>
            <div className="grid grid-cols-2 gap-3 mb-5">
              {PRESETS.map((p) => (
                <button key={p.label} type="button"
                  onClick={() => setColor(p.color)}
                  className="bg-zinc-900 border p-3 rounded-2xl flex flex-col items-center gap-1.5 transition-all active:scale-95 group"
                  style={{ borderColor: color === p.color ? p.shadow : "rgb(39,39,42)" }}>
                  <span className="w-7 h-7 rounded-full"
                    style={{ backgroundColor: p.color, boxShadow: `0 0 14px ${p.shadow}` }} />
                  <span className="text-[10px] font-bold text-gray-400 group-hover:text-white">{p.label}</span>
                </button>
              ))}
            </div>

            {/* Color wheel */}
            <h4 className="text-xs text-gray-500 uppercase tracking-widest font-bold mb-4 text-center">Custom Color</h4>
            <div className="flex flex-col items-center">
              <div className="relative">
                <canvas ref={wheelRef} width={WHEEL_SIZE} height={WHEEL_SIZE}
                  className="rounded-full cursor-crosshair relative z-10"
                  style={{ touchAction: "none", boxShadow: "0 0 30px rgba(0,0,0,0.5)" }} />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border-4 border-zinc-900 z-20 transition-all duration-300"
                  style={{
                    backgroundColor: color,
                    boxShadow: `0 0 22px ${color}, inset 0 2px 8px rgba(0,0,0,0.6)`,
                  }} />
              </div>
              <p className="text-[10px] text-zinc-600 mt-4 text-center max-w-[190px] leading-relaxed">
                Drag to pick your architectural lighting color, then hit Generate.
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify the build compiles**

Run: `npm run build`
Expected: build succeeds with no errors (warnings about the `<img>` element are pre-existing and acceptable).

- [ ] **Step 3: Manual UI verification**

Run `npm run dev` and open `http://localhost:3000/simulator`. Confirm:
1. Before upload: demo `HouseScene` + upload prompt render; color wheel and presets change the wheel indicator color.
2. Upload a house photo (drag-drop and the file button both work). The photo fills the scene; "Generate Night Preview" button becomes enabled.
3. Click Generate → spinner overlay appears → after a few seconds the night render with roofline lights replaces the photo; status pill reads "Lights Rendered".
4. "Hold to Compare" button swaps back to the original while held.
5. Change color/brightness → button reads "Re-generate" → re-running produces a new render.
6. Temporarily rename `GOOGLE_API_KEY` in `.env.local` and restart: Generate shows the error card with a working "Try Again" button. Restore the key afterward.

- [ ] **Step 4: Commit**

```bash
git add src/components/Simulator.js
git commit -m "feat: AI night-render simulator UI (generate + before/after)"
```

---

## Self-Review

**Spec coverage:**
- Server-side AI image edit via `gemini-2.5-flash-image` → Task 2. ✓
- `@google/genai` SDK + `GOOGLE_API_KEY` → Task 2 steps 1–2. ✓
- Color → Generate UX (controls not live) → Task 3 (Generate button, no auto-fire). ✓
- Prompt with color name + brightness + no-redesign guard → Task 1 `buildLightingPrompt`. ✓
- Request guards (non-image, 5MB cap, no-key, quota/429) → Task 1 `validateSimulateRequest` + Task 2 route. ✓
- Remove dead detection/canvas pipeline; keep phone UI, wheel, presets, audio, HouseScene → Task 3. ✓
- Before/After compare → Task 3 "Hold to Compare". ✓
- Inline error card with retry → Task 3. ✓

**Placeholder scan:** No TBD/TODO; all code blocks are complete; the prompt text is concrete.

**Type/name consistency:** `buildLightingPrompt({ color, brightness })`, `validateSimulateRequest({ imageBase64, mimeType, sizeBytes })`, `hexToColorName`, `brightnessPhrase`, `MAX_IMAGE_BYTES` are referenced identically in Tasks 1 and 2. Route response key `image` matches the component's `data.image`. Request fields (`imageBase64`, `mimeType`, `color`, `brightness`) match between component `generate()` and the route. ✓
