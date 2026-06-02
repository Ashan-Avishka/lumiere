"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { Sparkles, Home, UploadCloud, Trash2, SlidersHorizontal, Loader2 } from "lucide-react";
import HouseScene from "@/components/HouseScene";
import styles from "./simulator.module.css";

// ─────────────────────────────────────────────────────────────────────────────
// Edge detection & roofline analysis
// ─────────────────────────────────────────────────────────────────────────────

function sobelEdges(data, w, h) {
  const out = new Float32Array(w * h);
  const g = (x, y) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return 0;
    const i = (y * w + x) * 4;
    return data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
  };
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const gx =
        -g(x-1,y-1) + g(x+1,y-1) - 2*g(x-1,y) + 2*g(x+1,y) - g(x-1,y+1) + g(x+1,y+1);
      const gy =
        -g(x-1,y-1) - 2*g(x,y-1) - g(x+1,y-1) + g(x-1,y+1) + 2*g(x,y+1) + g(x+1,y+1);
      out[y * w + x] = Math.min(255, Math.sqrt(gx * gx + gy * gy));
    }
  }
  return out;
}

function detectRoofline(imgData, w, h) {
  const edges = sobelEdges(imgData.data, w, h);

  // Adaptive threshold based on edge statistics in upper 80%
  const hLimit = Math.floor(h * 0.80);
  let sum = 0, n = 0;
  for (let y = 0; y < hLimit; y++)
    for (let x = 0; x < w; x++) { sum += edges[y * w + x]; n++; }
  const mean = sum / n;
  const threshold = Math.max(22, mean * 2.2);

  const raw = [];
  const step = 2; // x sample every 2px

  for (let x = step; x < w - step; x += step) {
    let bestY = -1, bestStr = 0;
    for (let y = Math.floor(h * 0.03); y < hLimit; y++) {
      const s = edges[y * w + x];
      if (s > threshold) {
        if (bestY === -1) {
          bestY = y; bestStr = s;
        } else if (s > bestStr && y - bestY < 14) {
          bestY = y; bestStr = s;
        } else break; // past the edge cluster
      }
    }
    if (bestY > -1 && bestStr > threshold) raw.push({ x, y: bestY });
  }

  if (raw.length < 6) return raw;

  // Median smooth (window ±10 samples)
  const med = raw.map((p, i) => {
    const lo = Math.max(0, i - 10), hi = Math.min(raw.length - 1, i + 10);
    const ys = raw.slice(lo, hi + 1).map(q => q.y).sort((a, b) => a - b);
    return { x: p.x, y: ys[Math.floor(ys.length / 2)] };
  });

  // Remove outliers (> 28px from local average)
  return med.filter((p, i) => {
    if (i < 4 || i > med.length - 5) return true;
    const nb = med.slice(Math.max(0, i - 4), i + 5).map(q => q.y);
    const avg = nb.reduce((a, b) => a + b, 0) / nb.length;
    return Math.abs(p.y - avg) < 28;
  });
}

function groupSegments(pts, maxGap = 18, minLen = 10) {
  if (!pts.length) return [];
  const segs = [];
  let cur = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].x - pts[i - 1].x > maxGap) {
      if (cur.length >= minLen) segs.push(cur);
      cur = [];
    }
    cur.push(pts[i]);
  }
  if (cur.length >= minLen) segs.push(cur);
  return segs;
}

// ─────────────────────────────────────────────────────────────────────────────
// Glow rendering  (runs on a canvas with mix-blend-mode: screen)
// ─────────────────────────────────────────────────────────────────────────────

function drawGlowSegment(ctx, pts, color, alpha) {
  if (pts.length < 2) return;

  // Smooth quadratic bezier path helper
  const stroke = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.stroke();
  };

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // ── Layer 1: Wide aura ──────────────────────────────────────────────────
  ctx.globalAlpha = 0.08 * alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 55;
  ctx.shadowColor = color;
  ctx.shadowBlur = 0;
  stroke();

  // ── Layer 2: Outer glow ─────────────────────────────────────────────────
  ctx.globalAlpha = 0.18 * alpha;
  ctx.lineWidth = 28;
  ctx.shadowBlur = 25;
  stroke();

  // ── Layer 3: Mid glow ───────────────────────────────────────────────────
  ctx.globalAlpha = 0.40 * alpha;
  ctx.lineWidth = 12;
  ctx.shadowBlur = 14;
  stroke();

  // ── Layer 4: Inner bright ───────────────────────────────────────────────
  ctx.globalAlpha = 0.75 * alpha;
  ctx.lineWidth = 5;
  ctx.shadowBlur = 8;
  stroke();

  // ── Layer 5: Hot white core ─────────────────────────────────────────────
  ctx.globalAlpha = 0.92 * alpha;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 6;
  stroke();

  // ── LED node dots every ~9 px ───────────────────────────────────────────
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.globalAlpha = 1.0 * alpha;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x;
    const dy = pts[i].y - pts[i - 1].y;
    acc += Math.sqrt(dx * dx + dy * dy);
    if (acc >= 9) {
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      acc = 0;
    }
  }

  ctx.restore();
}

// ─────────────────────────────────────────────────────────────────────────────
// object-fit: cover  coordinate helpers
// ─────────────────────────────────────────────────────────────────────────────

function coverTransform(iW, iH, cW, cH) {
  const ir = iW / iH, cr = cW / cH;
  let rendW, rendH, offX, offY;
  if (ir > cr) {
    rendH = cH; rendW = rendH * ir; offX = (cW - rendW) / 2; offY = 0;
  } else {
    rendW = cW; rendH = rendW / ir; offX = 0; offY = (cH - rendH) / 2;
  }
  return { rendW, rendH, offX, offY };
}

// Map 0-1 image-space point → canvas pixel
function toCanvas(nx, ny, iW, iH, cW, cH) {
  const { rendW, rendH, offX, offY } = coverTransform(iW, iH, cW, cH);
  return { x: nx * rendW + offX, y: ny * rendH + offY };
}

// ─────────────────────────────────────────────────────────────────────────────
// Simulator component
// ─────────────────────────────────────────────────────────────────────────────

const PRESETS = [
  { color: "#ffdd99", shadow: "#cba35c", label: "Warm White" },
  { color: "#e8f4ff", shadow: "#99ccff", label: "Cool White" },
  { color: "#ff4488", shadow: "#ff3366", label: "Rose" },
  { color: "#33ccff", shadow: "#33ccff", label: "Arctic" },
];
const WHEEL_SIZE = 220;

export default function Simulator() {
  const [on, setOn] = useState(false);
  const [color, setColor] = useState("#ffdd99");
  const [photo, setPhoto] = useState(null);   // data URL
  const [normPts, setNormPts] = useState([]); // [{x,y}] in 0-1 image space
  const [processing, setProcessing] = useState(false);
  const [intensity, setIntensity] = useState(85);
  const [dropping, setDropping] = useState(false);

  const sceneRef    = useRef(null);
  const phoneRef    = useRef(null);
  const wheelRef    = useRef(null);
  const overlayRef  = useRef(null); // glow canvas
  const imgRef      = useRef(null); // <img> element
  const fileRef     = useRef(null);
  const audioRef    = useRef(null);
  const humRef      = useRef({ osc: null, gain: null });

  // Keep latest renderGlow in a ref so resize observer always uses current closure
  const renderRef = useRef(null);

  // ── Audio ────────────────────────────────────────────────────────────────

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

  // ── Body scroll lock ──────────────────────────────────────────────────────

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  // ── Parallax (desktop) ────────────────────────────────────────────────────

  useEffect(() => {
    if (window.innerWidth <= 768) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fn = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 20;
      const y = (e.clientY / window.innerHeight - 0.5) * 20;
      if (phoneRef.current) phoneRef.current.style.transform = `translate(${-x}px,${-y}px)`;
      if (sceneRef.current && !photo)
        sceneRef.current.style.transform = `scale(1.05) translate(${x*.5}px,${y*.5}px)`;
    };
    document.addEventListener("mousemove", fn);
    return () => document.removeEventListener("mousemove", fn);
  }, [photo]);

  // ── Color wheel ───────────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = wheelRef.current; if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const r = canvas.width / 2;
    for (let a = 0; a < 360; a++) {
      const s = (a - .5) * (Math.PI / 180), e = (a + 1) * (Math.PI / 180);
      ctx.beginPath(); ctx.moveTo(r, r); ctx.arc(r, r, r, s, e); ctx.closePath();
      ctx.fillStyle = `hsl(${a},100%,50%)`; ctx.fill();
    }
    const g = ctx.createRadialGradient(r,r,0,r,r,r);
    g.addColorStop(0,"rgba(255,255,255,1)"); g.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(r,r,r,0,Math.PI*2); ctx.fill();

    let drag = false;
    const sample = (cx, cy) => {
      const rect = canvas.getBoundingClientRect();
      const sx = canvas.width/rect.width, sy = canvas.height/rect.height;
      const x = (cx-rect.left)*sx, y = (cy-rect.top)*sy;
      if (Math.sqrt((x-r)**2+(y-r)**2) > r) return;
      const p = ctx.getImageData(Math.round(x),Math.round(y),1,1).data;
      setColor(`rgb(${p[0]},${p[1]},${p[2]})`);
      setOn(true);
    };
    const md=(e)=>{drag=true;sample(e.clientX,e.clientY);};
    const mm=(e)=>{if(drag)sample(e.clientX,e.clientY);};
    const mu=()=>{drag=false;};
    const ts=(e)=>{e.preventDefault();drag=true;const t=e.touches[0];if(t)sample(t.clientX,t.clientY);};
    const tm=(e)=>{e.preventDefault();const t=e.touches[0];if(drag&&t)sample(t.clientX,t.clientY);};
    const te=()=>{drag=false;};
    canvas.addEventListener("mousedown",md);
    window.addEventListener("mousemove",mm);
    window.addEventListener("mouseup",mu);
    canvas.addEventListener("touchstart",ts,{passive:false});
    canvas.addEventListener("touchmove",tm,{passive:false});
    window.addEventListener("touchend",te);
    return ()=>{
      canvas.removeEventListener("mousedown",md);
      window.removeEventListener("mousemove",mm);
      window.removeEventListener("mouseup",mu);
      canvas.removeEventListener("touchstart",ts);
      canvas.removeEventListener("touchmove",tm);
      window.removeEventListener("touchend",te);
    };
  }, []);

  // ── Power toggle ──────────────────────────────────────────────────────────

  const togglePower = useCallback((next) => {
    setOn(next); playClick(); controlHum(next);
  }, [playClick, controlHum]);

  // ── Image processing ──────────────────────────────────────────────────────

  const processPhoto = useCallback((dataUrl) => {
    setProcessing(true);
    setNormPts([]);
    const img = new Image();
    img.onload = () => {
      // Process at max 900px wide for speed
      const maxW = 900;
      const pW = Math.min(img.naturalWidth, maxW);
      const pH = Math.round(img.naturalHeight * pW / img.naturalWidth);
      const tmp = document.createElement("canvas");
      tmp.width = pW; tmp.height = pH;
      const tCtx = tmp.getContext("2d", { willReadFrequently: true });
      tCtx.drawImage(img, 0, 0, pW, pH);
      const imgData = tCtx.getImageData(0, 0, pW, pH);
      const pts = detectRoofline(imgData, pW, pH);
      setNormPts(pts.map(p => ({ x: p.x / pW, y: p.y / pH })));
      setProcessing(false);
      setOn(true);
      controlHum(true);
    };
    img.src = dataUrl;
  }, [controlHum]);

  // ── Glow rendering ────────────────────────────────────────────────────────

  const renderGlow = useCallback(() => {
    const canvas = overlayRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !img.complete || !photo) return;

    const rect = canvas.getBoundingClientRect();
    const cW = Math.round(rect.width), cH = Math.round(rect.height);
    if (!cW || !cH) return;

    // Only resize canvas pixels if dimensions changed
    if (canvas.width !== cW || canvas.height !== cH) {
      canvas.width = cW; canvas.height = cH;
    }

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, cW, cH);

    if (!on || normPts.length < 8) return;

    const iW = img.naturalWidth, iH = img.naturalHeight;
    if (!iW || !iH) return;

    // Map normalized image-space points → canvas pixels (accounting for object-fit: cover)
    const mapped = normPts
      .map(p => toCanvas(p.x, p.y, iW, iH, cW, cH))
      .filter(p => p.x >= -60 && p.x <= cW + 60 && p.y >= -30 && p.y <= cH + 30);

    if (mapped.length < 6) return;

    const segments = groupSegments(mapped);
    const alpha = intensity / 100;
    for (const seg of segments) drawGlowSegment(ctx, seg, color, alpha);
  }, [on, color, intensity, normPts, photo]);

  // Keep ref in sync
  renderRef.current = renderGlow;

  // Re-render whenever state changes
  useEffect(() => { renderGlow(); }, [renderGlow]);

  // Re-render on canvas resize (stable observer — uses ref)
  useEffect(() => {
    const canvas = overlayRef.current; if (!canvas) return;
    const ro = new ResizeObserver(() => renderRef.current?.());
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []); // intentionally empty — uses renderRef

  // ── File loading ──────────────────────────────────────────────────────────

  const loadFile = useCallback((file) => {
    if (!file?.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setPhoto(e.target.result);
      processPhoto(e.target.result);
    };
    reader.readAsDataURL(file);
  }, [processPhoto]);

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDropping(false);
    loadFile(e.dataTransfer.files[0]);
  }, [loadFile]);

  const removePhoto = useCallback(() => {
    setPhoto(null); setNormPts([]); togglePower(false);
    if (fileRef.current) fileRef.current.value = "";
  }, [togglePower]);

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
          /* ── Photo with canvas glow overlay ── */
          <div className="absolute inset-0 bg-black overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={photo}
              alt="Your house"
              className="w-full h-full object-cover select-none"
              style={{ opacity: on ? 1 : 0.5, transition: "opacity 0.9s ease" }}
              onLoad={() => renderRef.current?.()}
            />

            {/* Glow canvas — screen blend so it adds light, not cover */}
            <canvas
              ref={overlayRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ mixBlendMode: "screen" }}
            />

            {/* Soft ambient area glow */}
            {on && (
              <div
                className="absolute inset-0 pointer-events-none transition-all duration-700"
                style={{
                  background: `radial-gradient(ellipse 100% 45% at 50% 0%, ${color}18 0%, transparent 60%)`,
                  mixBlendMode: "screen",
                }}
              />
            )}

            {/* Processing overlay */}
            {processing && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-10">
                <div className="text-center">
                  <Loader2 className="w-12 h-12 animate-spin text-gold mx-auto mb-3" />
                  <p className="text-white font-bold text-sm">Detecting roofline…</p>
                  <p className="text-white/40 text-xs mt-1">Analysing edges</p>
                </div>
              </div>
            )}

            {/* Overlay controls */}
            <button
              type="button" onClick={removePhoto}
              className="absolute top-24 left-6 z-20 flex items-center gap-2 bg-black/55 backdrop-blur-sm text-white/70 hover:text-white text-xs font-bold px-4 py-2 rounded-full border border-white/10 hover:border-white/30 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" /> Change Photo
            </button>

            <div className="absolute top-24 right-6 z-20 flex items-center gap-2 bg-black/55 backdrop-blur-sm px-4 py-2 rounded-full border border-white/10">
              <span
                className="w-2 h-2 rounded-full transition-all duration-700"
                style={{ backgroundColor: on ? color : "#555", boxShadow: on ? `0 0 8px ${color}` : "none" }}
              />
              <span className="text-xs font-bold text-white/70">{on ? "LEDs Active" : "System Off"}</span>
            </div>
          </div>
        ) : (
          /* ── Demo SVG + upload prompt ── */
          <>
            <HouseScene color={color} on={on} />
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
                  We&apos;ll detect your roofline and render LED lighting<br />
                  directly on your real home — just like the real install.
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
                  {processing
                    ? <Loader2 className="w-5 h-5 text-gold animate-spin" />
                    : <Home className="w-5 h-5 text-white" />}
                </span>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider font-bold">Location</p>
                  <p className="text-sm font-bold leading-tight">
                    {photo ? (processing ? "Detecting…" : "Your Home") : "Demo House"}
                  </p>
                </div>
              </div>
              {photo && !processing && (
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="text-xs text-gold font-bold border border-gold/30 px-3 py-1.5 rounded-full hover:bg-gold/10 transition-colors">
                  Change
                </button>
              )}
            </div>

            {/* Power toggle */}
            <div className="bg-zinc-900 rounded-3xl p-5 mb-4 flex items-center justify-between border border-zinc-800">
              <div>
                <h3 className="font-display font-bold text-base mb-0.5">System Power</h3>
                <p className="text-xs font-medium transition-colors duration-500"
                  style={{ color: on ? color : "#9ca3af" }}>
                  {on ? "Active & Synced" : "Currently OFF"}
                </p>
              </div>
              <input type="checkbox" className={styles.toggle} checked={on}
                onChange={(e) => togglePower(e.target.checked)}
                aria-label="Toggle lighting power" />
            </div>

            {/* Intensity slider — visible when photo loaded */}
            {photo && (
              <div className="bg-zinc-900 rounded-3xl p-5 mb-4 border border-zinc-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-gold" />
                    <span className="text-xs text-gray-400 uppercase tracking-widest font-bold">Brightness</span>
                  </div>
                  <span className="text-xs font-bold tabular-nums"
                    style={{ color: on ? color : "#6b7280" }}>{intensity}%</span>
                </div>
                <input
                  type="range" min="15" max="100" value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                  className="w-full h-1.5 rounded-full cursor-pointer disabled:opacity-40"
                  style={{ accentColor: color }}
                  disabled={!on}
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
                  <p className="text-xs text-gray-500 mt-0.5">Simulate LED lighting on your home</p>
                </div>
              </button>
            )}

            {/* Color presets */}
            <h4 className="text-xs text-gray-500 uppercase tracking-widest font-bold mb-3 ml-1">Quick Presets</h4>
            <div className="grid grid-cols-2 gap-3 mb-5">
              {PRESETS.map((p) => (
                <button key={p.label} type="button"
                  onClick={() => { setColor(p.color); togglePower(true); }}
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
                  className="rounded-full cursor-crosshair relative z-10 transition-opacity duration-300"
                  style={{ opacity: on ? 1 : 0.4, touchAction: "none",
                    boxShadow: "0 0 30px rgba(0,0,0,0.5)" }} />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border-4 border-zinc-900 z-20 transition-all duration-300"
                  style={{
                    backgroundColor: on ? color : "#333",
                    boxShadow: on ? `0 0 22px ${color}, inset 0 2px 8px rgba(0,0,0,0.6)` : "inset 0 2px 8px rgba(0,0,0,0.6)",
                  }} />
              </div>
              <p className="text-[10px] text-zinc-600 mt-4 text-center max-w-[190px] leading-relaxed">
                Drag to pick your architectural lighting color.
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
