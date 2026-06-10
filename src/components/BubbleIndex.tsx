"use client";

import { indexLabel } from "@/lib/sentiment";

/**
 * Engraved meter on the business card: 0 (popped) → 100 (full bubble).
 * Needle eases via CSS transform transition.
 */
export function BubbleIndex({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  const angle = -90 + (clamped / 100) * 180;

  // engraved arc segments, bear → flat → bull
  const seg = (from: number, to: number) => {
    const a0 = ((from / 100) * 180 - 180) * (Math.PI / 180);
    const a1 = ((to / 100) * 180 - 180) * (Math.PI / 180);
    const r = 34;
    return `M ${50 + r * Math.cos(a0)} ${44 + r * Math.sin(a0)} A ${r} ${r} 0 0 1 ${50 + r * Math.cos(a1)} ${44 + r * Math.sin(a1)}`;
  };

  const tick = (pct: number) => {
    const a = ((pct / 100) * 180 - 180) * (Math.PI / 180);
    return {
      x1: 50 + 30 * Math.cos(a),
      y1: 44 + 30 * Math.sin(a),
      x2: 50 + 36 * Math.cos(a),
      y2: 44 + 36 * Math.sin(a),
    };
  };

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 100 54" className="w-[150px]">
        <path d={seg(0, 38)} fill="none" stroke="#8f3b2b" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
        <path d={seg(42, 58)} fill="none" stroke="#5c5546" strokeWidth="3.2" opacity="0.55" />
        <path d={seg(62, 100)} fill="none" stroke="#6d7f33" strokeWidth="3.2" strokeLinecap="round" opacity="0.9" />
        {[0, 25, 50, 75, 100].map((p) => {
          const t = tick(p);
          return <line key={p} {...t} stroke="#5c5546" strokeWidth="0.9" opacity="0.7" />;
        })}
        <g
          style={{
            transform: `rotate(${angle}deg)`,
            transformOrigin: "50px 44px",
            transition: "transform 900ms cubic-bezier(0.34, 1.3, 0.5, 1)",
          }}
        >
          <line x1="50" y1="44" x2="50" y2="13" stroke="#15120d" strokeWidth="1.6" strokeLinecap="round" />
        </g>
        <circle cx="50" cy="44" r="2.6" fill="#15120d" />
        <text x="13" y="52" textAnchor="middle" fontSize="4.6" fill="#8f3b2b" fontFamily="var(--font-jetbrains)" letterSpacing="0.06em">POP</text>
        <text x="87" y="52" textAnchor="middle" fontSize="4.6" fill="#6d7f33" fontFamily="var(--font-jetbrains)" letterSpacing="0.06em">BUBBLE</text>
      </svg>
      <p className="card-sub -mt-0.5 font-mono text-[7.5px] uppercase">
        The Bubble Index
      </p>
      <p className="card-logo text-[15px] leading-tight">
        {Math.round(clamped)} · {indexLabel(clamped)}
      </p>
    </div>
  );
}
