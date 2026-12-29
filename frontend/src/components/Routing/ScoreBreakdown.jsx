import { AlertTriangle, CheckCircle2, Info, ShieldAlert, Sparkles } from 'lucide-react';
import { getScoreTheme, REPORT_TYPE_META } from '../../utils/format';
import { ConfidenceBadge, RouteClassBadge, SourceBadge } from '../Common/Badge';

export function ScoreBreakdown({ route, transparency }) {
  if (!route) return null;
  const theme = getScoreTheme(route.reliability_score);
  const rb = route.ranking_breakdown;

  return (
    <div className="glass-panel animate-fade-up space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-electric-400">
            Explainable Safety Score &amp; Ranking Breakdown
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-white">{route.label}</h3>
            {(route.classifications || []).map((k) => (
              <RouteClassBadge key={k} kind={k} />
            ))}
          </div>
          <p className="text-xs leading-relaxed text-slate-300">{route.explanation_summary}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <div className={`rounded-xl border px-3.5 py-2 text-right ${theme.bg} ${theme.border}`}>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-300">
              Safety Score
            </p>
            <p className={`text-2xl font-extrabold leading-none ${theme.text}`}>
              {route.reliability_score}
              <span className="text-xs font-medium text-slate-400">/100</span>
            </p>
          </div>
          <ConfidenceBadge level={route.confidence_level} />
        </div>
      </div>

      {/* Smart Route Ranking composite formula breakdown */}
      {rb && (
        <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/[0.06] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              Composite Route Rank: <span className="font-mono">{rb.composite_score.toFixed(1)}/100</span>
            </p>
            <span className="text-[11px] text-slate-400">
              Data Freshness: <strong className="text-slate-200">{route.data_freshness_label}</strong>
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: 'Safety', pct: rb.weights?.safety, val: rb.safety_component },
              { label: 'Travel Time', pct: rb.weights?.time, val: rb.time_component },
              { label: 'Distance', pct: rb.weights?.distance, val: rb.distance_component },
              { label: 'Freshness', pct: rb.weights?.freshness, val: rb.freshness_component },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-slate-700/50 bg-navy-950/65 px-3 py-2">
                <p className="text-[10px] text-slate-400">
                  {item.label} ({Math.round((item.pct || 0) * 100)}%)
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-white">{item.val.toFixed(1)}</p>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-[11px] text-slate-400">{rb.explanation}</p>
        </div>
      )}

      {/* Hazard categories + positive factors */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-slate-700/50 bg-navy-950/55 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Relevant Hazard Categories
          </p>
          {route.hazard_categories?.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {route.hazard_categories.map((cat) => {
                const m = REPORT_TYPE_META[cat] || REPORT_TYPE_META.hazard;
                return (
                  <span
                    key={cat}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${m.badgeClass}`}
                  >
                    {m.label}
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              No active non-duplicate hazard categories intersected this path.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Factors Supporting Score
          </p>
          <ul className="mt-2 space-y-1 text-xs text-slate-300">
            {(route.positive_factors || []).map((pf) => (
              <li key={pf} className="flex items-start gap-1.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{pf}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Insufficient data honesty warning */}
      {route.insufficient_data_warning && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p className="leading-relaxed">
            <strong>Reliability Limitation:</strong> {route.insufficient_data_warning}
          </p>
        </div>
      )}

      {/* Factor list */}
      <div className="space-y-2.5">
        {route.factors.map((factor, idx) => {
          const isPenalty = factor.delta < 0;
          const isWarning = factor.impact_zone === 'data_limitation';

          return (
            <div
              key={`${factor.code}-${idx}`}
              className={`rounded-xl border p-3.5 ${
                isPenalty
                  ? 'border-rose-500/25 bg-rose-500/5'
                  : isWarning
                    ? 'border-amber-500/25 bg-amber-500/5'
                    : 'border-slate-700/50 bg-navy-950/60'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  {isPenalty ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  ) : isWarning ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-white">{factor.label}</span>
                      {factor.report_id && <SourceBadge isSimulated={factor.is_simulated} />}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{factor.explanation}</p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-lg px-2 py-1 font-mono text-xs font-semibold ${
                    isPenalty
                      ? 'bg-rose-500/15 text-rose-300'
                      : isWarning
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-slate-700/40 text-slate-300'
                  }`}
                >
                  {isPenalty ? factor.delta.toFixed(1) : isWarning ? 'Not tracked' : 'Base 100'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Transparency footer */}
      {transparency && (
        <div className="flex items-start gap-2 rounded-xl border border-slate-700/50 bg-navy-950/70 px-3.5 py-2.5 text-[11px] text-slate-400">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-electric-400" />
          <p className="leading-relaxed">
            <strong className="text-slate-200">Source:</strong> {transparency.routing_source} &middot;{' '}
            <strong className="text-slate-200">Model:</strong> {transparency.scoring_model_version} &middot;{' '}
            <strong className="text-slate-200">Verification:</strong> {transparency.verification_status}
            {transparency.excluded_duplicate_count > 0 && (
              <>
                {' '}
                &middot;{' '}
                <strong className="text-purple-300">
                  {transparency.excluded_duplicate_count} duplicate report(s) excluded from scoring
                </strong>
              </>
            )}
            .
          </p>
        </div>
      )}
    </div>
  );
}
