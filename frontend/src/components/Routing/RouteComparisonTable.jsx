import { Clock, Route } from 'lucide-react';
import { formatDistance, formatDuration, getScoreTheme } from '../../utils/format';
import { RouteClassBadge } from '../Common/Badge';

/**
 * Side-by-side comparison table across all returned OSRM route alternatives.
 */
export function RouteComparisonTable({ routes = [], selectedRouteId, onSelectRoute }) {
  if (!routes.length) return null;

  return (
    <div className="glass-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-5 py-3.5">
        <div>
          <h3 className="text-sm font-semibold text-white">Smart Route Ranking Comparison</h3>
          <p className="text-[11px] text-slate-400">
            Transparent weighted rank: 55% safety · 25% est. time · 15% distance · 5% data freshness
          </p>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          {routes.length} option{routes.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-slate-800/80 bg-navy-950/60 text-[10px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-2.5">Route</th>
              <th className="px-3 py-2.5">Classification</th>
              <th className="px-3 py-2.5">Distance</th>
              <th className="px-3 py-2.5">Est. Time</th>
              <th className="px-3 py-2.5">Hazards</th>
              <th className="px-3 py-2.5">Freshness</th>
              <th className="px-3 py-2.5 text-right">Safety</th>
              <th className="px-4 py-2.5 text-right">Rank</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {routes.map((r) => {
              const isSelected = r.route_id === selectedRouteId;
              const theme = getScoreTheme(r.reliability_score);
              const classes = r.classifications?.length
                ? r.classifications
                : r.is_recommended
                  ? ['recommended']
                  : [];
              return (
                <tr
                  key={r.route_id}
                  onClick={() => onSelectRoute?.(r.route_id)}
                  className={`cursor-pointer transition ${
                    isSelected ? 'bg-electric-500/10' : 'hover:bg-navy-850/55'
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isSelected ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]' : 'bg-slate-600'
                        }`}
                      />
                      <div>
                        <p className="font-semibold text-white">{r.label}</p>
                        <p className="max-w-[160px] truncate text-[10px] text-slate-400">
                          {r.summary}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      {classes.length > 0 ? (
                        classes.map((k) => <RouteClassBadge key={k} kind={k} />)
                      ) : (
                        <span className="text-[11px] text-slate-500">Alternative</span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-200">
                    <span className="inline-flex items-center gap-1">
                      <Route className="h-3 w-3 text-slate-400" />
                      {formatDistance(r.distance_meters)}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-200">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-electric-400" />
                      {formatDuration(r.duration_seconds)}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-slate-300">
                    {r.matched_reports?.length || 0} hit{(r.matched_reports?.length || 0) === 1 ? '' : 's'}
                  </td>
                  <td className="px-3 py-3 text-[11px] text-slate-400">
                    {r.data_freshness_label || '—'}
                  </td>
                  <td className={`px-3 py-3 text-right font-mono font-bold ${theme.text}`}>
                    {r.reliability_score}/100
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-cyan-300">
                    {r.ranking_score ? r.ranking_score.toFixed(1) : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
