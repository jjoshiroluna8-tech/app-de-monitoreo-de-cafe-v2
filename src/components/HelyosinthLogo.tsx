import React from 'react';

export const HelyosinthLogo: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 100 100" fill="none" className={className} aria-label="Logo Helyosinth">
    <polygon
      points="50,4 91,27 91,73 50,96 9,73 9,27"
      stroke="currentColor"
      strokeWidth="4.5"
      fill="none"
    />
    <polygon
      points="50,12 84,31 84,69 50,88 16,69 16,31"
      stroke="currentColor"
      strokeWidth="1.8"
      fill="none"
    />
    <path
      d="M32 62 C30 44, 42 32, 56 30 C54 44, 46 58, 32 62 Z"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path d="M33 61 L51 35" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path
      d="M68 38 C70 56, 58 68, 44 70 C46 56, 54 42, 68 38 Z"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path d="M67 39 L49 65" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <ellipse cx="35" cy="36" rx="3.2" ry="5" transform="rotate(-30 35 36)" fill="currentColor" />
    <ellipse cx="65" cy="64" rx="3.2" ry="5" transform="rotate(-30 65 64)" fill="currentColor" />
  </svg>
);
