"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

export default function Preloader() {
  const [hidden, setHidden] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const t1 = setTimeout(() => setHidden(true), 1400);
    const t2 = setTimeout(() => {
      setGone(true);
      document.body.style.overflow = "";
    }, 2400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      document.body.style.overflow = "";
    };
  }, []);

  if (gone) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100000] bg-surface flex items-center justify-center transition-opacity duration-1000 ${
        hidden ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="relative w-[120px] h-[240px] border-[6px] border-[#e2e4e8] rounded-[2.5rem] flex items-center justify-center bg-[#fdfdfd] skeuo-card !shadow-skeuo">
        <div className="relative w-full h-full bg-surface rounded-[2rem] flex items-center justify-center flex-col z-10 overflow-hidden skeuo-inner border-[4px] border-white">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[40px] h-[14px] bg-[#e2e4e8] rounded-b-xl z-20" />
          <div className="relative flex flex-col items-center justify-center h-full w-full">
            <div className="absolute w-16 h-16 rounded-full border-t-[3px] border-r-[3px] border-transparent border-t-gold border-r-gold animate-spin z-10" />
            <div className="w-16 h-16 rounded-full border-[3px] border-[#e2e4e8] shadow-inner absolute z-0" />
            <Sparkles className="w-6 h-6 text-gold relative z-20 animate-pulse-light" />
          </div>
          <p className="absolute bottom-6 text-[10px] uppercase tracking-[0.2em] font-bold text-gray-400 animate-pulse text-center w-full">
            Syncing
          </p>
        </div>
      </div>
    </div>
  );
}
