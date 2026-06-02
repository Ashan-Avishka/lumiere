/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        gold: {
          DEFAULT: "#cba35c",
          light: "#dac18a",
          dark: "#b79353",
        },
        ink: "var(--color-ink)",
        surface: "var(--color-bg)",
        inset: "var(--color-inset)",
        card: "var(--color-card)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-outfit)", "system-ui", "sans-serif"],
      },
      maxWidth: {
        "8xl": "1400px",
      },
      boxShadow: {
        skeuo: "18px 18px 40px #d9dadd, -18px -18px 40px #ffffff",
        "skeuo-hover": "25px 25px 50px #d1d2d5, -25px -25px 50px #ffffff",
        "skeuo-inner": "inset 8px 8px 16px #dce0e3, inset -8px -8px 16px #ffffff",
        "skeuo-btn": "6px 6px 14px #d9dadd, -6px -6px 14px #ffffff",
        "skeuo-primary": "6px 6px 15px #d9dadd, -6px -6px 15px #ffffff",
        "input-inset": "inset 4px 4px 8px #dce0e3, inset -4px -4px 8px #ffffff",
        ring: "10px 10px 30px #d9dadd, -10px -10px 30px #ffffff",
      },
      keyframes: {
        "ambient-1": {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "33%": { transform: "translate(15%, -10%) scale(1.1)" },
          "66%": { transform: "translate(-10%, 12%) scale(0.95)" },
        },
        "ambient-2": {
          "0%, 100%": { transform: "translate(0, 0) scale(1.05)" },
          "33%": { transform: "translate(-8%, 15%) scale(0.95)" },
          "66%": { transform: "translate(12%, -8%) scale(1.1)" },
        },
        "ambient-3": {
          "0%, 100%": { transform: "translate(0, 0) scale(1)" },
          "33%": { transform: "translate(8%, 12%) scale(1.08)" },
          "66%": { transform: "translate(-12%, -6%) scale(0.95)" },
        },
        "pulse-light": {
          "0%, 100%": { opacity: "0.5" },
          "50%": { opacity: "1" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-15px)" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(45px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "ambient-1": "ambient-1 25s infinite alternate ease-in-out",
        "ambient-2": "ambient-2 18s infinite alternate ease-in-out",
        "ambient-3": "ambient-3 22s infinite alternate ease-in-out",
        "pulse-light": "pulse-light 2s infinite ease-in-out",
        float: "float 6s ease-in-out infinite",
        "fade-up": "fade-up 1s cubic-bezier(0.2,0.8,0.2,1) forwards",
      },
    },
  },
  plugins: [],
};
