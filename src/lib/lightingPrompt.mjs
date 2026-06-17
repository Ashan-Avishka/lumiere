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

// Descriptive prompt tuned for Stable Diffusion img2img (Cloudflare Workers AI).
// SD is not an instruction-follower — it wants a description of the desired
// output, not an "edit this photo" command. Structure preservation comes from a
// low img2img `strength` in the route, not from the prompt.
export function buildLightingPrompt({ color, brightness }) {
  const name = hexToColorName(color);
  const intensity = brightnessPhrase(brightness);
  return [
    "Photorealistic exterior photo of the same house at night under a dark dusk sky,",
    `permanent LED architectural accent lighting glowing ${name} running along the roofline, eaves and gables,`,
    `${intensity} lights with a soft realistic glow and gentle spill onto the walls,`,
    "warm inviting evening scene, high detail, sharp focus.",
  ].join(" ");
}

// Steers SD away from the most common img2img failure modes on house photos.
export const NEGATIVE_PROMPT =
  "daytime, bright daylight, blue sky, overexposed, cartoon, illustration, painting, " +
  "distorted building, deformed architecture, extra windows, warped roof, blurry, lowres, " +
  "text, watermark, signature, people";

// Map a photo's natural size to Stable-Diffusion-friendly output dimensions:
// same aspect ratio, longest side <= maxSide, each side a multiple of 64 and
// clamped to Cloudflare's [256, 2048] range. Without this, SD img2img returns a
// 512x512 square that looks zoomed when displayed with object-fit: cover.
export function fitDimensions(naturalW, naturalH, maxSide = 768) {
  const w = Number(naturalW) > 0 ? Number(naturalW) : 512;
  const h = Number(naturalH) > 0 ? Number(naturalH) : 512;
  const round64 = (n) => Math.max(256, Math.min(2048, Math.round(n / 64) * 64));
  const scale = Math.min(1, maxSide / Math.max(w, h));
  return { width: round64(w * scale), height: round64(h * scale) };
}

export function validateSimulateRequest({ imageBase64, mimeType, sizeBytes }) {
  if (!imageBase64) return { ok: false, status: 400, error: "No image provided." };
  if (!mimeType || !mimeType.startsWith("image/")) {
    return { ok: false, status: 400, error: "File must be an image." };
  }
  if (sizeBytes != null && sizeBytes > MAX_IMAGE_BYTES) {
    return { ok: false, status: 413, error: "Image too large (max 5MB)." };
  }
  return { ok: true };
}
