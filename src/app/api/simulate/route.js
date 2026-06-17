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
      message: [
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
