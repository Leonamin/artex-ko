import type { ReactNode } from "react";

import { BrandMark } from "@/components/brand-mark";

export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <main className="auth-frame">
      <div className="auth-panel">
        <div className="auth-brand">
          <BrandMark />
          <span className="brand-wordmark">ARTEX</span>
        </div>
        {children}
      </div>
      <div className="auth-art" aria-hidden="true">
        <svg viewBox="0 0 720 920" preserveAspectRatio="xMidYMid slice" fill="none">
          <title>ARTEX</title>
          <defs>
            <radialGradient id="backdrop" cx=".54" cy=".42" r=".74">
              <stop stopColor="#195558" />
              <stop offset=".53" stopColor="#103340" />
              <stop offset="1" stopColor="#0b1c28" />
            </radialGradient>
            <linearGradient id="contour" x1="0%" y1="10%" x2="100%" y2="92%">
              <stop stopColor="#277880" />
              <stop offset=".42" stopColor="#8af7df" />
              <stop offset=".72" stopColor="#36bead" />
              <stop offset="1" stopColor="#1c5368" />
            </linearGradient>
            <linearGradient id="fold" x1=".24" y1="0" x2=".67" y2="1">
              <stop stopColor="#ebfffb" />
              <stop offset="1" stopColor="#8be7d6" />
            </linearGradient>
            <pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse">
              <circle cx="13" cy="13" r="1" fill="#8ed6ce" opacity=".2" />
            </pattern>
          </defs>
          <rect width="720" height="920" fill="url(#backdrop)" />
          <rect width="720" height="920" fill="url(#dots)" />
          <g transform="translate(360 468)" stroke="url(#contour)">
            {Array.from({ length: 58 }, (_, index) => (
              <path
                key={index.toString()}
                transform={`rotate(${index * 1.18}) scale(${1 + (index * index) / 1140})`}
                d="M-55 -152 Q0 -242 55 -152 L170 56 Q215 140 120 140 H-120 Q-215 140 -170 56Z"
                opacity={0.94 - index * 0.013}
                strokeWidth={(index % 8 === 0 ? 1.65 : 0.95) / (1 + (index * index) / 1140)}
              />
            ))}
          </g>
          <g transform="translate(248 359) scale(7)">
            <path fill="url(#fold)" d="M5 24 14 7h4l-9 17zM19.7 10 27 24h-4.8l-5-9.3z" />
            <path fill="#36bda9" d="m12 24 3.9-7.4L20 24z" />
          </g>
        </svg>
      </div>
    </main>
  );
}
