import { CheckCircle2, MapPin, RotateCcw, ThumbsUp, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatRelativeTime } from '../../utils/format';
import { DuplicateBadge, ReportTypeBadge, SeverityBadge, SourceBadge, StatusBadge } from '../Common/Badge';

export function ReportFeed({ reports = [], onVerify, onToggleStatus, onDelete, onJumpToMap }) {
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');

  const filtered = useMemo(() => {
    return reports.filter((r) => {
      if (typeFilter !== 'all' && r.report_type !== typeFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (sourceFilter === 'user' && r.is_simulated) return false;
      if (sourceFilter === 'simulated' && !r.is_simulated) return false;
      if (sourceFilter === 'unique' && r.is_duplicate) return false;
      if (sourceFilter === 'duplicate' && !r.is_duplicate) return false;
      return true;
    });
  }, [reports, typeFilter, statusFilter, sourceFilter]);

  return (
    <div className="space-y-4">
      {/* Filter toolbar */}
      <div className="glass-panel flex flex-wrap items-center gap-3 p-4">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="input-dark w-auto py-2 text-xs"
          aria-label="Filter by report type"
        >
          <option value="all">All Types</option>
          <option value="closure">Road Closures</option>
          <option value="construction">Construction</option>
          <option value="flooding">Flooding</option>
          <option value="accident">Incidents</option>
          <option value="hazard">Hazards</option>
          <option value="surface">Surface Issues</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-dark w-auto py-2 text-xs"
          aria-label="Filter by status"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="resolved">Resolved Only</option>
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="input-dark w-auto py-2 text-xs"
          aria-label="Filter by source"
        >
          <option value="all">All Sources</option>
          <option value="user">Community Reports Only</option>
          <option value="simulated">Simulated Demo Only</option>
          <option value="unique">Unique Only (Exclude Duplicates)</option>
          <option value="duplicate">Flagged Duplicates Only</option>
        </select>

        <span className="ml-auto text-xs text-slate-400">
          Showing <strong className="text-white">{filtered.length}</strong> of {reports.length} reports
        </span>
      </div>

      {/* Feed */}
      {filtered.length === 0 ? (
        <div className="glass-panel p-10 text-center">
          <p className="text-sm font-medium text-slate-300">No reports match the current filters.</p>
          <p className="mt-1 text-xs text-slate-500">
            Adjust filters above or click "Report Road Issue" to log a real road observation.
          </p>
        </div>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {filtered.map((report) => (
            <article key={report.id} className="glass-panel-hover flex flex-col justify-between gap-4 p-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <ReportTypeBadge type={report.report_type} />
                  <SeverityBadge severity={report.severity} />
                  <StatusBadge status={report.status} />
                  <SourceBadge
                    isSimulated={report.is_simulated}
                    confirmations={report.confirmations}
                  />
                  {report.is_duplicate && (
                    <DuplicateBadge
                      duplicateOfId={report.duplicate_of_id}
                      similarity={report.duplicate_similarity}
                    />
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-white">{report.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{report.description}</p>
                  {report.is_duplicate && report.duplicate_reason && (
                    <p className="mt-1.5 rounded-lg border border-purple-400/30 bg-purple-500/10 px-2.5 py-1 text-[11px] text-purple-200">
                      Excluded from safety scoring: {report.duplicate_reason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <MapPin className="h-3.5 w-3.5 text-electric-400" />
                    {report.road_name || `${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)}`}
                  </span>
                  <span>Radius: {report.radius_meters} m</span>
                  <span>By {report.reported_by}</span>
                  <span>{formatRelativeTime(report.created_at)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onVerify?.(report.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-navy-950/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-electric-400/50 hover:text-electric-300"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Confirm ({report.confirmations})
                  </button>

                  {onJumpToMap && (
                    <button
                      type="button"
                      onClick={() => onJumpToMap(report)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700/70 bg-navy-950/70 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-electric-400/50 hover:text-white"
                    >
                      View
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onToggleStatus?.(report.id, report.status === 'active' ? 'resolved' : 'active')
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700/70 bg-navy-950/70 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-300"
                    title={report.status === 'active' ? 'Mark resolved' : 'Re-open alert'}
                  >
                    {report.status === 'active' ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolve
                      </>
                    ) : (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete?.(report.id)}
                    className="rounded-lg border border-slate-700/60 bg-navy-950/70 p-1.5 text-slate-400 transition hover:border-rose-500/50 hover:text-rose-300"
                    title="Delete report"
                    aria-label="Delete report"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
