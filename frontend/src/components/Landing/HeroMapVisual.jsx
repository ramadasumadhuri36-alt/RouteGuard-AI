import { AlertTriangle, CheckCircle2, Route, ShieldCheck } from 'lucide-react';

/**
 * Stylized, animated dark-navy corridor intelligence map schematic.
 * Intentionally displays conceptual product layers (no fabricated live traffic data).
 */
export function HeroMapVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[580px] select-none">
      {/* Ambient layered glows behind card */}
      <div className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-gradient-to-tr from-blue-600/25 via-electric-500/15 to-cyan-400/25 blur-3xl" />

      {/* Main glass schematic viewport */}
      <div className="rg-keep-dark relative overflow-hidden rounded-[26px] border border-sky-400/25 bg-[#060f21]/90 p-3 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.95)] backdrop-blur-xl sm:p-4">
        {/* Inner header chrome */}
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-navy-950/85 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
            <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-200">
              CORRIDOR VERIFICATION SCHEMATIC
            </span>
          </div>
          <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-sky-300">
            Illustrative View
          </span>
        </div>

        {/* SVG intelligent map grid */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-800/90 bg-[#040a17]">
          {/* Subtle glowing gradient washes */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_28%_30%,rgba(14,165,233,0.18),transparent_48%),radial-gradient(circle_at_75%_65%,rgba(37,99,235,0.16),transparent_50%)]" />

          <svg
            viewBox="0 0 600 450"
            className="h-full w-full"
            role="img"
            aria-label="Conceptual corridor safety map comparing a safer verified route against a caution corridor"
          >
            <defs>
              <linearGradient id="rgSafeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#2563eb" />
                <stop offset="50%" stopColor="#0ea5e9" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
              <linearGradient id="rgSafeGlow" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.15" />
                <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#34d399" stopOpacity="0.4" />
              </linearGradient>
              <filter id="rgCyanBlur" x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <pattern id="rgCityGrid" width="44" height="44" patternUnits="userSpaceOnUse">
                <path
                  d="M 44 0 L 0 0 0 44"
                  fill="none"
                  stroke="rgba(56,189,248,0.08)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            {/* City grid base */}
            <rect width="600" height="450" fill="url(#rgCityGrid)" />

            {/* Stylized arterial roads */}
            <g stroke="#102344" strokeLinecap="round" fill="none">
              <path d="M 0 110 L 600 135" strokeWidth="10" />
              <path d="M 0 265 L 600 225" strokeWidth="9" />
              <path d="M 0 385 L 600 355" strokeWidth="8" />
              <path d="M 110 0 L 145 450" strokeWidth="9" />
              <path d="M 295 0 L 270 450" strokeWidth="11" />
              <path d="M 465 0 L 490 450" strokeWidth="9" />
            </g>

            {/* Secondary street network */}
            <g stroke="#0c1b36" strokeWidth="3.5" fill="none" opacity="0.9">
              <path d="M 0 58 Q 220 92 600 42" />
              <path d="M 0 185 Q 290 165 600 190" />
              <path d="M 45 450 Q 210 310 540 285" />
              <path d="M 205 0 L 220 450" />
              <path d="M 380 0 L 402 450" />
            </g>

            {/* Faint city block footprints */}
            <g fill="#0b1933" opacity="0.72">
              <rect x="46" y="132" width="44" height="32" rx="4" />
              <rect x="155" y="134" width="38" height="28" rx="4" />
              <rect x="312" y="148" width="54" height="34" rx="4" />
              <rect x="415" y="142" width="40" height="36" rx="4" />
              <rect x="156" y="280" width="52" height="38" rx="4" />
              <rect x="315" y="268" width="48" height="36" rx="4" />
              <rect x="502" y="246" width="48" height="34" rx="4" />
              <rect x="58" y="294" width="42" height="44" rx="4" />
            </g>

            {/* Caution Alternative Route (passes through hazard zone) */}
            <path
              d="M 88 358 C 145 342, 200 288, 255 248 S 368 202, 428 168 S 492 128, 518 98"
              fill="none"
              stroke="rgba(251, 191, 36, 0.25)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 88 358 C 145 342, 200 288, 255 248 S 368 202, 428 168 S 492 128, 518 98"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="3.5"
              strokeDasharray="10 10"
              strokeLinecap="round"
              opacity="0.88"
            />

            {/* Recommended Safer Route (cyan/electric blue glow) */}
            <path
              d="M 88 358 C 110 265, 138 192, 195 142 C 258 88, 362 84, 445 92 L 518 98"
              fill="none"
              stroke="url(#rgSafeGlow)"
              strokeWidth="18"
              strokeLinecap="round"
              filter="url(#rgCyanBlur)"
            />
            <path
              d="M 88 358 C 110 265, 138 192, 195 142 C 258 88, 362 84, 445 92 L 518 98"
              fill="none"
              stroke="url(#rgSafeGrad)"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Flowing directional pulse along recommended corridor */}
            <path
              d="M 88 358 C 110 265, 138 192, 195 142 C 258 88, 362 84, 445 92 L 518 98"
              fill="none"
              stroke="#e0f2fe"
              strokeWidth="2.5"
              strokeDasharray="18 42"
              strokeLinecap="round"
              className="animate-dash-flow"
            />

            {/* Secondary hazard radius ring (amber construction zone) */}
            <g transform="translate(278, 232)">
              <circle
                r="38"
                fill="rgba(245, 158, 11, 0.1)"
                stroke="rgba(251, 191, 36, 0.48)"
                strokeWidth="1.5"
                strokeDasharray="5 5"
              />
              <circle
                r="20"
                fill="rgba(245, 158, 11, 0.18)"
                className="animate-radar-ping"
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
              <circle r="11" fill="#0d1a34" stroke="#fbbf24" strokeWidth="2.5" />
              <path d="M 0 -5 L 4.5 3.5 L -4.5 3.5 Z" fill="#fbbf24" />
            </g>

            {/* Primary hazard radius ring (coral closure zone) */}
            <g transform="translate(396, 185)">
              <circle
                r="46"
                fill="rgba(244, 63, 94, 0.1)"
                stroke="rgba(251, 113, 133, 0.5)"
                strokeWidth="1.5"
                strokeDasharray="5 5"
              />
              <circle
                r="22"
                fill="rgba(244, 63, 94, 0.2)"
                className="animate-radar-ping"
                style={{
                  transformBox: 'fill-box',
                  transformOrigin: 'center',
                  animationDelay: '1.1s',
                }}
              />
              <circle r="12" fill="#0d1a34" stroke="#fb7185" strokeWidth="2.5" />
              <line x1="-4" y1="-4" x2="4" y2="4" stroke="#fb7185" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="4" y1="-4" x2="-4" y2="4" stroke="#fb7185" strokeWidth="2.2" strokeLinecap="round" />
            </g>

            {/* Origin Node (A) */}
            <g transform="translate(88, 358)">
              <circle
                r="18"
                fill="rgba(56, 189, 248, 0.25)"
                className="animate-radar-ping"
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
              <circle r="13" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="3" />
              <text
                x="0"
                y="4.5"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="12"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
              >
                A
              </text>
            </g>

            {/* Destination Node (B) */}
            <g transform="translate(518, 98)">
              <circle
                r="18"
                fill="rgba(52, 211, 153, 0.25)"
                className="animate-radar-ping"
                style={{
                  transformBox: 'fill-box',
                  transformOrigin: 'center',
                  animationDelay: '0.6s',
                }}
              />
              <circle r="13" fill="#10b981" stroke="#d1fae5" strokeWidth="3" />
              <text
                x="0"
                y="4.5"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="12"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
              >
                B
              </text>
            </g>

            {/* Waypoint check node along safe corridor */}
            <g transform="translate(268, 102)">
              <circle r="7" fill="#050b18" stroke="#22d3ee" strokeWidth="2.5" />
              <circle r="2.5" fill="#e0f2fe" />
            </g>
          </svg>

          {/* Top-left floating chip: Recommended Safer Path */}
          <div className="animate-float-slow absolute left-3 top-3 flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-navy-950/90 px-3 py-2 shadow-xl backdrop-blur-md sm:left-4 sm:top-4">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                Safer Path Layer
              </p>
              <p className="text-[11px] font-medium text-slate-200">Avoids flagged radius</p>
            </div>
          </div>

          {/* Bottom-right floating chip: Caution Corridor */}
          <div className="animate-float-delayed absolute bottom-3 right-3 flex items-center gap-2 rounded-xl border border-amber-400/35 bg-navy-950/90 px-3 py-2 shadow-xl backdrop-blur-md sm:bottom-4 sm:right-4">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                Caution Zone
              </p>
              <p className="text-[11px] font-medium text-slate-200">Proximity penalty check</p>
            </div>
          </div>
        </div>

        {/* Bottom legend strip reflecting actual engine capabilities */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-800/80 bg-navy-950/75 px-2.5 py-2 sm:px-3">
            <Route className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span className="truncate text-[10px] font-medium text-slate-300 sm:text-[11px]">
              OSRM Routes
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-800/80 bg-navy-950/75 px-2.5 py-2 sm:px-3">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span className="truncate text-[10px] font-medium text-slate-300 sm:text-[11px]">
              0–100 Model
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-800/80 bg-navy-950/75 px-2.5 py-2 sm:px-3">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span className="truncate text-[10px] font-medium text-slate-300 sm:text-[11px]">
              Hazard Pins
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
