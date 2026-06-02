"use client";

/**
 * Self-contained night-house scene. Replaces the original simulator's missing
 * raster background photo so the roofline LEDs always align precisely and the
 * page never shows a broken image.
 *
 * Props:
 *  - color: active LED color (CSS color string)
 *  - on:    whether the lighting system is powered
 */
export default function HouseScene({ color = "#cba35c", on = false }) {
  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      style={{ display: "block" }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0b1020" />
          <stop offset="45%" stopColor="#10172e" />
          <stop offset="100%" stopColor="#1a2138" />
        </linearGradient>
        <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(220,230,255,0.55)" />
          <stop offset="100%" stopColor="rgba(220,230,255,0)" />
        </radialGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#11151f" />
          <stop offset="100%" stopColor="#080a10" />
        </linearGradient>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2a2e3a" />
          <stop offset="100%" stopColor="#1c2029" />
        </linearGradient>
        <linearGradient id="wallDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#21252f" />
          <stop offset="100%" stopColor="#15181f" />
        </linearGradient>
        <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#161922" />
          <stop offset="100%" stopColor="#0e1016" />
        </linearGradient>
        <radialGradient id="windowGlow" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#ffe6b0" />
          <stop offset="100%" stopColor="#c89a4a" />
        </radialGradient>

        <filter id="ledGlow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="9" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Sky + moon + stars */}
      <rect x="0" y="0" width="1600" height="900" fill="url(#sky)" />
      <circle cx="1280" cy="170" r="220" fill="url(#moonGlow)" />
      <circle cx="1280" cy="170" r="55" fill="#eef2ff" opacity="0.9" />
      <g fill="#ffffff">
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.o} />
        ))}
      </g>

      {/* Ground */}
      <rect x="0" y="650" width="1600" height="250" fill="url(#ground)" />

      {/* ---- Garage block (left) ---- */}
      <rect x="140" y="430" width="360" height="230" fill="url(#wallDark)" />
      <polygon points="120,430 320,330 520,430" fill="url(#roof)" />
      {/* garage door */}
      <rect x="190" y="470" width="260" height="190" rx="6" fill="#11141b" />
      <g stroke="#2c3140" strokeWidth="2">
        <line x1="190" y1="510" x2="450" y2="510" />
        <line x1="190" y1="550" x2="450" y2="550" />
        <line x1="190" y1="590" x2="450" y2="590" />
        <line x1="190" y1="630" x2="450" y2="630" />
      </g>

      {/* ---- Main house block (center-right) ---- */}
      <rect x="500" y="380" width="640" height="280" fill="url(#wall)" />
      <polygon points="480,380 820,210 1160,380" fill="url(#roof)" />

      {/* Lit windows */}
      <g>
        <rect x="560" y="430" width="90" height="120" rx="6" fill="url(#windowGlow)" opacity="0.85" />
        <rect x="700" y="430" width="90" height="120" rx="6" fill="url(#windowGlow)" opacity="0.7" />
        {/* Front door */}
        <rect x="850" y="470" width="110" height="190" rx="6" fill="#0e1117" />
        <rect x="868" y="490" width="74" height="120" rx="4" fill="url(#windowGlow)" opacity="0.55" />
        <circle cx="930" cy="565" r="4" fill="#cba35c" />
        <rect x="1010" y="430" width="90" height="120" rx="6" fill="url(#windowGlow)" opacity="0.8" />
      </g>

      {/* Porch posts */}
      <g fill="#191d26">
        <rect x="830" y="560" width="14" height="100" />
        <rect x="966" y="560" width="14" height="100" />
      </g>

      {/* ---- LED roofline strips ---- */}
      <g
        stroke={color}
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
        filter="url(#ledGlow)"
        style={{
          color,
          opacity: on ? 0.95 : 0,
          transition: "opacity 0.5s ease, stroke 0.2s ease",
        }}
      >
        {/* Main gable */}
        <polyline points="480,380 820,210 1160,380" />
        {/* Main eave line */}
        <line x1="500" y1="382" x2="1140" y2="382" />
        {/* Garage gable */}
        <polyline points="120,430 320,330 520,430" />
        {/* Garage eave */}
        <line x1="140" y1="432" x2="500" y2="432" />
        {/* Right side trim down */}
        <line x1="1140" y1="382" x2="1140" y2="640" />
      </g>

      {/* Soft color spill on the ground when on */}
      <ellipse
        cx="640"
        cy="668"
        rx="620"
        ry="46"
        fill={color}
        style={{
          opacity: on ? 0.18 : 0,
          filter: "blur(26px)",
          transition: "opacity 0.6s ease",
        }}
      />
    </svg>
  );
}

const STARS = [
  { x: 120, y: 90, r: 1.6, o: 0.9 },
  { x: 300, y: 140, r: 1.1, o: 0.7 },
  { x: 460, y: 70, r: 1.8, o: 0.8 },
  { x: 640, y: 120, r: 1.2, o: 0.6 },
  { x: 780, y: 60, r: 1.5, o: 0.85 },
  { x: 960, y: 110, r: 1, o: 0.6 },
  { x: 1120, y: 80, r: 1.7, o: 0.9 },
  { x: 1460, y: 130, r: 1.3, o: 0.7 },
  { x: 1540, y: 60, r: 1.1, o: 0.6 },
  { x: 220, y: 230, r: 1, o: 0.5 },
  { x: 1380, y: 250, r: 1.2, o: 0.6 },
  { x: 70, y: 180, r: 1.4, o: 0.7 },
];
