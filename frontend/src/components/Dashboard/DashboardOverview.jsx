import {
  AlertTriangle,
  ArrowRight,
  Compass,
  Construction,
  FileCheck2,
  ShieldAlert,
} from 'lucide-react';
import { formatRelativeTime, PRESET_CORRIDORS } from '../../utils/format';
import { ReportTypeBadge, SeverityBadge, SourceBadge } from '../Common/Badge';
import { StatCard } from '../Common/StatCard';
import { RouteMap } from '../Map/RouteMap';

export function DashboardOverview({
  alertsData,
  reports,
  routeAnalysis,
  selectedRouteId,
  onSelectRoute,
  onNavigate,
  onRunPreset,
}) {
  const summary = alertsData?.summary;
  const activeAlerts = alertsData?.active_alerts || [];
  const topAlerts = activeAlerts.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active Road Alerts"
          value={summary ? summary.active_alerts : '—'}
          subtitle={
            summary
              ? `${summary.critical_active} critical · ${summary.high_active} high severity`
              : 'Loading SQLite feed...'
          }
          icon={AlertTriangle}
          accent="rose"
          delay={0}
        />
        <StatCard
          label="Closures & Construction"
          value={summary ? summary.closures_active + summary.construction_active : '—'}
          subtitle={
            summary
              ? `${summary.closures_active} closures · ${summary.construction_active} construction`
              : 'Active corridor zones'
          }
          icon={Construction}
          accent="amber"
          delay={60}
        />
        <StatCard
          label="User vs. Demo Data"
          value={summary ? `${summary.community_submitted_count} / ${summary.simulated_demo_count}` : '—'}
          subtitle="Real user reports / Simulated demo"
          icon={ShieldAlert}
          accent="electric"
          delay={120}
        />
        <StatCard
          label="Routes Analyzed"
          value={summary ? summary.recent_analyses_count : '—'}
          subtitle="Logged OSRM verification runs"
          icon={FileCheck2}
          accent="emerald"
          delay={180}
        />
      </div>

      {/* Main split: Live corridor map + Priority Alert feed */}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="glass-panel space-y-3 p-4 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div>
              <h2 className="text-sm font-semibold text-white">Corridor Verification Map</h2>
              <p className="text-xs text-slate-400">
                OpenStreetMap basemap overlaid with active reports. Dashed rings denote simulated demo entries.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-electric-400 transition hover:text-electric-300"
            >
              Open Route Analyzer
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <RouteMap
            origin={routeAnalysis?.origin}
            destination={routeAnalysis?.destination}
            routes={routeAnalysis?.routes || []}
            selectedRouteId={selectedRouteId}
            onSelectRoute={onSelectRoute}
            reports={reports.filter((r) => r.status === 'active' && !r.is_duplicate)}
            heightClass="h-[400px]"
          />
        </div>

        {/* High-priority active alerts */}
        <div className="glass-panel flex flex-col p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Priority Alerts</h2>
              <p className="text-xs text-slate-400">Highest severity active items</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="text-xs font-semibold text-electric-400 hover:text-electric-300"
            >
              View all
            </button>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto">
            {topAlerts.length === 0 ? (
              <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 text-center">
                <p className="text-xs font-medium text-slate-300">No active alerts</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Enable demo records or submit a report.
                </p>
              </div>
            ) : (
              topAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-xl border border-slate-700/50 bg-navy-950/65 p-3 transition hover:border-electric-400/35"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SeverityBadge severity={alert.severity} />
                    <SourceBadge isSimulated={alert.is_simulated} />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-white">{alert.title}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="truncate">{alert.road_name || 'Corridor pin'}</span>
                    <span className="shrink-0 text-slate-500">{formatRelativeTime(alert.created_at)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick corridor launcher */}
      <div className="glass-panel p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">Launch Corridor Reliability Check</h2>
            <p className="text-xs text-slate-400">
              Runs real OSRM routing with alternative paths and transparent incident scoring.
            </p>
          </div>
          <Compass className="h-4 w-4 text-electric-400" />
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {PRESET_CORRIDORS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onRunPreset(preset)}
              className="group rounded-xl border border-slate-700/60 bg-navy-950/60 p-4 text-left transition-all hover:border-electric-400/50 hover:bg-navy-850/75"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-white group-hover:text-electric-300">
                  {preset.name}
                </p>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-electric-400" />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">{preset.note}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Recent community status strip */}
      {reports.length > 0 && (
        <div className="glass-panel p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Recent Road Activity</h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-electric-400 hover:text-electric-300"
            >
              Open feed
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {reports.slice(0, 3).map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-700/45 bg-navy-950/55 p-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <ReportTypeBadge type={r.report_type} />
                  <SourceBadge isSimulated={r.is_simulated} />
                </div>
                <p className="mt-2 truncate text-xs font-semibold text-slate-100">{r.title}</p>
                <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">{r.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
