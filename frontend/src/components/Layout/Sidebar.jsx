import {
  Activity,
  AlertTriangle,
  BookOpen,
  Bot,
  Compass,
  LayoutDashboard,
  MessageSquareWarning,
  ShieldCheck,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'planner', label: 'Route Analyzer', icon: Compass },
  { id: 'assistant', label: 'Journey Assistant', icon: Bot },
  { id: 'alerts', label: 'Road Alerts', icon: AlertTriangle },
  { id: 'reports', label: 'Community Reports', icon: MessageSquareWarning },
  { id: 'methodology', label: 'Scoring & Data', icon: BookOpen },
];

export function Sidebar({ activeView, onNavigate, onGoHome, activeAlertCount = 0, mobileOpen, onCloseMobile }) {
  const navContent = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-5">
        <button
          type="button"
          onClick={() => {
            onGoHome?.();
            onCloseMobile?.();
          }}
          className="group flex items-center gap-3 text-left transition hover:opacity-95"
          title="Back to RouteGuard AI Home"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-electric-400 to-blue-700 shadow-glow transition group-hover:shadow-glow-cyan">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold tracking-tight text-white">RouteGuard</span>
              <span className="rounded bg-electric-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-electric-300">
                AI
              </span>
            </div>
            <p className="text-[11px] text-slate-400 group-hover:text-electric-300/90">
              {onGoHome ? '← Home · Platform' : 'Road Verification Platform'}
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1.5 px-3 py-5">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Workspace
        </p>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onNavigate(id);
                onCloseMobile?.();
              }}
              className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'border border-electric-400/35 bg-gradient-to-r from-electric-500/20 to-blue-600/10 text-white shadow-sm'
                  : 'border border-transparent text-slate-400 hover:bg-navy-800/70 hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 transition-colors ${
                    isActive ? 'text-electric-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                {label}
              </span>
              {id === 'alerts' && activeAlertCount > 0 && (
                <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                  {activeAlertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Honest Data Status Card */}
      <div className="border-t border-slate-800/80 p-4">
        <div className="rounded-xl border border-slate-700/60 bg-navy-950/80 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Activity className="h-3.5 w-3.5 text-electric-400" />
            Prototype Engine v0.1
          </div>
          <ul className="mt-2.5 space-y-1.5 text-[11px] text-slate-400">
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              OSRM / OSM Routing
            </li>
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Simulated Demo Seed
            </li>
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
              Live Traffic: Off
            </li>
          </ul>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-navy-900/70 backdrop-blur-xl lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] border-r border-slate-700/60 bg-navy-900 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
