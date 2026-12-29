import { CheckCircle2, Construction, ShieldAlert, ThumbsUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatRelativeTime } from '../../utils/format';
import { DuplicateBadge, ReportTypeBadge, SeverityBadge, SourceBadge, StatusBadge } from '../Common/Badge';

export function AlertsPanel({ alertsData, onVerify, onToggleStatus }) {
  const [severityFilter, setSeverityFilter] = useState('all');

  const activeAlerts = alertsData?.active_alerts || [];
  const resolvedAlerts = alertsData?.recent_resolved || [];
  const summary = alertsData?.summary;

  const filteredActive = useMemo(() => {
    if (severityFilter === 'all') return activeAlerts;
    return activeAlerts.filter((a) => a.severity === severityFilter);
  }, [activeAlerts, severityFilter]);

  return (
    <div className="space-y-6">
      {/* Quick severity filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all', label: `All Active (${summary?.active_alerts ?? 0})` },
          { id: 'critical', label: `Critical (${summary?.critical_active ?? 0})` },
          { id: 'high', label: `High (${summary?.high_active ?? 0})` },
          { id: 'medium', label: 'Medium' },
          { id: 'low', label: 'Low' },
        ].map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setSeverityFilter(pill.id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
              severityFilter === pill.id
                ? 'border-electric-400/60 bg-electric-500/20 text-electric-300'
                : 'border-slate-700/70 bg-navy-900/70 text-slate-400 hover:border-slate-500 hover:text-white'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* Active Alerts Table */}
      <div className="glass-panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-400" />
            <h2 className="text-sm font-semibold text-white">Active Road Closures & Alerts</h2>
          </div>
          <span className="text-xs text-slate-400">{filteredActive.length} active</span>
        </div>

        {filteredActive.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No active alerts match this severity level.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="border-b border-slate-800 bg-navy-950/60 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3">Alert / Corridor</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Origin</th>
                  <th className="px-4 py-3">Confirmed</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredActive.map((alert) => (
                  <tr key={alert.id} className="transition hover:bg-navy-850/60">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-white">{alert.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {alert.road_name || `${alert.latitude.toFixed(4)}, ${alert.longitude.toFixed(4)}`}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <ReportTypeBadge type={alert.report_type} />
                    </td>
                    <td className="px-4 py-3.5">
                      <SeverityBadge severity={alert.severity} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SourceBadge
                          isSimulated={alert.is_simulated}
                          confirmations={alert.confirmations}
                        />
                        {alert.is_duplicate && (
                          <DuplicateBadge
                            duplicateOfId={alert.duplicate_of_id}
                            similarity={alert.duplicate_similarity}
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-200">{alert.confirmations}</td>
                    <td className="px-4 py-3.5 text-slate-400">{formatRelativeTime(alert.updated_at)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onVerify?.(alert.id)}
                          className="rounded-lg border border-slate-700 bg-navy-950/70 px-2 py-1 text-[11px] text-slate-200 transition hover:border-electric-400/50 hover:text-electric-300"
                          title="Confirm alert"
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleStatus?.(alert.id, 'resolved')}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-navy-950/70 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-300"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Resolve
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recently resolved */}
      <div className="glass-panel p-5">
        <div className="mb-3 flex items-center gap-2">
          <Construction className="h-4 w-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-white">Recently Resolved Incidents</h3>
        </div>
        {resolvedAlerts.length === 0 ? (
          <p className="text-xs text-slate-500">No resolved incidents recorded yet.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {resolvedAlerts.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-navy-950/55 px-4 py-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={r.status} />
                    <SourceBadge isSimulated={r.is_simulated} />
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-slate-200">{r.title}</p>
                  <p className="text-[11px] text-slate-500">{r.road_name || 'Corridor pin'}</p>
                </div>
                <span className="text-[11px] text-slate-500">{formatRelativeTime(r.updated_at)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
