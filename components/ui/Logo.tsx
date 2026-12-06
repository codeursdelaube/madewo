/**
 * Logo Madéwo : deux alliances dorées entrelacées, un rubis serti, ornements dorés sur fond
 * bordeaux. Même dessin que public/icons/icon.svg (source unique).
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 512 512"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="mdw-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A50D2A" />
          <stop offset="1" stopColor="#6B0719" />
        </linearGradient>
        <linearGradient id="mdw-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FCE7B0" />
          <stop offset=".45" stopColor="#E9B867" />
          <stop offset="1" stopColor="#B97B2E" />
        </linearGradient>
        <linearGradient id="mdw-goldRing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBE2A4" />
          <stop offset=".5" stopColor="#E3A653" />
          <stop offset="1" stopColor="#F4CB83" />
        </linearGradient>
        <radialGradient id="mdw-ruby" cx=".38" cy=".32" r=".75">
          <stop offset="0" stopColor="#FF6B7D" />
          <stop offset=".45" stopColor="#E0102E" />
          <stop offset="1" stopColor="#8E0418" />
        </radialGradient>
        <clipPath id="mdw-frontTop">
          <rect x="222" y="150" width="120" height="110" />
        </clipPath>
      </defs>

      <rect width="512" height="512" rx="112" fill="url(#mdw-bg)" />

      {/* Ornement du haut : losange et deux arabesques */}
      <path d="M256 44 274 66 256 88 238 66Z" fill="url(#mdw-gold)" />
      <path
        d="M256 132C230 92 150 76 74 150 154 108 222 104 256 132Z"
        fill="url(#mdw-gold)"
      />
      <path
        d="M256 132C282 92 362 76 438 150 358 108 290 104 256 132Z"
        fill="url(#mdw-gold)"
      />

      {/* Alliance de droite (derrière) */}
      <g transform="rotate(-8 334 292)">
        <ellipse
          cx="334"
          cy="292"
          rx="114"
          ry="108"
          fill="none"
          stroke="url(#mdw-goldRing)"
          strokeWidth="32"
        />
        <ellipse
          cx="334"
          cy="292"
          rx="98"
          ry="92"
          fill="none"
          stroke="#B5772A"
          strokeWidth="5"
          opacity=".55"
        />
      </g>
      {/* Alliance de gauche (devant en bas) */}
      <g transform="rotate(6 178 304)">
        <ellipse
          cx="178"
          cy="304"
          rx="114"
          ry="106"
          fill="none"
          stroke="url(#mdw-goldRing)"
          strokeWidth="32"
        />
        <ellipse
          cx="178"
          cy="304"
          rx="98"
          ry="90"
          fill="none"
          stroke="#B5772A"
          strokeWidth="5"
          opacity=".55"
        />
      </g>
      {/* L'alliance de droite repasse devant en haut : les anneaux sont entrelacés */}
      <g clipPath="url(#mdw-frontTop)">
        <g transform="rotate(-8 334 292)">
          <ellipse
            cx="334"
            cy="292"
            rx="114"
            ry="108"
            fill="none"
            stroke="url(#mdw-goldRing)"
            strokeWidth="32"
          />
          <ellipse
            cx="334"
            cy="292"
            rx="98"
            ry="92"
            fill="none"
            stroke="#B5772A"
            strokeWidth="5"
            opacity=".55"
          />
        </g>
      </g>

      {/* Rubis serti sur l'alliance de droite */}
      <g transform="translate(330 176)">
        <circle r="34" fill="url(#mdw-gold)" />
        <circle r="27" fill="url(#mdw-ruby)" />
        <path d="M-14-8-4-18H6L16-8 6 4H-4Z" fill="#FF8A98" opacity=".55" />
        <circle cx="-25" cy="-20" r="6" fill="#F7D48E" />
        <circle cx="25" cy="-20" r="6" fill="#F7D48E" />
        <circle cx="-25" cy="20" r="6" fill="#F7D48E" />
        <circle cx="25" cy="20" r="6" fill="#F7D48E" />
      </g>

      {/* Filet du bas : deux traits et trois losanges */}
      <rect
        x="62"
        y="455"
        width="132"
        height="6"
        rx="3"
        fill="url(#mdw-gold)"
      />
      <rect
        x="318"
        y="455"
        width="132"
        height="6"
        rx="3"
        fill="url(#mdw-gold)"
      />
      <path d="M204 458 214 448 224 458 214 468Z" fill="url(#mdw-gold)" />
      <path d="M288 458 298 448 308 458 298 468Z" fill="url(#mdw-gold)" />
      <path d="M256 432 274 458 256 484 238 458Z" fill="url(#mdw-gold)" />
    </svg>
  );
}
