/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface RobloxIconProps {
  className?: string;
  size?: number;
}

export const RobloxIcon: React.FC<RobloxIconProps> = ({ className = 'w-7 h-7', size = 32 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} drop-shadow-[0_4px_12px_rgba(6,182,212,0.4)] transition-transform duration-300 group-hover:scale-110`}
    >
      <defs>
        {/* Outer cube gradient */}
        <linearGradient id="cubeGrad" x1="15" y1="15" x2="85" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="35%" stopColor="#2563eb" />
          <stop offset="70%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>

        {/* Beveled edge shine */}
        <linearGradient id="bevelShine" x1="20" y1="10" x2="80" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.8" />
        </linearGradient>

        {/* Inner void gradient */}
        <linearGradient id="innerVoid" x1="35" y1="35" x2="65" y2="65" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#020617" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>

      {/* Tilted 3D Blox Square (Rotated -14 degrees like Roblox iconic tilt) */}
      <g transform="rotate(-14 50 50)">
        {/* Drop shadow back shape */}
        <rect
          x="16"
          y="18"
          width="68"
          height="68"
          rx="16"
          fill="rgba(0,0,0,0.4)"
        />

        {/* Outer metallic rounded square */}
        <rect
          x="15"
          y="15"
          width="70"
          height="70"
          rx="15"
          fill="url(#cubeGrad)"
          stroke="url(#bevelShine)"
          strokeWidth="3.5"
        />

        {/* Top glossy reflection wedge */}
        <path
          d="M 18 28 C 18 20 24 18 32 18 L 68 18 C 76 18 82 24 82 32 L 82 42 L 18 55 Z"
          fill="rgba(255,255,255,0.22)"
        />

        {/* Inner square cutout (Roblox hollow cube hallmark) */}
        <rect
          x="36"
          y="36"
          width="28"
          height="28"
          rx="7"
          fill="url(#innerVoid)"
          stroke="#38bdf8"
          strokeWidth="2.5"
        />

        {/* Inner glowing core stud */}
        <circle cx="50" cy="50" r="4.5" fill="#facc15" />
      </g>
    </svg>
  );
};
