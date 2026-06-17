"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  Sparkles, Home, UploadCloud, Trash2, SlidersHorizontal,
  Loader2, Pencil, Check, RotateCcw,
} from "lucide-react";
import HouseScene from "@/components/HouseScene";
import {
  normToCanvas, canvasToNorm, simplifyPoints, nearestInsertIndex,
} from "@/lib/roofGeometry.mjs";
import styles from "./simulator.module.css";

// ─────────────────────────────────────────────────────────────────────────────
// Roofline auto-detection (Sobel edges → highest strong edge per column)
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
      const gx = -g(x-1,y-1) + g(x+1,y-1) - 2*g(x-1,y) + 2*g(x+1,y) - g(x-1,y+1) + g(x+1,y+1);
      const gy = -g(x-1,y-1) - 2*g(x,y-1) - g(x+1,y-1) + g(x-1,y+1) + 2*g(x,y+1) + g(x+1,y+1);
      out[y * w + x] = Math.min(255, Math.sqrt(gx * gx + gy * gy));
    }
  }
  return out;
}

function detectRoofline(imgData, w, h) {
  const edges = sobelEdges(imgData.data, w, h);
  const hLimit = Math.floor(h * 0.8);
  let sum = 0, n = 0;
  for (let y = 0; y < hLimit; y++)
    for (let x = 0; x < w; x++) { sum += edges[y * w + x]; n++; }
  const mean = sum / n;
  const threshold = Math.max(22, mean * 2.2);

  const raw = [];
  const step = 2;
  for (let x = step; x < w - step; x += step) {
    let bestY = -1, bestStr = 0;
    for (let y = Math.floor(h * 0.03); y < hLimit; y++) {
      const s = edges[y * w + x];
      if (s > threshold) {
        if (bestY === -1) { bestY = y; bestStr = s; }
        else if (s > bestStr && y - bestY < 14) { bestY = y; bestStr = s; }
        else break;
      }
    }
    if (bestY > -1 && bestStr > threshold) raw.push({ x, y: bestY });
  }
  if (raw.length < 6) return raw;

  const med = raw.map((p, i) => {
    const lo = Math.max(0, i - 10), hi = Math.min(raw.length - 1, i + 10);
    const ys = raw.slice(lo, hi + 1).map(q => q.y).sort((a, b) => a - b);
    return { x: p.x, y: ys[Math.floor(ys.length / 2)] };
  });

  return med.filter((p, i) => {
    if (i < 4 || i > med.length - 5) return true;
    const nb = med.slice(Math.max(0, i - 4), i + 5).map(q => q.y);
    const avg = nb.reduce((a, b) => a + b, 0) / nb.length;
    return Math.abs(p.y - avg) < 28;
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Glow rendering (canvas with mix-blend-mode: screen)
// ─────────────────────────────────────────────────────────────────────────────

function drawGlowSegment(ctx, pts, color, alpha) {
  if (pts.length < 2) return;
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
  ctx.strokeStyle = color;
  ctx.shadowColor = color;

  ctx.globalAlpha = 0.08 * alpha; ctx.lineWidth = 55; ctx.shadowBlur = 0;  stroke();
  ctx.globalAlpha = 0.18 * alpha; ctx.lineWidth = 28; ctx.shadowBlur = 25; stroke();
  ctx.globalAlpha = 0.40 * alpha; ctx.lineWidth = 12; ctx.shadowBlur = 14; stroke();
  ctx.globalAlpha = 0.75 * alpha; ctx.lineWidth = 5;  ctx.shadowBlur = 8;  stroke();

  ctx.globalAlpha = 0.92 * alpha; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.shadowBlur = 6; stroke();

  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 1.0 * alpha;
  ctx.shadowBlur = 10;
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x, dy = pts[i].y - pts[i - 1].y;
    acc += Math.sqrt(dx * dx + dy * dy);
    if (acc >= 9) {
      ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, 2.8, 0, Math.PI * 2); ctx.fill();
      acc = 0;
    }
  }
  ctx.restore();
}

// ─────────────────────────────────────────────────────────────────────────────

const PRESETS = [
  { color: "#ffdd99", shadow: "#cba35c", label: "Warm White" },
  { color: "#e8f4ff", shadow: "#99ccff", label: "Cool White" },
  { color: "#ff4488", shadow: "#ff3366", label: "Rose" },
  { color: "#33ccff", shadow: "#33ccff", label: "Arctic" },
];
const WHEEL_SIZE = 220;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const defaultLine = () =>
  Array.from({ length: 8 }, (_, i) => ({ x: 0.15 + (0.7 * i) / 7, y: 0.34 }));

export default function Simulator() {
  const [on, setOn] = useState(false);
  const [color, setColor] = useState("#ffdd99");
  const [photo, setPhoto] = useState(null);
  const [imgDims, setImgDims] = useState({ w: 0, h: 0 });
  const [points, setPoints] = useState([]);          // normalized 0-1 image space
  const [intensity, setIntensity] = useState(85);
  const [processing, setProcessing] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ w: 0, h: 0 });

  const sceneRef   = useRef(null);
  const phoneRef   = useRef(null);
  const wheelRef   = useRef(null);
  const fileRef    = useRef(null);
  const overlayRef = useRef(null);
  const audioRef   = useRef(null);
  const humRef     = useRef({ osc: null, gain: null });
  const renderRef  = useRef(null);
  const dragRef    = useRef({ index: null, moved: false });
  const suppressClickRef = useRef(false);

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

  // ── Parallax (desktop, no photo) ──────────────────────────────────────────
  useEffect(() => {
    if (typeof window === "undefined") return;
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

  // ── Power toggle ───────────────────────────────────────────────────────────
  const togglePower = useCallback((next) => {
    setOn(next); playClick(); controlHum(next);
  }, [playClick, controlHum]);

  // ── Auto-detect roofline on upload ─────────────────────────────────────────
  const processPhoto = useCallback((dataUrl) => {
    setProcessing(true);
    const img = new Image();
    img.onload = () => {
      setImgDims({ w: img.naturalWidth, h: img.naturalHeight });
      const maxW = 900;
      const pW = Math.min(img.naturalWidth, maxW);
      const pH = Math.round(img.naturalHeight * pW / img.naturalWidth);
      const tmp = document.createElement("canvas");
      tmp.width = pW; tmp.height = pH;
      const tCtx = tmp.getContext("2d", { willReadFrequently: true });
      tCtx.drawImage(img, 0, 0, pW, pH);
      const detected = detectRoofline(tCtx.getImageData(0, 0, pW, pH), pW, pH);
      const norm = detected.map((p) => ({ x: p.x / pW, y: p.y / pH }));
      const seed = norm.length >= 6 ? simplifyPoints(norm, 14) : defaultLine();
      setPoints(seed);
      setProcessing(false);
      setOn(true);
      controlHum(true);
    };
    img.src = dataUrl;
  }, [controlHum]);

  // ── Glow rendering ──────────────────────────────────────────────────────────
  const renderGlow = useCallback(() => {
    const canvas = overlayRef.current;
    if (!canvas || !photo) return;
    const rect = canvas.getBoundingClientRect();
    const cW = Math.round(rect.width), cH = Math.round(rect.height);
    if (!cW || !cH) return;
    if (canvas.width !== cW || canvas.height !== cH) { canvas.width = cW; canvas.height = cH; }

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, cW, cH);
    if (!on || points.length < 2 || !imgDims.w) return;

    const mapped = points.map((p) => normToCanvas(p.x, p.y, imgDims.w, imgDims.h, cW, cH));
    drawGlowSegment(ctx, mapped, color, intensity / 100);
  }, [on, color, intensity, points, photo, imgDims]);

  renderRef.current = renderGlow;
  useEffect(() => { renderGlow(); }, [renderGlow]);

  // Track canvas CSS size (for handle positioning) + redraw on resize.
  useEffect(() => {
    const canvas = overlayRef.current; if (!canvas) return;
    const ro = new ResizeObserver(() => {
      const rect = canvas.getBoundingClientRect();
      setCanvasSize({ w: rect.width, h: rect.height });
      renderRef.current?.();
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [photo]);

  // ── Point dragging (window-level so it survives leaving the handle) ─────────
  useEffect(() => {
    const move = (e) => {
      if (dragRef.current.index == null) return;
      const canvas = overlayRef.current; if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const n = canvasToNorm(e.clientX - rect.left, e.clientY - rect.top, imgDims.w, imgDims.h, rect.width, rect.height);
      dragRef.current.moved = true;
      const idx = dragRef.current.index;
      setPoints((prev) => prev.map((p, i) => (i === idx ? { x: clamp01(n.x), y: clamp01(n.y) } : p)));
    };
    const up = () => {
      if (dragRef.current.moved) suppressClickRef.current = true;
      dragRef.current = { index: null, moved: false };
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [imgDims]);

  const startDrag = useCallback((i) => (e) => {
    e.stopPropagation();
    dragRef.current = { index: i, moved: false };
  }, []);

  const removePoint = useCallback((i) => (e) => {
    e.stopPropagation();
    setPoints((prev) => (prev.length <= 2 ? prev : prev.filter((_, idx) => idx !== i)));
  }, []);

  const addPointFromEvent = useCallback((e) => {
    if (suppressClickRef.current) { suppressClickRef.current = false; return; }
    const canvas = overlayRef.current; if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const n = canvasToNorm(e.clientX - rect.left, e.clientY - rect.top, imgDims.w, imgDims.h, rect.width, rect.height);
    const np = { x: clamp01(n.x), y: clamp01(n.y) };
    setPoints((prev) => {
      const at = nearestInsertIndex(prev, np);
      const next = prev.slice();
      next.splice(at, 0, np);
      return next;
    });
  }, [imgDims]);

  // ── File loading ────────────────────────────────────────────────────────────
  const loadFile = useCallback((file) => {
    if (!file?.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setPhoto(e.target.result);
      setEditMode(false);
      processPhoto(e.target.result);
    };
    reader.readAsDataURL(file);
  }, [processPhoto]);

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDropping(false);
    loadFile(e.dataTransfer.files[0]);
  }, [loadFile]);

  const removePhoto = useCallback(() => {
    setPhoto(null); setPoints([]); setEditMode(false); setImgDims({ w: 0, h: 0 });
    togglePower(false);
    if (fileRef.current) fileRef.current.value = "";
  }, [togglePower]);

  const handlePositions = (photo && imgDims.w && canvasSize.w)
    ? points.map((p) => normToCanvas(p.x, p.y, imgDims.w, imgDims.h, canvasSize.w, canvasSize.h))
    : [];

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
              src={photo}
              alt="Your house"
              className="w-full h-full object-cover select-none"
              style={{
                filter: on ? "brightness(0.42) contrast(1.1) saturate(0.82)" : "none",
                transition: "filter 0.9s ease",
              }}
              onLoad={() => renderRef.current?.()}
            />

            {/* Night grade overlays (only when lights on) */}
            {on && (
              <>
                <div className="absolute inset-0 pointer-events-none transition-opacity duration-700"
                  style={{ background: "linear-gradient(180deg, rgba(8,14,34,0.55), rgba(10,16,40,0.32))", mixBlendMode: "multiply" }} />
                <div className="absolute inset-0 pointer-events-none"
                  style={{ background: "radial-gradient(ellipse 85% 65% at 50% 42%, transparent 55%, rgba(0,0,0,0.45))" }} />
                <div className="absolute inset-0 pointer-events-none transition-all duration-700"
                  style={{ background: `radial-gradient(ellipse 100% 45% at 50% 0%, ${color}22 0%, transparent 60%)`, mixBlendMode: "screen" }} />
              </>
            )}

            {/* Glow canvas (screen blend = adds light) */}
            <canvas
              ref={overlayRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ mixBlendMode: "screen" }}
            />

            {/* Interaction layer for adding points (edit mode only) */}
            {editMode && (
              <div
                className="absolute inset-0 z-10 cursor-crosshair"
                onClick={addPointFromEvent}
              />
            )}

            {/* Draggable handles (edit mode only) */}
            {editMode && handlePositions.map((c, i) => (
              <div
                key={i}
                className="absolute z-20"
                style={{ left: c.x, top: c.y, transform: "translate(-50%,-50%)", touchAction: "none" }}
              >
                <div
                  onPointerDown={startDrag(i)}
                  className="w-5 h-5 rounded-full bg-white/90 border-2 border-gold cursor-grab active:cursor-grabbing shadow-[0_0_10px_rgba(203,163,92,0.8)]"
                />
                {points.length > 2 && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={removePoint(i)}
                    aria-label="Remove point"
                    className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-black/80 text-white text-[10px] leading-none flex items-center justify-center border border-white/30 hover:bg-rose-600"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}

            {/* Processing overlay */}
            {processing && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-30">
                <div className="text-center">
                  <Loader2 className="w-12 h-12 animate-spin text-gold mx-auto mb-3" />
                  <p className="text-white font-bold text-sm">Detecting roofline…</p>
                  <p className="text-white/40 text-xs mt-1">You can adjust it after</p>
                </div>
              </div>
            )}

            {/* Top-left controls */}
            <button
              type="button" onClick={removePhoto}
              className="absolute top-24 left-6 z-30 flex items-center gap-2 bg-black/55 backdrop-blur-sm text-white/70 hover:text-white text-xs font-bold px-4 py-2 rounded-full border border-white/10 hover:border-white/30 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" /> Change Photo
            </button>

            {/* Edit-mode toolbar */}
            {editMode && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
                <span className="bg-black/65 backdrop-blur-sm text-white/80 text-xs font-bold px-4 py-2 rounded-full border border-white/10">
                  Drag points · tap empty to add · × to remove
                </span>
                <button
                  type="button" onClick={() => setPoints(defaultLine())}
                  className="bg-black/65 backdrop-blur-sm text-white/80 hover:text-white text-xs font-bold px-4 py-2 rounded-full border border-white/10 hover:border-white/30 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset line
                </button>
              </div>
            )}

            {/* Status pill */}
            <div className="absolute top-24 right-6 z-30 flex items-center gap-2 bg-black/55 backdrop-blur-sm px-4 py-2 rounded-full border border-white/10">
              <span className="w-2 h-2 rounded-full transition-all duration-700"
                style={{ backgroundColor: on ? color : "#555", boxShadow: on ? `0 0 8px ${color}` : "none" }} />
              <span className="text-xs font-bold text-white/70">{on ? "Night · Lights On" : "Daytime · Off"}</span>
            </div>
          </div>
        ) : (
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
                  We&apos;ll trace your roofline and light it up at night —<br />
                  right on your real home.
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
                <h3 className="font-display font-bold text-base mb-0.5">Night Mode</h3>
                <p className="text-xs font-medium transition-colors duration-500"
                  style={{ color: on ? color : "#9ca3af" }}>
                  {on ? "Lights On" : "Daytime"}
                </p>
              </div>
              <input type="checkbox" className={styles.toggle} checked={on}
                onChange={(e) => togglePower(e.target.checked)}
                aria-label="Toggle night lighting" />
            </div>

            {/* Adjust roofline */}
            {photo && (
              <button type="button" onClick={() => setEditMode((v) => !v)}
                className={`w-full rounded-3xl p-4 mb-4 flex items-center justify-center gap-2 font-bold text-sm transition-all border ${
                  editMode
                    ? "bg-gold text-white border-gold"
                    : "bg-zinc-900 text-white border-zinc-800 hover:border-gold/50"
                }`}>
                {editMode ? (<><Check className="w-4 h-4" /> Done Adjusting</>) : (<><Pencil className="w-4 h-4" /> Adjust Roofline</>)}
              </button>
            )}

            {/* Intensity slider */}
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
                  <p className="text-xs text-gray-500 mt-0.5">See LED lighting on your home at night</p>
                </div>
              </button>
            )}

            {/* Presets */}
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
                  className="rounded-full cursor-crosshair relative z-10"
                  style={{ touchAction: "none", boxShadow: "0 0 30px rgba(0,0,0,0.5)" }} />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border-4 border-zinc-900 z-20 transition-all duration-300"
                  style={{ backgroundColor: color, boxShadow: `0 0 22px ${color}, inset 0 2px 8px rgba(0,0,0,0.6)` }} />
              </div>
              <p className="text-[10px] text-zinc-600 mt-4 text-center max-w-[190px] leading-relaxed">
                Drag to pick your lighting color. Use “Adjust Roofline” to fine-tune placement.
              </p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
