import { AlertTriangle, CheckCircle2, Copy, Info, ShieldAlert, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { REPORT_TYPE_META, SEVERITY_META } from '../../utils/format';

export function SeverityBadge({ severity }) {
  const meta = SEVERITY_META[severity] || SEVERITY_META.medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${meta.className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.dot }} />
      {meta.label}
    </span>
  );
}

export function ReportTypeBadge({ type }) {
  const meta = REPORT_TYPE_META[type] || REPORT_TYPE_META.hazard;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export function SourceBadge({ isSimulated, confirmations = 0 }) {
  if (isSimulated) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300"
        title="Seeded demo record for prototype evaluation — not live road data"
      >
        <AlertTriangle className="h-3 w-3" />
        Simulated Demo
      </span>
    );
  }
  if (confirmations >= 3) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300"
        title="Community-submitted report confirmed by 3+ users (not official municipal DOT data)"
      >
        <CheckCircle2 className="h-3 w-3" />
        Community Confirmed
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-electric-400/40 bg-electric-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-electric-300"
      title="Submitted through this RouteGuard AI instance"
    >
      <CheckCircle2 className="h-3 w-3" />
      Community Reported
    </span>
  );
}

export function StatusBadge({ status }) {
  if (status === 'resolved') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
        Resolved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-medium text-rose-300">
      <ShieldAlert className="h-3 w-3" />
      Active
    </span>
  );
}

export function ConfidenceBadge({ level }) {
  const styles = {
    moderate: 'border-sky-500/35 bg-sky-500/15 text-sky-300',
    'low-moderate': 'border-amber-500/35 bg-amber-500/15 text-amber-300',
    low: 'border-slate-500/40 bg-slate-500/15 text-slate-300',
  };
  const labels = {
    moderate: 'Confidence: Moderate',
    'low-moderate': 'Confidence: Low–Mod',
    low: 'Confidence: Low',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${styles[level] || styles.low}`}
      title="Reflects data coverage honestly — live traffic feeds are not connected in this prototype."
    >
      <Info className="h-3 w-3" />
      {labels[level] || 'Confidence: Low'}
    </span>
  );
}

export function RouteClassBadge({ kind }) {
  const map = {
    recommended: {
      label: 'Recommended',
      icon: Sparkles,
      className: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-300',
    },
    safest: {
      label: 'Safest',
      icon: ShieldCheck,
      className: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
    },
    fastest: {
      label: 'Fastest',
      icon: Zap,
      className: 'border-sky-500/45 bg-sky-500/15 text-sky-300',
    },
  };
  const cfg = map[kind];
  if (!cfg) return null;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${cfg.className}`}
    >
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

export function DuplicateBadge({ duplicateOfId, similarity }) {
  const pct = similarity != null ? ` · ${Math.round(similarity * 100)}%` : '';
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-purple-400/45 bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-300"
      title="Flagged as a potential duplicate and excluded from route safety penalties to prevent double-counting."
    >
      <Copy className="h-3 w-3" />
      Potential Duplicate{duplicateOfId ? ` (#${duplicateOfId})` : ''}{pct}
    </span>
  );
}
