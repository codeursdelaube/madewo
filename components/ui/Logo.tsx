/** Monogramme Madéwo : deux alliances dorées et une pierre rouge. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 512 512"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8E1434" />
          <stop offset="1" stopColor="#5E0A20" />
        </linearGradient>
        <linearGradient id="logo-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F1DEB0" />
          <stop offset=".5" stopColor="#C9A45C" />
          <stop offset="1" stopColor="#9C7A3A" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill="url(#logo-bg)" />
      <circle
        cx="212"
        cy="276"
        r="92"
        fill="none"
        stroke="url(#logo-gold)"
        strokeWidth="26"
      />
      <circle
        cx="300"
        cy="276"
        r="92"
        fill="none"
        stroke="url(#logo-gold)"
        strokeWidth="26"
      />
      <g transform="translate(300 176)">
        <path
          d="M-34 -12 -18 -34H18L34 -12 0 30Z"
          fill="#C8102E"
          stroke="#F1DEB0"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M-18 -34-8 -12H8L18 -34Z" fill="#E0465E" />
      </g>
    </svg>
  );
}
