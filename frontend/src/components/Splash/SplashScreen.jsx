import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

export function SplashScreen({ onComplete, durationMs = 1750 }) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      const quickTimer = setTimeout(() => onComplete?.(), 250);
      return () => clearTimeout(quickTimer);
    }

    const exitTimer = setTimeout(() => setExiting(true), Math.max(400, durationMs - 420));
    const doneTimer = setTimeout(() => onComplete?.(), durationMs);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [durationMs, onComplete]);

  const handleSkip = () => {
    setExiting(true);
    setTimeout(() => onComplete?.(), 220);
  };

  return (
    <div
      role="status"
      aria-label="Loading RouteGuard AI"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#040914] text-white transition-all duration-500 ease-out ${
        exiting ? 'pointer-events-none scale-[1.03] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Subtle radial glow backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-electric-500/20 blur-[110px]" />
        <div className="lp-grid-bg absolute inset-0 opacity-35 [mask-image:radial-gradient(ellipse_at_center,black_15%,transparent_68%)]" />
      </div>

      {/* Center brand mark */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <div className="relative mb-6">
          <span className="animate-radar-ping absolute -inset-3 rounded-3xl border border-cyan-400/50" />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-electric-500 to-blue-700 shadow-[0_0_50px_-6px_rgba(34,211,238,0.65)] ring-1 ring-white/30">
            <ShieldCheck className="h-10 w-10 text-white" />
          </div>
        </div>

        <div className="flex items-center gap-2.5 animate-fade-up">
          <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            RouteGuard
          </h1>
          <span className="rounded-lg border border-cyan-400/40 bg-cyan-400/15 px-2.5 py-0.5 font-mono text-sm font-bold tracking-wider text-cyan-300">
            AI
          </span>
        </div>

        <p
          className="mt-3 font-medium tracking-wide text-cyan-100/90 opacity-0 animate-fade-up sm:text-lg"
          style={{ animationDelay: '160ms', animationFillMode: 'forwards' }}
        >
          Navigate Smarter. Travel Safer.
        </p>

        {/* Sleek animated loading bar */}
        <div
          className="relative mt-8 h-1 w-48 overflow-hidden rounded-full bg-slate-800/90 opacity-0 animate-fade-up"
          style={{ animationDelay: '260ms', animationFillMode: 'forwards' }}
        >
          <div className="animate-shimmer-line absolute inset-y-0 w-24 rounded-full bg-gradient-to-r from-transparent via-cyan-400 to-blue-500" />
        </div>
      </div>

      <button
        type="button"
        onClick={handleSkip}
        className="absolute bottom-8 z-10 rounded-full border border-slate-700/70 bg-navy-900/70 px-4 py-1.5 text-xs font-medium text-slate-300 backdrop-blur transition hover:border-cyan-400/50 hover:text-white"
      >
        Skip intro
      </button>
    </div>
  );
}
