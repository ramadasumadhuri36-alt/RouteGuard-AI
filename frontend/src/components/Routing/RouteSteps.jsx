import {
  ChevronLeft,
  ChevronRight,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  LocateFixed,
  Navigation,
  RotateCcw,
} from 'lucide-react';
import { formatDistance, formatDuration } from '../../utils/format';

function StepIcon({ maneuverType, modifier }) {
  const m = `${maneuverType || ''} ${modifier || ''}`.toLowerCase();
  if (m.includes('arrive')) return <Flag className="h-3.5 w-3.5 text-emerald-400" />;
  if (m.includes('left')) return <CornerUpLeft className="h-3.5 w-3.5 text-electric-400" />;
  if (m.includes('right')) return <CornerUpRight className="h-3.5 w-3.5 text-electric-400" />;
  return <Navigation className="h-3.5 w-3.5 text-sky-400" />;
}

export function RouteSteps({
  steps = [],
  activeStepIndex,
  onSelectStep,
  gpsActive,
  gpsError,
  onToggleGps,
  onClearRoute,
}) {
  if (!steps.length) return null;

  const currentIdx = activeStepIndex ?? 0;
  const activeStep = steps[currentIdx] || steps[0];

  return (
    <div className="glass-panel animate-fade-up space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-electric-400">
            Follow Route on Map (Real OSRM Turns)
          </p>
          <h3 className="mt-1 text-sm font-bold text-white">
            Step {currentIdx + 1} of {steps.length}: {activeStep.instruction}
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {formatDistance(activeStep.distance_meters)} &middot; ~
            {formatDuration(activeStep.duration_seconds)} baseline
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleGps}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              gpsActive
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                : 'border-slate-700/70 bg-navy-800/70 text-slate-200 hover:border-electric-400/50 hover:text-white'
            }`}
          >
            <LocateFixed className="h-3.5 w-3.5" />
            {gpsActive ? 'Stop GPS' : 'Use My GPS'}
          </button>

          <button
            type="button"
            onClick={onClearRoute}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 bg-navy-800/70 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-400/50 hover:text-rose-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Map Route
          </button>
        </div>
      </div>

      {gpsError && (
        <p className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {gpsError}
        </p>
      )}

      {/* Prev / Next step controls */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={currentIdx <= 0}
          onClick={() => onSelectStep(Math.max(0, currentIdx - 1))}
          className="btn-secondary py-1.5 text-xs"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        <span className="text-[11px] text-slate-400">
          Click any step below to zoom to that turn on the map
        </span>

        <button
          type="button"
          disabled={currentIdx >= steps.length - 1}
          onClick={() => onSelectStep(Math.min(steps.length - 1, currentIdx + 1))}
          className="btn-primary py-1.5 text-xs"
        >
          Next Turn
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable step list */}
      <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
        {steps.map((step, idx) => {
          const isActive = idx === currentIdx;
          return (
            <button
              key={`${step.index}-${idx}`}
              type="button"
              onClick={() => onSelectStep(idx)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                isActive
                  ? 'border-electric-400/60 bg-electric-500/15 text-white'
                  : 'border-slate-800/80 bg-navy-950/60 text-slate-300 hover:border-slate-600 hover:bg-navy-850/70'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[10px] font-semibold ${
                    isActive
                      ? 'border-electric-400/50 bg-electric-500/25 text-electric-200'
                      : 'border-slate-700 bg-navy-900 text-slate-400'
                  }`}
                >
                  {idx + 1}
                </span>
                <StepIcon maneuverType={step.maneuver_type} modifier={step.modifier} />
                <span className="truncate font-medium">{step.instruction}</span>
              </div>
              <span className="shrink-0 font-mono text-[11px] text-slate-400">
                {formatDistance(step.distance_meters)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
