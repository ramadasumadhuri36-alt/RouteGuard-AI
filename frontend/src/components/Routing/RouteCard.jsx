import { AlertTriangle, Clock, ExternalLink, Navigation, Route } from 'lucide-react';
import { buildGoogleMapsUrl, formatDistance, formatDuration, getScoreTheme, REPORT_TYPE_META } from '../../utils/format';
import { ConfidenceBadge, RouteClassBadge } from '../Common/Badge';

function ScoreRing({ score, size = 56 }) {
  const theme = getScoreTheme(score);
  const stroke = 5;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;

  return (
    <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(51,65,85,0.45)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={theme.stroke}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.55s ease' }}
        />
      </svg>
      <span className={`absolute text-sm font-bold ${theme.text}`}>{Math.round(score)}</span>
    </div>
  );
}

export function RouteCard({
  route,
  origin = null,
  destination = null,
  selected,
  onSelect,
  onStartNavigation,
  isNavigating = false,
}) {
  const theme = getScoreTheme(route.reliability_score);
  const hits = route.matched_reports?.length || 0;
  const googleMapsUrl = buildGoogleMapsUrl(origin, destination);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(route.route_id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(route.route_id);
        }
      }}
      className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition-all duration-200 ${
        selected
          ? 'border-electric-400/65 bg-navy-850/90 shadow-glow'
          : 'border-slate-700/50 bg-navy-900/65 hover:border-slate-500/70 hover:bg-navy-850/60'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <ScoreRing score={route.reliability_score} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-sm font-semibold text-white">{route.label}</h3>
            {(route.classifications?.length
              ? route.classifications
              : route.is_recommended
                ? ['recommended']
                : []
            ).map((kind) => (
              <RouteClassBadge key={kind} kind={kind} />
            ))}
          </div>

          <p className="mt-0.5 truncate text-xs text-slate-400">{route.summary}</p>

          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-electric-400" />
              {formatDuration(route.duration_seconds)}
              <span className="text-[10px] text-slate-500">(base)</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Route className="h-3.5 w-3.5 text-slate-400" />
              {formatDistance(route.distance_meters)}
            </span>
            <span className={`inline-flex items-center gap-1 font-medium ${hits > 0 ? theme.text : 'text-emerald-400'}`}>
              <AlertTriangle className="h-3.5 w-3.5" />
              {hits === 0 ? 'No reported alerts' : `${hits} alert${hits === 1 ? '' : 's'} near path`}
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${theme.bg} ${theme.border} ${theme.text}`}>
              {theme.label}
            </span>
            <ConfidenceBadge level={route.confidence_level} />
            {route.ranking_score > 0 && (
              <span
                className="rounded-full border border-slate-700/70 bg-navy-950/70 px-2 py-0.5 font-mono text-[10px] text-cyan-300"
                title={route.ranking_breakdown?.explanation || 'Smart route composite rank'}
              >
                Rank {route.ranking_score.toFixed(1)}
              </span>
            )}
            {route.data_freshness_label && (
              <span className="rounded-full border border-slate-700/60 bg-navy-950/60 px-2 py-0.5 text-[10px] text-slate-400">
                {route.data_freshness_label}
              </span>
            )}
            {route.includes_simulated_impacts && (
              <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                {route.simulated_impact_count} simulated hit{route.simulated_impact_count === 1 ? '' : 's'}
              </span>
            )}
          </div>

          {route.hazard_categories?.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1">
              {route.hazard_categories.map((cat) => {
                const m = REPORT_TYPE_META[cat] || REPORT_TYPE_META.hazard;
                return (
                  <span
                    key={cat}
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${m.badgeClass}`}
                  >
                    {m.label}
                  </span>
                );
              })}
            </div>
          )}

          {selected && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {onStartNavigation && !isNavigating && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStartNavigation();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-electric-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-glow transition hover:from-emerald-400 hover:to-electric-400"
                >
                  <Navigation className="h-3.5 w-3.5 fill-current" />
                  START Navigation
                </button>
              )}
              {googleMapsUrl && (
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-electric-400/45 bg-electric-500/15 px-3 py-1.5 text-xs font-semibold text-electric-300 transition hover:border-electric-300 hover:bg-electric-500/25 hover:text-white"
                  title="Open this route in Google Maps for turn-by-turn navigation"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Navigate with Google Maps
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
