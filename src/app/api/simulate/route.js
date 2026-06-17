import { NextResponse } from "next/server";
import {
  buildLightingPrompt,
  validateSimulateRequest,
  NEGATIVE_PROMPT,
} from "@/lib/lightingPrompt.mjs";

export const runtime = "nodejs";
export const maxDuration = 30;

// Cloudflare Workers AI img2img. Lower strength preserves more of the original
// house structure; higher strength applies more of the night/lighting change.
const CF_MODEL = "@cf/runwayml/stable-diffusion-v1-5-img2img";
const IMG2IMG_STRENGTH = 0.55;
const IMG2IMG_GUIDANCE = 7.5;
const IMG2IMG_STEPS = 20;

export async function POST(request) {
  try {
    const { imageBase64, mimeType, color = "#ffdd99", brightness = 80, width, height } =
      await request.json();

    // Estimate decoded size from base64 length (~4/3 expansion).
    const sizeBytes = imageBase64 ? Math.floor(imageBase64.length * 0.75) : 0;
    const check = validateSimulateRequest({ imageBase64, mimeType, sizeBytes });
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;
    if (!accountId || !apiToken) {
      return NextResponse.json({ error: "Image service is not configured." }, { status: 500 });
    }

    // Aspect-matched output (multiple of 64, within Cloudflare's 256-2048 range)
    // so the result isn't a zoomed 512x512 square. Omitted if the client didn't
    // send valid dimensions — Cloudflare then uses its default.
    const dims = {};
    if (Number.isFinite(width) && Number.isFinite(height)) {
      dims.width = Math.max(256, Math.min(2048, Math.round(width)));
      dims.height = Math.max(256, Math.min(2048, Math.round(height)));
    }

    const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${CF_MODEL}`;
    const cfRes = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: buildLightingPrompt({ color, brightness }),
        negative_prompt: NEGATIVE_PROMPT,
        image_b64: imageBase64,
        strength: IMG2IMG_STRENGTH,
        guidance: IMG2IMG_GUIDANCE,
        num_steps: IMG2IMG_STEPS,
        ...dims,
      }),
    });

    // Success is a raw image stream; errors come back as JSON.
    const contentType = cfRes.headers.get("content-type") || "";
    if (cfRes.ok && contentType.startsWith("image/")) {
      const buf = Buffer.from(await cfRes.arrayBuffer());
      const outMime = contentType.split(";")[0] || "image/png";
      return NextResponse.json({ image: `data:${outMime};base64,${buf.toString("base64")}` });
    }

    let detail = "";
    try {
      const j = await cfRes.json();
      detail = JSON.stringify(j.errors || j.messages || j);
    } catch {
      // non-JSON error body; status is enough
    }
    console.error("Cloudflare AI error:", cfRes.status, detail);
    const status = cfRes.status === 429 ? 429 : 500;
    const message =
      status === 429
        ? "Free generation limit reached. Please try again shortly."
        : "Failed to generate preview. Please try again.";
    return NextResponse.json({ error: message }, { status });
  } catch (err) {
    console.error("Simulate error:", err);
    return NextResponse.json({ error: "Failed to generate preview. Please try again." }, { status: 500 });
  }
}
