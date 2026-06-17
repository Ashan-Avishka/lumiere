"use client";

import Image from "next/image";
import { Lightbulb } from "lucide-react";
import Reveal from "./Reveal";

const INDOOR_CARDS = [
  { img: "/indoor_1.png", title: "Under Cabinet", desc: "Clean task lighting." },
  { img: "/indoor_2.png", title: "Cove Lighting", desc: "Ambient ceiling glow." },
  { img: "/indoor_3.png", title: "Accent Walls", desc: "Highlight any space." },
  { img: "/indoor_4.png", title: "Living Room", desc: "Warm cozy ambiance." },
  { img: "/indoor_5.png", title: "Dining & Kitchen", desc: "Perfect mood lighting." },
];

export default function IndoorLightingCarousel() {
  const cards = [...INDOOR_CARDS, ...INDOOR_CARDS];

  return (
    <div className="mt-16 pt-16 border-t border-white/60">
      <Reveal className="text-center space-y-4 mb-12">
        <div className="inline-flex items-center gap-2 font-bold text-gold uppercase tracking-[0.15em] text-xs mb-2 px-4 py-2 skeuo-card !rounded-full bg-surface">
          Indoor Lighting
        </div>
        <h3 className="font-display text-3xl lg:text-5xl font-bold tracking-tight text-ink">
          Indoor Lighting
        </h3>
        <p className="text-gray-500 max-w-xl mx-auto text-lg pt-2">
          Beautiful permanent light for every room inside your home.
        </p>
      </Reveal>

      <div className="overflow-hidden relative">
        {/* Fade edges */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-20 z-10 bg-gradient-to-r from-white to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-20 z-10 bg-gradient-to-l from-white to-transparent" />

        <div
          className="flex gap-6 animate-carousel hover:[animation-play-state:paused]"
          style={{ width: `calc(10 * (280px + 1.5rem))` }}
        >
          {cards.map(({ img, title, desc }, i) => (
            <div
              key={`${title}-${i}`}
              className="skeuo-card p-4 group cursor-pointer overflow-hidden relative shrink-0 flex items-end"
              style={{ width: "280px", minHeight: "320px" }}
            >
              <div className="absolute inset-4 rounded-[2rem] overflow-hidden bg-gray-100">
                <Image
                  src={img}
                  alt={title}
                  fill
                  sizes="280px"
                  className="object-cover group-hover:scale-110 transition-transform duration-1000"
                />
              </div>
              <div className="absolute inset-4 bg-gradient-to-t from-black/50 via-transparent to-transparent z-10 pointer-events-none rounded-[2rem]" />
              <div className="relative z-20 bg-white/90 backdrop-blur-xl p-5 rounded-[2rem] w-full shadow-2xl border-[1.5px] border-white/40 m-2 mt-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-ink text-base">{title}</h4>
                    <p className="text-[10px] text-gray-500 font-light">{desc}</p>
                  </div>
                  <span className="w-9 h-9 rounded-full flex items-center justify-center skeuo-inner !rounded-full bg-inset">
                    <Lightbulb className="w-3.5 h-3.5 text-gold" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
