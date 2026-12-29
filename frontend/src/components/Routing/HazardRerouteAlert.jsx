import { AlertTriangle, CheckCircle2, Clock, Route, ShieldAlert } from 'lucide-react';
import { formatDistance, formatDuration, getScoreTheme, REPORT_TYPE_META } from '../../utils/format';
import { SourceBadge } from '../Common/Badge';

/**
 * Hazard-Based Rerouting warning panel displayed when the currently selected
 * route intersects one or more active non-duplicate road hazards.
 * Never claims any route is completely safe; always lets the user keep their original route.
 */
export function HazardRerouteAlert({
  route,
  alternatives = [],
  keptOriginal = false,
  onSwitchRoute,
  onKeepOriginal,
}) {
  if (!route || !route.matched_reports?.length) return null;

  const matched = route.matched_reports;
  const directHits = matched.filter((m) => m.impact_zone === 'direct');
  const saferAlternatives = alternatives
    .filter(
      (r) =>
        r.route_id !== route.route_id &&
        r.reliability_score > route.reliability_score + 0.4,
    )
    .sort((a, b) => b.reliability_score - a.reliability_score);
  const bestAlt = saferAlternatives[0] || null;

  return (
    <div className="animate-fade-up rounded-2xl border border-amber-500/40 bg-amber-500/[0.08] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/20 text-amber-300">
            {directHits.length > 0 ? (
              <ShieldAlert className="h-5 w-5" />
            ) : (
              <AlertTriangle className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300">
              Hazard-Based Rerouting Advisory
            </p>
            <h3 className="mt-0.5 text-sm font-bold text-white">
              {directHits.length > 0
                ? `${directHits.length} reported hazard${directHits.length === 1 ? '' : 's'} directly intersect${directHits.length === 1 ? 's' : ''} this route`
                : `${matched.length} reported hazard${matched.length === 1 ? '' : 's'} lie near this corridor`}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Based on available SQLite reports only — no route is guaranteed completely safe.
              {keptOriginal && (
                <span className="ml-1 font-medium text-amber-200">
                  (You chose to keep this original route.)
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {bestAlt && !keptOriginal && (
            <button
              type="button"
              onClick={() => onSwitchRoute?.(bestAlt.route_id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-electric-500 px-3.5 py-2 text-xs font-semibold text-white shadow-glow transition hover:from-emerald-400 hover:to-electric-400"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Switch to {bestAlt.label}
            </button>
          )}
          {!keptOriginal && (
            <button
              type="button"
              onClick={() => onKeepOriginal?.(route.route_id)}
              className="btn-secondary px-3 py-2 text-xs"
            >
              Keep Original Route
            </button>
          )}
        </div>
      </div>

      {/* Intersecting hazard list */}
      <div className="mt-3.5 space-y-1.5">
        {matched.slice(0, 4).map((item) => {
          const typeMeta = REPORT_TYPE_META[item.report.report_type] || REPORT_TYPE_META.hazard;
          return (
            <div
              key={item.report.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/60 bg-navy-950/75 px-3 py-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold" style={{ color: typeMeta.color }}>
                  {typeMeta.label}
                </span>
                <span className="font-medium text-slate-100">{item.report.title}</span>
                <SourceBadge
                  isSimulated={item.report.is_simulated}
                  confirmations={item.report.confirmations}
                />
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                {item.impact_zone} · ~{formatDistance(item.distance_meters)} · -{item.penalty_applied.toFixed(1)} pts
              </span>
            </div>
          );
        })}
      </div>

      {/* Alternative comparison summary */}
      {bestAlt ? (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs">
          <div className="space-y-0.5">
            <p className="font-semibold text-emerald-200">
              Safer alternative found: {bestAlt.label} ({bestAlt.reliability_score}/100 vs.{' '}
              {route.reliability_score}/100)
            </p>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-electric-400" />
                {formatDuration(bestAlt.duration_seconds)} (
                {bestAlt.duration_seconds - route.duration_seconds >= 0 ? '+' : ''}
                {Math.round((bestAlt.duration_seconds - route.duration_seconds) / 60)} min)
              </span>
              <span className="inline-flex items-center gap-1">
                <Route className="h-3 w-3 text-slate-400" />
                {formatDistance(bestAlt.distance_meters)}
              </span>
              <span>
                {bestAlt.matched_reports?.length || 0} hazard hit(s)
              </span>
            </div>
          </div>
          {keptOriginal && (
            <button
              type="button"
              onClick={() => onSwitchRoute?.(bestAlt.route_id)}
              className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
            >
              Switch Anyway
            </button>
          )}
        </div>
      ) : (
        <div className="mt-3.5 rounded-xl border border-slate-700/60 bg-navy-950/65 px-3.5 py-2.5 text-xs text-slate-300">
          {alternatives.length <= 1
            ? 'OSRM returned only 1 drivable route for this pair, so no higher-scoring alternative is available to recommend automatically.'
            : `No alternative returned by OSRM scores higher than ${route.reliability_score}/100 on current data. Compare all options below before departing.`}
        </div>
      )}

      {/* Compact delta pills if multiple alternatives exist */}
      {alternatives.length > 1 && !bestAlt && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {alternatives
            .filter((r) => r.route_id !== route.route_id)
            .map((alt) => {
              const t = getScoreTheme(alt.reliability_score);
              return (
                <button
                  key={alt.route_id}
                  type="button"
                  onClick={() => onSwitchRoute?.(alt.route_id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700/60 bg-navy-900/75 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-electric-400/50 hover:text-white"
                >
                  <span>{alt.label}</span>
                  <span className={`font-mono font-bold ${t.text}`}>
                    {alt.reliability_score}/100
                  </span>
                </button>
              );
            })}
        </div>
      )}
    </div>
  );
}
