# AI Night-Render Simulator — Design

**Date:** 2026-06-17
**Component:** `src/components/Simulator.js`, new `src/app/api/simulate/route.js`
**Status:** Approved, pending implementation plan

## Problem

The current simulator gives poor results:

1. **Darkening looks wrong.** Uploaded photos are set to `opacity: 0.5` over a black
   background, which washes the image out rather than making it look like *night*.
2. **Roof-light placement is unreliable.** A client-side Sobel edge detector
   (`detectRoofline`) tries to guess the roofline, then strokes a canvas glow along it.
   On real-world photos this rarely produces a clean roofline, so glows land in the
   wrong place.

## Approach

Replace the client-side edge-detection + canvas-glow pipeline with a **server-side AI
image edit** using an instruction-based image-editing model. The model takes the user's
actual photo as input and re-renders it at night with realistic LED roofline lighting —
solving both the darkening and the placement problems at once, because the lighting is
generated directly onto the real house.

**Why AI over the alternatives:** auto edge-detection is inherently flaky; manual
point-drawing adds user effort; AI editing is the most photorealistic and requires zero
placement logic. A plain text-to-image API was rejected because it invents a new house
instead of preserving the user's.

**Model:** `gemini-2.5-flash-image` ("nano banana") via the `@google/genai` SDK. It
preserves the real building and only changes lighting, and has a usable free tier.

## UX decision: Color → Generate

AI renders take ~5–15s and consume free-tier quota, so the controls are **not live**.
The color wheel, presets, and brightness slider set state for the *next* render; the user
then clicks **"Generate Night Preview"** to produce the image. One API call per
generation. Changing color and re-clicking re-generates.

## Architecture

```
User uploads photo → picks color (wheel/preset) → clicks "Generate Night Preview"
        ↓
Client POSTs { imageBase64, mimeType, color, brightness } to /api/simulate
        ↓
Route calls Gemini 2.5 Flash Image with the photo (inlineData) + a lighting prompt
        ↓
Returns the AI night image (base64) → client shows it with a before/after compare
```

## Components

### 1. API route — `src/app/api/simulate/route.js`

- `POST` handler following the existing `/api/contact` and `/api/book` pattern.
- **Request body:** `{ imageBase64, mimeType, color, brightness }`.
- Reads `process.env.GOOGLE_API_KEY`. If missing → `500` with a clear message.
- Calls `gemini-2.5-flash-image` (chat mode) with the photo as `inlineData` plus the
  prompt below.
- Extracts the first `part.inlineData.data` from the response.
- **Response:** `{ image: "data:image/png;base64,<...>" }`.
- **Guards:**
  - Reject non-image mime types.
  - Cap upload size at ~5 MB (reject larger with a friendly error).
  - 30s timeout on the model call.
  - Map quota/rate-limit errors (HTTP 429) to "Free limit reached, try again shortly."
  - Any model error → `502`/`500` with a safe message; never leak raw SDK errors.

#### SDK shape (from current `@google/genai` docs)

```js
import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY });
const chat = ai.chats.create({ model: "gemini-2.5-flash-image" });
const response = await chat.sendMessage({
  content: [
    { inlineData: { mimeType, data: imageBase64 } },
    promptText,
  ],
});
// find part.inlineData.data in response.candidates[0].content.parts
```

### 2. The prompt (quality lever)

Derive a human color name from the hex (e.g. `#ffdd99` → "warm white"); scale wording by
brightness:

> "Edit this exact photo of a house. Keep the building, structure, landscaping, and
> camera angle identical — do not redesign the house. Change the time of day to evening
> dusk/night so the scene is naturally darker. Add realistic permanent LED architectural
> lighting running cleanly along the roofline, eaves, and gables, glowing [COLOR]. The
> lights should be [BRIGHTNESS: subtle and warm / bright and vivid], with a soft
> realistic glow and gentle spill onto the walls. Photorealistic, no text, no watermark."

### 3. Component changes — `src/components/Simulator.js`

**Remove** (dead once AI handles lighting, ~250 lines):
`sobelEdges`, `detectRoofline`, `groupSegments`, `drawGlowSegment`, `coverTransform`,
`toCanvas`, the overlay `<canvas>` and its ResizeObserver/render effects, and the
edge-detection body of `processPhoto`.

**Keep:** the phone UI, color wheel, presets, brightness slider, audio (click/hum), and
the demo `HouseScene` shown before upload (friendly empty state).

**Change:**
- Replace on/off-toggle semantics with a **"Generate Night Preview"** button, disabled
  until a photo is uploaded. The wheel/presets/slider set state for the next generation.
- **New state:** `generating` (spinner), `resultImage` (AI output data URL), `error`
  (string | null).
- While generating: show the uploaded photo with a spinner overlay.
- On success: swap to `resultImage`.
- Add a small **Before / After toggle** to compare original vs. rendered.
- Re-generating after a color change re-POSTs to `/api/simulate`.

### 4. Error handling

- No key / network / quota → inline error card in the scene with a **Retry** button.
  Never crash the UI.
- The demo `HouseScene` remains the empty state before any upload.

## Dependencies / prerequisites

- New npm dependency: `@google/genai`.
- `GOOGLE_API_KEY` in `.env.local` (free key from aistudio.google.com/apikey). User will
  provide.

## Amendment (2026-06-17): provider switched to Cloudflare Workers AI

Gemini 2.5 Flash Image turned out to have **no free tier** — a live test returned
HTTP 429 with `generate_content_free_tier_requests, limit: 0`. Per the project's
"free API" requirement, the provider was switched to **Cloudflare Workers AI**
img2img (`@cf/runwayml/stable-diffusion-v1-5-img2img`), which has a free daily
allowance.

Changes from the original design:
- The route calls Cloudflare's REST endpoint
  (`/accounts/{id}/ai/run/{model}`) with `Authorization: Bearer`, body
  `{ prompt, negative_prompt, image_b64, strength, guidance, num_steps }`, and
  reads back a **binary PNG** (converted to a base64 data URL).
- Env vars are now `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (replacing
  `GOOGLE_API_KEY`); `@google/genai` was uninstalled.
- `buildLightingPrompt` now produces a **descriptive** prompt (SD is not an
  instruction-follower); structure preservation comes from a low img2img
  `strength` (0.55), not prompt wording. A `NEGATIVE_PROMPT` steers SD away from
  daytime/cartoon/distorted-architecture failure modes.
- **Quality tradeoff (accepted):** SD 1.5 img2img preserves the exact house less
  faithfully than Gemini would. `IMG2IMG_STRENGTH` is the main tuning knob.

## Amendment 2 (2026-06-17): switched to a fully client-side composite

Free Stable Diffusion img2img **redrew** the house instead of preserving it
(wrong architecture, wrong aspect, still daytime). Since the requirement is "keep
my exact house, just add night + roof lights," generative img2img is the wrong
tool at the free tier. The feature was reworked into a **client-side composite**
— no AI, no backend, no keys:

- The uploaded photo is kept pixel-for-pixel. When "Night Mode" is on, a CSS
  color-grade darkens it to dusk (lower brightness, cool tint, vignette) and a
  multi-layer canvas glow (`mix-blend-mode: screen`) draws an LED line along the
  roofline.
- The roofline is **auto-detected** (resurrected Sobel edge detection) into
  draggable control points, then **manually adjustable**: drag to move, tap empty
  to add, × to remove, "Reset line" to start straight.
- Pure geometry (`coverTransform`, `normToCanvas`/`canvasToNorm`,
  `simplifyPoints`, `nearestInsertIndex`) lives in `src/lib/roofGeometry.mjs` with
  node:test coverage. The Cloudflare route, `lightingPrompt.mjs`, and the
  `CLOUDFLARE_*`/`GOOGLE_API_KEY` env vars were removed.
- Tradeoff (accepted): lights are drawn graphics, not physically-simulated
  reflections — but it's free, instant, and unmistakably the customer's own home.

## Out of scope

- Live/auto-regeneration on every control change (rejected: burns free-tier quota).
- Keeping the canvas-glow overlay (fully replaced by AI lighting).
- Persisting or sharing generated images.
