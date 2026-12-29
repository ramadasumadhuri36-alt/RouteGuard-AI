import { Menu, Moon, Plus, RefreshCw, Sun } from 'lucide-react';

const VIEW_TITLES = {
  dashboard: {
    title: 'Command Dashboard',
    subtitle: 'Monitor road alerts, inspect corridors, and verify route reliability.',
  },
  planner: {
    title: 'Route Analyzer',
    subtitle: 'Compare OpenStreetMap alternatives scored against active closure and hazard reports.',
  },
  assistant: {
    title: 'AI Journey Assistant',
    subtitle: 'Ask grounded questions about your selected route, safety scores, hazards, and alternatives.',
  },
  alerts: {
    title: 'Road Alert Dashboard',
    subtitle: 'Active closures, construction advisories, and resolved road incidents.',
  },
  reports: {
    title: 'Community Reports',
    subtitle: 'Submit, verify, and manage crowd-reported road conditions.',
  },
  methodology: {
    title: 'Scoring & Data Policy',
    subtitle: 'How RouteGuard AI calculates reliability scores and handles data honesty.',
  },
};

export function TopBar({
  activeView,
  backendOnline,
  onOpenMobile,
  onOpenReportModal,
  onRefresh,
  refreshing,
  isDark = true,
  onToggleTheme,
}) {
  const meta = VIEW_TITLES[activeView] || VIEW_TITLES.dashboard;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-navy-950/80 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobile}
            className="rounded-xl border border-slate-700/70 bg-navy-900 p-2 text-slate-300 hover:border-electric-400/50 hover:text-white lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">{meta.title}</h1>
            <p className="hidden text-xs text-slate-400 sm:block">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Backend health indicator */}
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
              backendOnline === true
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : backendOnline === false
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  : 'border-slate-600 bg-navy-850 text-slate-400'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendOnline === true
                  ? 'animate-pulse-soft bg-emerald-400'
                  : backendOnline === false
                    ? 'bg-rose-400'
                    : 'bg-slate-400'
              }`}
            />
            <span className="hidden sm:inline">
              {backendOnline === true
                ? 'API Connected'
                : backendOnline === false
                  ? 'API Offline'
                  : 'Checking API...'}
            </span>
          </div>

          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="rounded-xl border border-slate-700/70 bg-navy-900/90 p-2 text-slate-300 transition hover:border-electric-400/50 hover:text-white"
              title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-sky-600" />}
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            className="rounded-xl border border-slate-700/70 bg-navy-900/90 p-2 text-slate-300 transition hover:border-electric-400/50 hover:text-white"
            title="Refresh alerts and reports"
            aria-label="Refresh data"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-electric-400' : ''}`} />
          </button>

          <button type="button" onClick={onOpenReportModal} className="btn-primary py-2 text-xs sm:text-sm">
            <Plus className="h-4 w-4" />
            <span>Report Road Issue</span>
          </button>
        </div>
      </div>
    </header>
  );
}
