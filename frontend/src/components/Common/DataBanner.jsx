import { AlertTriangle, Radio } from 'lucide-react';

export function DataBanner({ includeSimulated, onToggleSimulated, compact = false }) {
  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 ${
        compact ? 'px-4 py-2.5' : 'px-4 py-3.5'
      } sm:flex-row sm:items-center sm:justify-between`}
    >
      <div className="flex items-start gap-2.5 text-xs text-amber-100/90">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <p className="leading-relaxed">
          <span className="font-semibold text-amber-300">Data Transparency Notice:</span> Routing uses{' '}
          <span className="font-medium text-white">real OpenStreetMap / OSRM</span> geometry.{' '}
          <span className="font-medium text-amber-200">Live traffic feeds are not connected</span> — ETAs
          reflect baseline road speeds only.
          {includeSimulated && (
            <>
              {' '}
              Seeded closure & construction entries are{' '}
              <span className="font-semibold text-amber-300">simulated demo records</span>.
            </>
          )}
        </p>
      </div>

      {typeof onToggleSimulated === 'function' && (
        <button
          type="button"
          onClick={() => onToggleSimulated(!includeSimulated)}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
            includeSimulated
              ? 'border-amber-400/45 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
              : 'border-slate-600 bg-navy-800 text-slate-300 hover:border-electric-400/50 hover:text-white'
          }`}
        >
          <Radio className="h-3.5 w-3.5" />
          {includeSimulated ? 'Simulated Demo: ON' : 'Simulated Demo: OFF'}
        </button>
      )}
    </div>
  );
}
