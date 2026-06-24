"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { Palette, Power, Gift, Briefcase, GlassWater, Lightbulb } from "lucide-react";
import Reveal from "./Reveal";

const COLORS = ["#cba35c", "#ff3366", "#33ccff", "#8a2be2"];

const SERVICE_CARDS = [
  { img: "/service_holiday.png", title: "Holiday Lighting", desc: "Custom seasonal glows.", Icon: Gift },
  { img: "/service_commercial.png", title: "Commercial", desc: "Elevate business fronts.", Icon: Briefcase },
  { img: "/service_patio.png", title: "Patio & Bistro", desc: "Warm cozy deck vibes.", Icon: GlassWater },
  { img: "/service_rgb.png", title: "Dynamic RGB", desc: "16M colors any time.", Icon: Palette },
  { img: "/indoor_1.png", title: "Indoor Lighting", desc: "Beautiful indoor ambiance.", Icon: Lightbulb },
];

export default function WhatWeDo({ hideHeader = false }) {
  const [color, setColor] = useState(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [animating, setAnimating] = useState(true);
  const [stepPx, setStepPx] = useState(0);
  const intervalRef = useRef(null);
  const sliderRef = useRef(null);

  useEffect(() => {
    const el = sliderRef.current;
    if (!el) return;
    const GAP = 24; // gap-6 = 1.5rem = 24px
    const measure = () => {
      const w = el.offsetWidth;
      const N = w < 640 ? 1 : w < 1024 ? 2 : 4;
      setStepPx((w + GAP) / N);
      setSlideIndex(0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const advance = useCallback(() => {
    setAnimating(true);
    setSlideIndex((i) => i + 1);
  }, []);

  useEffect(() => {
    intervalRef.current = setInterval(advance, 3200);
    return () => clearInterval(intervalRef.current);
  }, [advance]);

  function handleTransitionEnd() {
    if (slideIndex >= SERVICE_CARDS.length) {
      setAnimating(false);
      setSlideIndex(0);
    }
  }

  const active = !!color;
  const cardGlow = active
    ? {
        boxShadow: `0 40px 80px rgba(0,0,0,0.5), 0 0 100px ${color}40`,
        borderColor: `${color}30`,
      }
    : undefined;

  return (
    <section
      id="what-we-do"
      className="py-16 sm:py-24 md:py-32 px-6 relative z-40 bg-white shadow-[0_-20px_50px_rgba(0,0,0,0.02)] rounded-[3rem] mt-[-2rem]"
    >
      {!hideHeader && (
        <Reveal className="max-w-8xl mx-auto text-center space-y-4 mb-12 sm:mb-16 md:mb-20">
          <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-2 px-4 py-2 skeuo-card !rounded-full bg-surface">
            Capabilities
          </div>
          <h2 className="font-display text-4xl lg:text-6xl font-bold tracking-tight text-ink">
            What We Do
          </h2>
          <p className="text-gray-500 max-w-2xl mx-auto text-xl pt-2">
            One system. Infinite possibilities. Total control beautifully
            encapsulated.
          </p>
        </Reveal>
      )}

      <div className="max-w-8xl mx-auto bg-surface p-4 sm:p-8 rounded-[3rem] border border-white skeuo-inner">
        <div className="bento-grid overflow-hidden -mb-2">
          {/* App preview block */}
          <Reveal
            className="bg-gradient-to-br from-[#18181b] to-[#09090b] col-span-12 lg:col-span-8 p-6 sm:p-8 md:p-12 flex flex-col justify-between overflow-hidden relative min-h-[380px] sm:min-h-[450px] transition-all duration-700 rounded-[2.5rem] shadow-[0_30px_60px_rgba(0,0,0,0.2)] border border-white/5"
            style={cardGlow}
          >
            <div
              className="absolute inset-0 z-0 pointer-events-none transition-all duration-1000 rounded-[2.5rem]"
              style={{
                filter: "blur(100px)",
                opacity: active ? 1 : 0,
                background: active
                  ? `radial-gradient(circle at 75% 75%, ${color}45 0%, ${color}00 80%)`
                  : undefined,
              }}
            />

            <div className="relative z-10 max-w-lg mb-8">
              <div className="inline-flex items-center gap-2 font-semibold text-gray-400 uppercase tracking-[0.15em] text-[10px] sm:text-xs mb-4">
                Smart Interaction
              </div>
              <h2 className="font-display text-3xl lg:text-5xl font-bold mb-4 text-white tracking-tight leading-tight">
                Total control,
                <br />
                beautifully simple.
              </h2>
              <p className="text-gray-400 text-base sm:text-lg font-light leading-relaxed">
                Our minimalist app brings 16 million colors and thousands of
                animations to your fingertips, wrapped in a pure native
                experience.
              </p>
            </div>

            {/* Abstract phone embed with reactive glow ring */}
            <div className="self-end -mr-8 -mb-16 sm:-mr-4 sm:-mb-24 z-10 w-48 sm:w-64 md:w-80 h-[320px] sm:h-[400px] bg-surface rounded-[2.5rem] border-[8px] border-white shadow-[0_30px_60px_rgba(0,0,0,0.1)] relative overflow-hidden skeuo-inner rotate-[5deg] hover:rotate-[2deg] transition-transform duration-700">
              <div className="absolute top-0 w-32 h-6 bg-white left-1/2 -translate-x-1/2 rounded-b-[1rem] shadow-sm z-20" />
              <div className="w-full h-full p-6 pt-16 flex flex-col relative z-10">
                <p className="text-[10px] uppercase tracking-widest text-gold font-bold mb-1 text-center">
                  Color Tuning
                </p>
                <h4 className="font-display font-bold text-lg mb-10 text-center text-ink">
                  Front Elevation
                </h4>

                <div
                  className="w-40 h-40 rounded-full bg-white shadow-ring mx-auto flex items-center justify-center p-2 transition-all duration-700"
                  style={
                    active
                      ? {
                          boxShadow: `inset 4px 4px 10px rgba(0,0,0,0.05), 0 0 45px ${color}`,
                        }
                      : undefined
                  }
                >
                  <div className="w-full h-full rounded-full bg-surface shadow-[inset_8px_8px_16px_#dce0e3,inset_-8px_-8px_16px_#ffffff] flex items-center justify-center border border-white">
                    <Power
                      className="w-8 h-8 transition-colors duration-700"
                      style={{
                        color: active ? color : "#d1d5db",
                        filter: active ? `drop-shadow(0 0 12px ${color})` : "none",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Live Symphony color dots */}
          <Reveal
            className="bg-gradient-to-br from-[#18181b] to-[#09090b] col-span-12 lg:col-span-4 p-6 sm:p-8 md:p-12 flex flex-col items-center justify-center rounded-[2.5rem] shadow-[0_30px_60px_rgba(0,0,0,0.2)] border border-white/5 relative overflow-hidden transition-all duration-700"
            style={cardGlow}
          >
            <div
              className="absolute inset-0 z-0 pointer-events-none transition-all duration-1000 rounded-[2.5rem]"
              style={{
                filter: "blur(100px)",
                opacity: active ? 1 : 0,
                background: active
                  ? `radial-gradient(circle at center, ${color}35 0%, ${color}00 80%)`
                  : undefined,
              }}
            />

            <div className="text-center mb-10 relative z-10">
              <div className="w-16 h-16 bg-[#27272a] rounded-full flex items-center justify-center mx-auto mb-6 text-gold shadow-inner">
                <Palette />
              </div>
              <h3 className="font-display text-2xl font-bold mb-3 text-white">
                Live Symphony
              </h3>
              <p className="text-sm text-gray-400 font-light">
                Tap a color below to see the skeuomorphic ring react seamlessly.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-5 relative z-10">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor((prev) => (prev === c ? null : c))}
                  aria-label={`Set lighting color ${c}`}
                  aria-pressed={color === c}
                  className="w-14 h-14 rounded-full transition-all duration-200 hover:scale-110 active:scale-90 border border-white/10"
                  style={{
                    backgroundColor: c,
                    boxShadow: color === c ? `0 0 0 3px white, 0 10px 30px ${c}80` : `0 10px 25px ${c}4d`,
                    transform: color === c ? "scale(1.15)" : undefined,
                  }}
                />
              ))}
              {active && (
                <button
                  type="button"
                  onClick={() => setColor(null)}
                  aria-label="Turn off lighting"
                  className="w-14 h-14 rounded-full transition-all duration-200 hover:scale-110 active:scale-90 bg-zinc-800 border border-white/20 flex items-center justify-center text-white/60 hover:text-white hover:bg-zinc-700"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
            </div>
            {active && (
              <p className="text-xs text-gray-500 mt-4 relative z-10">Tap the × to turn off</p>
            )}
          </Reveal>

          {/* Service cards slider */}
          <Reveal className="col-span-12 mb-5">
            <div ref={sliderRef} >
              <div
                className="flex gap-6"
                style={{
                  transform: `translateX(-${slideIndex * stepPx}px)`,
                  transition: animating ? "transform 0.7s ease-in-out" : "none",
                }}
                onTransitionEnd={handleTransitionEnd}
              >
                {[...SERVICE_CARDS, ...SERVICE_CARDS].map(({ img, title, desc, Icon }, i) => (
                  <div
                    key={`${title}-${i}`}
                    className="skeuo-card p-3 sm:p-4 group cursor-pointer overflow-hidden relative shrink-0 flex items-end"
                    style={{
                      width: stepPx > 0 ? `${stepPx - 24}px` : "calc(25% - 18px)",
                      height: stepPx > 0 ? `${stepPx - 24}px` : "calc(25vw - 18px)",
                    }}
                  >
                    <div className="absolute inset-3 sm:inset-4 rounded-[1.5rem] sm:rounded-[2rem] overflow-hidden bg-gray-100">
                      <Image
                        src={img}
                        alt={title}
                        fill
                        sizes="(max-width: 768px) 100vw, 25vw"
                        className="object-cover group-hover:scale-110 transition-transform duration-1000"
                      />
                    </div>
                    <div className="absolute inset-3 sm:inset-4 bg-gradient-to-t from-black/50 via-transparent to-transparent z-10 pointer-events-none rounded-[1.5rem] sm:rounded-[2rem]" />
                    <div className="relative z-20 bg-white/90 backdrop-blur-xl p-3 sm:p-5 rounded-[1.25rem] sm:rounded-[2rem] w-full shadow-2xl border-[1.5px] border-white/40 m-1.5 sm:m-2 mt-auto">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-bold text-ink text-sm sm:text-base truncate">{title}</h4>
                          <p className="text-[9px] sm:text-[10px] text-gray-500 font-light">{desc}</p>
                        </div>
                        <span className="w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center skeuo-inner !rounded-full bg-inset shrink-0">
                          <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gold" />
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Dot indicators */}
            <div className="flex justify-center gap-2 mt-5">
              {SERVICE_CARDS.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to slide ${i + 1}`}
                  onClick={() => { setAnimating(true); setSlideIndex(i); }}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    (slideIndex % SERVICE_CARDS.length) === i
                      ? "w-6 bg-gold"
                      : "w-1.5 bg-gray-300"
                  }`}
                />
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
