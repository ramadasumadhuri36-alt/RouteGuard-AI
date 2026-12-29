export function StatCard({ label, value, subtitle, icon: Icon, accent = 'electric', delay = 0 }) {
  const accents = {
    electric: 'text-electric-400 bg-electric-500/15 border-electric-400/25',
    rose: 'text-rose-400 bg-rose-500/15 border-rose-400/25',
    amber: 'text-amber-400 bg-amber-500/15 border-amber-400/25',
    emerald: 'text-emerald-400 bg-emerald-500/15 border-emerald-400/25',
  };

  return (
    <div
      className="glass-panel-hover animate-fade-up p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</p>
          {subtitle && <p className="mt-1.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`rounded-xl border p-2.5 ${accents[accent] || accents.electric}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
