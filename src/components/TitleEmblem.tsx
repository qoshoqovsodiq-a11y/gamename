import React from 'react';

export const TitleEmblem: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <svg
      viewBox="0 0 380 124"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Sfera Kuch"
      role="img"
    >
      <defs>
        <linearGradient id="goldWord" x1="0" y1="74" x2="0" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF6D6" />
          <stop offset="48%" stopColor="#F5A623" />
          <stop offset="100%" stopColor="#C4710A" />
        </linearGradient>
        <linearGradient id="ivoryWord" x1="0" y1="24" x2="0" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#E6E9F0" />
          <stop offset="100%" stopColor="#B8C0D2" />
        </linearGradient>
        <linearGradient id="lineRule" x1="0" y1="0" x2="380" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5A623" stopOpacity="0" />
          <stop offset="50%" stopColor="#F5A623" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Top crest line with diamond & ticks */}
      <line x1="24" y1="14" x2="162" y2="14" stroke="url(#lineRule)" strokeWidth="1.2" />
      <line x1="218" y1="14" x2="356" y2="14" stroke="url(#lineRule)" strokeWidth="1.2" />
      <path d="M190 7L197 14L190 21L183 14Z" fill="#F5A623" />
      <circle cx="190" cy="14" r="2.2" fill="#FFF8E1" />
      <circle cx="171" cy="14" r="1.5" fill="#F5A623" fillOpacity="0.7" />
      <circle cx="209" cy="14" r="1.5" fill="#F5A623" fillOpacity="0.7" />

      {/* Main Title */}
      <text
        x="190"
        y="72"
        textAnchor="middle"
        fill="url(#ivoryWord)"
        fontFamily="Outfit, system-ui, sans-serif"
        fontWeight="900"
        fontSize="58"
        letterSpacing="0.08em"
      >
        SFERA
      </text>

      {/* Sculpted gold sub-wordmark */}
      <line x1="48" y1="95" x2="108" y2="95" stroke="url(#lineRule)" strokeWidth="1" />
      <line x1="272" y1="95" x2="332" y2="95" stroke="url(#lineRule)" strokeWidth="1" />
      <text
        x="190"
        y="104"
        textAnchor="middle"
        fill="url(#goldWord)"
        fontFamily="Outfit, system-ui, sans-serif"
        fontWeight="800"
        fontSize="26"
        letterSpacing="0.44em"
      >
        KUCH
      </text>

      {/* Bottom hairline rule */}
      <line x1="76" y1="117" x2="304" y2="117" stroke="url(#lineRule)" strokeWidth="1" />
      <circle cx="190" cy="117" r="2" fill="#F5A623" fillOpacity="0.85" />
    </svg>
  );
};
