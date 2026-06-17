"use client";

import Link from "next/link";
import Image from "next/image";
import { ShieldCheck, Star, Home, Award } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

const STATS = [
  { Icon: Home, value: "500+", label: "Homes Lit" },
  { Icon: Star, value: "4.9★", label: "Avg Rating" },
  { Icon: Award, value: "10yr", label: "Warranty" },
];

export default function Hero() {
  const { night, setNight } = useTheme();

  return (
    <section
      id="hero-interactive"
      className="relative min-h-[100svh] pt-28 pb-16 flex flex-col justify-center overflow-hidden bg-surface"
    >
      <div className="relative z-30 max-w-8xl mx-auto px-6 sm:px-12 w-full">
        <div className="grid md:grid-cols-2 items-center gap-12 lg:gap-20">
          {/* Left: content */}
          <div className="flex flex-col items-start text-left space-y-7">
            <div className="inline-flex items-center gap-2 font-semibold text-gold uppercase tracking-[0.15em] text-xs bg-white px-5 py-2.5 rounded-full w-max skeuo-card !shadow-skeuo-btn">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-gold" />
              </span>
              Permanent Elegance
            </div>

            <h1 className="font-display text-5xl sm:text-6xl lg:text-[5rem] font-bold leading-[1.05] tracking-tight text-ink">
              Redefining <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#d9ae62] to-[#b79353]">
                architectural
              </span>{" "}
              aesthetics.
            </h1>

            <p className="text-lg sm:text-xl text-gray-500 font-light max-w-lg leading-relaxed">
              Invisible during the day, breathtaking by night. Transform your
              property with a beautiful, minimalist smart lighting system.
            </p>

            <div className="flex flex-row items-center gap-3 w-full pt-2">
              <Link
                href="/#contact"
                className="skeuo-primary flex-1 sm:flex-none px-6 sm:px-10 py-3.5 sm:py-4 text-center text-sm sm:text-base font-bold shadow-xl"
              >
                Get an Estimate
              </Link>

              <button
                type="button"
                onClick={() => setNight((v) => !v)}
                aria-pressed={night}
                className="skeuo-card !rounded-full flex-1 sm:flex-none px-4 sm:px-8 py-3.5 sm:py-4 text-center text-sm font-bold group flex items-center justify-center gap-2 sm:gap-4 bg-white"
              >
                <span
                  className={`w-11 h-6 rounded-full relative shadow-inner p-1 transition-colors duration-300 ${
                    night ? "bg-gold" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`w-4 h-4 bg-white rounded-full shadow-md block transition-transform duration-300 ${
                      night ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </span>
                <span className="uppercase tracking-widest text-gray-600 group-hover:text-ink transition-colors whitespace-nowrap">
                  {night ? "Day Mode" : "Night Mode"}
                </span>
              </button>
            </div>

            {/* Social proof stats */}
            <div className="flex items-center gap-6 pt-4 border-t border-gray-100 w-full">
              {STATS.map(({ Icon, value, label }) => (
                <div key={label} className="flex items-center gap-2.5">
                  <span className="w-9 h-9 skeuo-inner !rounded-xl flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-gold" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-ink leading-none">{value}</p>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-0.5">{label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: image showcase */}
          <div className="relative w-full aspect-[4/3] rounded-[2.5rem] overflow-hidden skeuo-card !p-2 bg-white border-[4px] border-white group">
            <div className="absolute inset-2 rounded-[2.3rem] overflow-hidden bg-black">
              <Image
                src="/hero_after.png"
                alt="Property illuminated at night"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover z-10"
              />
              <Image
                src="/hero_day.png"
                alt="Property during the day"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 50vw"
                className={`object-cover transition-opacity duration-1000 ease-in-out z-20 ${
                  night ? "opacity-0" : "opacity-100"
                }`}
              />
              <div
                className={`absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent transition-opacity duration-1000 z-30 pointer-events-none ${
                  night ? "opacity-100" : "opacity-0"
                }`}
              />
            </div>

            {/* Status badge */}
            <div className="absolute top-6 right-6 bg-white/95 backdrop-blur-sm p-3 rounded-2xl skeuo-card !shadow-md flex items-center gap-3 rotate-1 z-40 border border-gray-100/80">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center skeuo-inner !rounded-full transition-all ${
                  night ? "text-gold" : "text-gold/70"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
              </span>
              <div>
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest text-left">
                  System Status
                </p>
                <p className="text-xs font-bold text-ink">
                  {night ? "Active & Synced" : "Invisible"}
                </p>
              </div>
            </div>

            {/* Night mode indicator */}
            {night && (
              <div className="absolute bottom-6 left-6 z-40 flex items-center gap-2 bg-black/60 backdrop-blur-sm px-4 py-2 rounded-full">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-gold" />
                </span>
                <span className="text-[11px] font-bold text-white/90 tracking-wider">LIVE</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
