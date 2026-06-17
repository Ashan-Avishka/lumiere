"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles, Home, UploadCloud, Trash2, SlidersHorizontal,
  Loader2, Wand2, AlertCircle, RotateCcw, Eye,
} from "lucide-react";
import HouseScene from "@/components/HouseScene";
import { fitDimensions } from "@/lib/lightingPrompt.mjs";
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

      // Read the photo's natural size so the render keeps its aspect ratio
      // (otherwise SD returns a zoomed 512x512 square).
      const natural = await new Promise((resolve) => {
        const im = new Image();
        im.onload = () => resolve({ w: im.naturalWidth, h: im.naturalHeight });
        im.onerror = () => resolve({ w: 0, h: 0 });
        im.src = photo;
      });
      const { width, height } = fitDimensions(natural.w, natural.h);

      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mimeType, color, brightness, width, height }),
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
                onTouchCancel={() => setShowOriginal(false)}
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
