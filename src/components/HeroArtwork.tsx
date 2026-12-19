import React from 'react';

export const HeroArtwork: React.FC = () => {
  return (
    <div className="relative w-full h-full min-h-[300px] lg:min-h-[410px] flex items-center justify-center select-none overflow-hidden rounded-2xl">
      {/* Soft ambient halos */}
      <div
        className="pointer-events-none absolute -inset-6 rounded-full blur-3xl opacity-55"
        style={{
          background:
            'radial-gradient(circle at 52% 46%, rgba(49,92,255,0.45) 0%, rgba(135,62,255,0.28) 38%, rgba(53,217,255,0.12) 58%, rgba(5,11,28,0) 76%)',
        }}
      />

      <svg
        viewBox="0 0 600 480"
        className="relative z-10 w-full h-auto max-w-[560px]"
        role="img"
        aria-label="Futuristic glassmorphic insurance shield, medical policy checklist, and glowing analytics waves"
      >
        <defs>
          <linearGradient id="ribbonBlue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#35D9FF" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#315CFF" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#873EFF" stopOpacity="0.08" />
          </linearGradient>

          <linearGradient id="ribbonViolet" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#873EFF" stopOpacity="0.75" />
            <stop offset="55%" stopColor="#315CFF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#35D9FF" stopOpacity="0.05" />
          </linearGradient>

          <linearGradient id="shieldRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#99EEFF" />
            <stop offset="45%" stopColor="#5D84FF" />
            <stop offset="100%" stopColor="#873EFF" />
          </linearGradient>

          <linearGradient id="shieldBody" x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#1B2E66" stopOpacity="0.96" />
            <stop offset="52%" stopColor="#12214E" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#0D1635" stopOpacity="0.98" />
          </linearGradient>

          <linearGradient id="shieldInnerGlow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#35D9FF" stopOpacity="0.48" />
            <stop offset="60%" stopColor="#315CFF" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#873EFF" stopOpacity="0.28" />
          </linearGradient>

          <linearGradient id="crossGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A6F2FF" />
            <stop offset="55%" stopColor="#35D9FF" />
            <stop offset="100%" stopColor="#315CFF" />
          </linearGradient>

          <linearGradient id="cardSurface" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6EEFF" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#B8C9F5" stopOpacity="0.9" />
          </linearGradient>

          <linearGradient id="platformDisc" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#315CFF" stopOpacity="0.32" />
            <stop offset="60%" stopColor="#101D3B" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#873EFF" stopOpacity="0.22" />
          </linearGradient>

          <filter id="glowStrong" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="glowSoft" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="shadowDeep" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="18" stdDeviation="18" floodColor="#020617" floodOpacity="0.72" />
          </filter>
        </defs>

        {/* Sweeping orbital ribbons */}
        <path
          d="M28 320 C110 120, 290 48, 520 112"
          fill="none"
          stroke="url(#ribbonBlue)"
          strokeWidth="2.5"
          opacity="0.72"
        />
        <path
          d="M65 385 C190 445, 410 420, 560 250"
          fill="none"
          stroke="url(#ribbonViolet)"
          strokeWidth="2.5"
          opacity="0.65"
        />
        <ellipse
          cx="298"
          cy="355"
          rx="212"
          ry="74"
          fill="url(#platformDisc)"
          stroke="url(#ribbonBlue)"
          strokeWidth="1.2"
          opacity="0.88"
        />
        <ellipse
          cx="298"
          cy="355"
          rx="168"
          ry="52"
          fill="none"
          stroke="rgba(53,217,255,0.28)"
          strokeWidth="1"
          strokeDasharray="6 6"
        />

        {/* Subtle glowing regression wave behind shield */}
        <path
          d="M42 290 Q 130 230, 200 262 T 360 198 T 556 146"
          fill="none"
          stroke="#35D9FF"
          strokeWidth="2"
          opacity="0.4"
          filter="url(#glowSoft)"
        />

        {/* Center-left: Luminous 3D-styled Glass Insurance Shield */}
        <g className="animate-float" filter="url(#shadowDeep)">
          {/* Outer glow silhouette */}
          <path
            d="M258 58 L366 96 C366 210 330 292 258 338 C186 292 150 210 150 96 Z"
            fill="rgba(53,217,255,0.14)"
            filter="url(#glowStrong)"
          />
          {/* Main shield body */}
          <path
            d="M258 64 L360 100 C360 207 326 286 258 330 C190 286 156 207 156 100 Z"
            fill="url(#shieldBody)"
            stroke="url(#shieldRim)"
            strokeWidth="3.5"
          />
          {/* Inner glossy facet */}
          <path
            d="M258 84 L340 113 C340 201 312 266 258 304 C204 266 176 201 176 113 Z"
            fill="url(#shieldInnerGlow)"
            stroke="rgba(255,255,255,0.24)"
            strokeWidth="1"
          />
          {/* Diagonal glass sheen */}
          <path
            d="M178 122 L258 86 L258 300 C216 268 189 214 178 122 Z"
            fill="rgba(255,255,255,0.08)"
          />
          {/* Glowing Medical Plus Sign */}
          <g filter="url(#glowSoft)">
            <rect x="242" y="138" width="32" height="106" rx="8" fill="url(#crossGrad)" />
            <rect x="205" y="175" width="106" height="32" rx="8" fill="url(#crossGrad)" />
          </g>
          {/* Specular core highlight */}
          <rect x="247" y="144" width="22" height="94" rx="5" fill="#F4F7FF" fillOpacity="0.32" />
          <rect x="211" y="180" width="94" height="22" rx="5" fill="#F4F7FF" fillOpacity="0.32" />
        </g>

        {/* Right: Floating Policy Clipboard Card */}
        <g
          className="animate-float-slow"
          transform="translate(344, 152) rotate(11)"
          filter="url(#shadowDeep)"
        >
          {/* Clipboard backing */}
          <rect
            x="0"
            y="12"
            width="136"
            height="174"
            rx="16"
            fill="#1D2E60"
            stroke="url(#shieldRim)"
            strokeWidth="1.6"
          />
          {/* Inner light document sheet */}
          <rect x="10" y="24" width="116" height="150" rx="10" fill="url(#cardSurface)" />
          {/* Top clip */}
          <rect
            x="42"
            y="2"
            width="52"
            height="22"
            rx="7"
            fill="#315CFF"
            stroke="#99EEFF"
            strokeWidth="1.2"
          />
          <circle cx="68" cy="11" r="3" fill="#050B1C" />

          {/* Document header label */}
          <text
            x="68"
            y="48"
            textAnchor="middle"
            fill="#10214D"
            fontSize="11.5"
            fontWeight="800"
            letterSpacing="0.8"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            INSURANCE
          </text>

          {/* Checklist rows */}
          {[68, 98, 128].map((rowY, idx) => (
            <g key={rowY}>
              <circle
                cx="30"
                cy={rowY}
                r="8.5"
                fill={idx === 0 ? '#10D6A0' : idx === 1 ? '#315CFF' : '#873EFF'}
              />
              <path
                d={`M26 ${rowY} L29 ${rowY + 3.2} L34.5 ${rowY - 2.8}`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect
                x="46"
                y={rowY - 5}
                width={idx === 2 ? '46' : '64'}
                height="4.5"
                rx="2.25"
                fill="#1D2E60"
                opacity="0.72"
              />
              <rect
                x="46"
                y={rowY + 3}
                width={idx === 1 ? '44' : '52'}
                height="3.5"
                rx="1.75"
                fill="#4D669B"
                opacity="0.45"
              />
            </g>
          ))}

          {/* Bottom mini bar chart */}
          <g transform="translate(24, 150)">
            <rect x="0" y="9" width="12" height="10" rx="2" fill="#315CFF" opacity="0.65" />
            <rect x="18" y="4" width="12" height="15" rx="2" fill="#315CFF" opacity="0.85" />
            <rect x="36" y="7" width="12" height="12" rx="2" fill="#873EFF" opacity="0.8" />
            <rect x="54" y="0" width="12" height="19" rx="2" fill="#10D6A0" />
            <rect x="72" y="5" width="12" height="14" rx="2" fill="#35D9FF" opacity="0.9" />
          </g>
        </g>

        {/* Foreground stylized stethoscope accent */}
        <g filter="url(#shadowDeep)">
          <path
            d="M150 250 C140 315, 198 340, 224 316 C250 292, 232 248, 286 270 C328 286, 356 320, 392 316 C420 312, 434 294, 432 276"
            fill="none"
            stroke="#152348"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M150 250 C140 315, 198 340, 224 316 C250 292, 232 248, 286 270 C328 286, 356 320, 392 316 C420 312, 434 294, 432 276"
            fill="none"
            stroke="url(#shieldRim)"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.9"
          />
          {/* Chest piece disc */}
          <circle cx="432" cy="272" r="19" fill="#0B1530" stroke="#99EEFF" strokeWidth="3" />
          <circle cx="432" cy="272" r="10" fill="#315CFF" stroke="#35D9FF" strokeWidth="1.5" />
        </g>

        {/* Floating ambient nodes */}
        <g filter="url(#glowSoft)">
          <circle cx="116" cy="148" r="4" fill="#35D9FF" opacity="0.85" />
          <circle cx="486" cy="118" r="4.5" fill="#873EFF" opacity="0.9" />
          <circle cx="132" cy="336" r="3" fill="#10D6A0" opacity="0.85" />
          <circle cx="478" cy="346" r="3.5" fill="#35D9FF" opacity="0.78" />
          <circle cx="292" cy="402" r="2.5" fill="#99EEFF" opacity="0.8" />
        </g>
      </svg>
    </div>
  );
};
