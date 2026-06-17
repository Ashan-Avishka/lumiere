"use client";

import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

export default function ThemeToggle() {
  const { night, setNight } = useTheme();

  return (
    <button
      type="button"
      onClick={() => setNight((v) => !v)}
      aria-label={night ? "Switch to light mode" : "Switch to dark mode"}
      className="fixed bottom-6 right-6 z-50 w-12 h-12 skeuo-card !rounded-full flex items-center justify-center hover:scale-110 active:scale-95"
      style={{ transition: "transform 0.2s ease, box-shadow 0.4s ease" }}
    >
      {night ? (
        <Sun className="w-5 h-5 text-gold" style={{ transition: "opacity 0.3s" }} />
      ) : (
        <Moon className="w-5 h-5 text-ink" style={{ transition: "opacity 0.3s" }} />
      )}
    </button>
  );
}
