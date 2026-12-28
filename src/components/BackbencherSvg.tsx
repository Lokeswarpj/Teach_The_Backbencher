"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Original SVG Indian college backbencher peeking over a scratched wooden desk.
 * Eyes smoothly track the user's cursor (disabled under prefers-reduced-motion).
 */
export function PeekingBackbencher() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [pupilOffset, setPupilOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    function handleMove(event: MouseEvent) {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height * 0.42;
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(1, Math.hypot(dx, dy) / 220);
      setPupilOffset({
        x: Math.cos(angle) * 4.2 * dist,
        y: Math.sin(angle) * 3.4 * dist,
      });
    }

    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-[460px] select-none" aria-hidden="true">
      <svg
        ref={svgRef}
        viewBox="0 0 460 190"
        className="block h-auto w-full overflow-visible"
        role="img"
        aria-label="Backbencher peeking over a wooden desk"
      >
        {/* Subtle chalk doodle arrows peeking from behind student */}
        <text
          x="332"
          y="46"
          fill="#FFD84D"
          fontSize="24"
          className="font-chalk"
          opacity="0.82"
          transform="rotate(11 332 46)"
        >
          ?
        </text>
        <text
          x="110"
          y="56"
          fill="#F7F5E9"
          fontSize="18"
          className="font-chalk"
          opacity="0.5"
          transform="rotate(-14 110 56)"
        >
          hmm...
        </text>

        {/* Ears */}
        <ellipse cx="164" cy="94" rx="11" ry="15" fill="#C98A5B" />
        <ellipse cx="296" cy="94" rx="11" ry="15" fill="#C98A5B" />

        {/* Collar hint peeking above desk */}
        <path
          d="M174 148 Q230 128 286 148 L294 162 L166 162 Z"
          fill="#2440B3"
          stroke="#10352A"
          strokeWidth="2.5"
        />
        <path d="M210 144 L230 158 L250 144" fill="none" stroke="#F7F5E9" strokeWidth="3" strokeLinecap="round" />

        {/* Face */}
        <rect x="169" y="42" width="122" height="106" rx="54" fill="#D99B6C" />
        {/* Warm cheek blushes */}
        <ellipse cx="190" cy="112" rx="11" ry="6" fill="#E5383B" opacity="0.22" />
        <ellipse cx="270" cy="112" rx="11" ry="6" fill="#E5383B" opacity="0.22" />

        {/* Messy wavy hair */}
        <path
          d="M164 82 C158 38 190 18 230 18 C272 18 302 36 296 82 C289 65 274 56 260 60 C252 46 232 45 222 57 C208 46 188 52 178 65 C172 67 167 74 164 82 Z"
          fill="#1D1B1A"
        />
        {/* Stray hair flicks */}
        <path d="M216 20 Q212 6 226 10" fill="none" stroke="#1D1B1A" strokeWidth="6" strokeLinecap="round" />
        <path d="M242 20 Q254 4 260 15" fill="none" stroke="#1D1B1A" strokeWidth="5.5" strokeLinecap="round" />

        {/* Pencil tucked behind ear */}
        <g transform="rotate(-24 300 78)">
          <rect x="292" y="54" width="7" height="36" rx="2" fill="#FFD84D" stroke="#1D1B1A" strokeWidth="1.4" />
          <polygon points="292,54 299,54 295.5,46" fill="#F2D0A4" />
          <polygon points="294.2,49 296.8,49 295.5,46" fill="#1D1B1A" />
        </g>

        {/* Expressive eyebrows */}
        <path
          d="M188 73 Q204 66 218 72"
          fill="none"
          stroke="#1D1B1A"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M242 72 Q256 64 272 71"
          fill="none"
          stroke="#1D1B1A"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Eyes with cursor-tracking pupils */}
        <g>
          <ellipse cx="203" cy="92" rx="14" ry="13" fill="#FFFDF4" stroke="#1D1B1A" strokeWidth="2.5" />
          <ellipse cx="257" cy="92" rx="14" ry="13" fill="#FFFDF4" stroke="#1D1B1A" strokeWidth="2.5" />
          <g
            style={{
              transform: `translate(${pupilOffset.x}px, ${pupilOffset.y}px)`,
              transition: "transform 90ms ease-out",
            }}
          >
            <circle cx="203" cy="92" r="5.8" fill="#1D1B1A" />
            <circle cx="205.2" cy="89.8" r="2" fill="#FFFDF4" />
            <circle cx="257" cy="92" r="5.8" fill="#1D1B1A" />
            <circle cx="259.2" cy="89.8" r="2" fill="#FFFDF4" />
          </g>
        </g>

        {/* Small round nose */}
        <path d="M230 98 Q224 109 233 111" fill="none" stroke="#9F6840" strokeWidth="3" strokeLinecap="round" />

        {/* Mischievous peeking smirk */}
        <path
          d="M214 123 Q230 130 245 121"
          fill="none"
          stroke="#5A2F18"
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Wooden desk front edge */}
        <rect x="0" y="138" width="460" height="52" rx="8" fill="url(#deskWoodGrad)" />
        <rect x="0" y="138" width="460" height="8" rx="4" fill="#B67E47" opacity="0.7" />
        {/* Wood grain scratches */}
        <path d="M28 158 L112 158 M340 165 L428 165 M140 176 L260 176" stroke="#543316" strokeWidth="2" opacity="0.35" strokeLinecap="round" />
        {/* Chalk doodle on desk */}
        <text x="48" y="175" fill="#F7F5E9" opacity="0.45" fontSize="14" className="font-chalk">
          last bench
        </text>
        {/* Tiny folded paper plane resting on desk */}
        <polygon points="366,142 406,133 386,151" fill="#FFFDF4" stroke="#2440B3" strokeWidth="1.2" />
        <line x1="366" y1="142" x2="394" y2="141" stroke="#2440B3" strokeWidth="1" opacity="0.55" />

        {/* Two hands gripping the wooden desk ledge */}
        <g>
          <rect x="148" y="129" width="42" height="22" rx="10" fill="#D99B6C" stroke="#9F6840" strokeWidth="2" />
          <path d="M161 131 v14 M174 131 v14" stroke="#9F6840" strokeWidth="1.6" strokeLinecap="round" />

          <rect x="270" y="129" width="42" height="22" rx="10" fill="#D99B6C" stroke="#9F6840" strokeWidth="2" />
          <path d="M283 131 v14 M296 131 v14" stroke="#9F6840" strokeWidth="1.6" strokeLinecap="round" />
        </g>

        <defs>
          <linearGradient id="deskWoodGrad" x1="0" y1="138" x2="0" y2="190" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9E6A37" />
            <stop offset="50%" stopColor="#7D4E24" />
            <stop offset="100%" stopColor="#543316" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

export type BackbencherMood = "idle" | "listening" | "confused" | "excited";

/**
 * Compact reacting classmate avatar for the Teach screen.
 */
export function ReactingBackbencher({ mood }: { mood: BackbencherMood }) {
  const isListening = mood === "listening";
  const isConfused = mood === "confused";
  const isExcited = mood === "excited";

  const headTilt = isConfused ? -8 : isExcited ? 3 : 0;

  return (
    <div className="relative flex h-[92px] w-[96px] shrink-0 items-center justify-center sm:h-[104px] sm:w-[110px]">
      <svg
        viewBox="0 0 140 130"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={`Classmate looks ${mood}`}
      >
        {/* Listening soundwave arcs */}
        {isListening && (
          <g stroke="#FFD84D" strokeWidth="3.2" fill="none" strokeLinecap="round">
            <path d="M18 50 Q8 66 18 82" className="animate-wave-1" />
            <path d="M8 42 Q-6 66 8 90" className="animate-wave-2" />
            <path d="M122 50 Q132 66 122 82" className="animate-wave-1" />
            <path d="M132 42 Q146 66 132 90" className="animate-wave-2" />
          </g>
        )}

        {/* Confused floating question marks */}
        {isConfused && (
          <g className="animate-float-bob font-chalk" fill="#FFD84D">
            <text x="108" y="34" fontSize="26" transform="rotate(14 108 34)">
              ?
            </text>
            <text x="14" y="32" fontSize="20" opacity="0.85" transform="rotate(-14 14 32)">
              ?
            </text>
          </g>
        )}

        {/* Excited sparkles */}
        {isExcited && (
          <g className="animate-float-bob" fill="#FFD84D">
            <path d="M116 20 L119 29 L128 32 L119 35 L116 44 L113 35 L104 32 L113 29 Z" />
            <circle cx="22" cy="28" r="4.5" fill="#F7F5E9" />
            <path d="M18 52 L20 57 L25 59 L20 61 L18 66 L16 61 L11 59 L16 57 Z" />
          </g>
        )}

        <g
          style={{
            transform: `rotate(${headTilt}deg)`,
            transformOrigin: "70px 72px",
            transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {/* Uniform collar */}
          <path d="M36 106 Q70 92 104 106 L110 128 L30 128 Z" fill="#2440B3" />
          <path d="M56 103 L70 116 L84 103" fill="none" stroke="#F7F5E9" strokeWidth="3" strokeLinecap="round" />

          {/* Ears */}
          <ellipse cx="29" cy="68" rx="8" ry="11" fill="#C98A5B" />
          <ellipse cx="111" cy="68" rx="8" ry="11" fill="#C98A5B" />

          {/* Head */}
          <rect x="33" y="28" width="74" height="76" rx="35" fill="#D99B6C" />

          {/* Cheeks */}
          <ellipse cx="47" cy="78" rx="7" ry="4" fill="#E5383B" opacity={isExcited ? 0.35 : 0.2} />
          <ellipse cx="93" cy="78" rx="7" ry="4" fill="#E5383B" opacity={isExcited ? 0.35 : 0.2} />

          {/* Hair */}
          <path
            d="M30 58 C27 26 48 13 70 13 C94 13 113 25 110 58 C104 45 93 40 84 43 C78 33 64 33 58 42 C48 35 36 42 30 58 Z"
            fill="#1D1B1A"
          />

          {/* Brows */}
          {isConfused ? (
            <>
              <path d="M46 53 L62 56" stroke="#1D1B1A" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M78 55 L94 49" stroke="#1D1B1A" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : isExcited ? (
            <>
              <path d="M45 49 Q54 42 63 49" fill="none" stroke="#1D1B1A" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M77 49 Q86 42 95 49" fill="none" stroke="#1D1B1A" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M46 52 Q54 47 62 52" fill="none" stroke="#1D1B1A" strokeWidth="3.4" strokeLinecap="round" />
              <path d="M78 52 Q86 47 94 52" fill="none" stroke="#1D1B1A" strokeWidth="3.4" strokeLinecap="round" />
            </>
          )}

          {/* Eyes */}
          <ellipse cx="54" cy="65" rx="8.5" ry={isListening || isExcited ? 9.5 : 8} fill="#FFFDF4" stroke="#1D1B1A" strokeWidth="2" />
          <ellipse cx="86" cy="65" rx="8.5" ry={isListening || isExcited ? 9.5 : 8} fill="#FFFDF4" stroke="#1D1B1A" strokeWidth="2" />
          <circle cx={isConfused ? 56 : 54} cy={isListening ? 64 : 65} r="4" fill="#1D1B1A" />
          <circle cx={isConfused ? 88 : 86} cy={isListening ? 64 : 65} r="4" fill="#1D1B1A" />
          <circle cx={isConfused ? 57.5 : 55.5} cy="62.8" r="1.4" fill="#FFFDF4" />
          <circle cx={isConfused ? 89.5 : 87.5} cy="62.8" r="1.4" fill="#FFFDF4" />

          {/* Mouth */}
          {isExcited ? (
            <path d="M55 83 Q70 98 85 83 Z" fill="#5A2F18" stroke="#5A2F18" strokeWidth="2" strokeLinejoin="round" />
          ) : isConfused ? (
            <path d="M58 88 Q65 83 71 88 T83 85" fill="none" stroke="#5A2F18" strokeWidth="2.8" strokeLinecap="round" />
          ) : isListening ? (
            <ellipse cx="70" cy="87" rx="5.5" ry="6.5" fill="#5A2F18" />
          ) : (
            <path d="M58 85 Q70 92 82 84" fill="none" stroke="#5A2F18" strokeWidth="2.8" strokeLinecap="round" />
          )}

          {/* Hand scratching chin when confused */}
          {isConfused && (
            <circle cx="96" cy="96" r="9.5" fill="#D99B6C" stroke="#9F6840" strokeWidth="2" />
          )}
        </g>
      </svg>
    </div>
  );
}
