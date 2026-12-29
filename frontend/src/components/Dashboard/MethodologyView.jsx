import { AlertTriangle, CheckCircle2, Database, Layers, Route, ShieldCheck } from 'lucide-react';

const PENALTY_ROWS = [
  { type: 'Road Closure', low: '-10', medium: '-18', high: '-28', critical: '-38' },
  { type: 'Flooding', low: '-8', medium: '-15', high: '-24', critical: '-32' },
  { type: 'Accident / Incident', low: '-7', medium: '-13', high: '-21', critical: '-28' },
  { type: 'Construction', low: '-5', medium: '-10', high: '-16', critical: '-22' },
  { type: 'Road Hazard', low: '-4', medium: '-9', high: '-15', critical: '-20' },
  { type: 'Surface Issue', low: '-3', medium: '-7', high: '-12', critical: '-16' },
];

export function MethodologyView() {
  return (
    <div className="space-y-6">
      <div className="glass-panel p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-electric-400/30 bg-electric-500/15 p-2.5 text-electric-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">No Black-Box Claims. Zero Fabricated Live Data.</h2>
            <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-slate-300">
              RouteGuard AI uses a deterministic, auditable scoring model (
              <code className="rounded bg-navy-950 px-1.5 py-0.5 font-mono text-electric-300">
                deterministic-v1.1
              </code>
              ) that overlays active, non-duplicate SQLite road reports directly onto real
              OpenStreetMap route geometry returned by OSRM. Every point deduction, ranking weight,
              and duplicate flag is fully inspectable.
            </p>
          </div>
        </div>
      </div>

      {/* Data sources honesty grid */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="glass-panel p-5">
          <Route className="h-5 w-5 text-emerald-400" />
          <h3 className="mt-3 text-sm font-semibold text-white">Real Routing & Geocoding</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Uses OpenStreetMap Nominatim for address search and the public OSRM routing server for real road
            polylines, distances, baseline durations, and alternative routes.
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> Connected (upstream dependent)
          </p>
        </div>

        <div className="glass-panel p-5">
          <Database className="h-5 w-5 text-amber-400" />
          <h3 className="mt-3 text-sm font-semibold text-white">SQLite Reports & Demo Seed</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Community reports persist in local SQLite. Initial seeded records are explicitly flagged{' '}
            <code className="font-mono text-amber-300">is_simulated = 1</code> and can be toggled off at any
            time via the transparency banner.
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" /> Clearly labeled
          </p>
        </div>

        <div className="glass-panel p-5">
          <Layers className="h-5 w-5 text-slate-400" />
          <h3 className="mt-3 text-sm font-semibold text-white">Live Traffic & Official Feeds</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Real-time traffic speed sensors, municipal DOT APIs, and satellite road-blockage verification are
            not connected in this prototype. RouteGuard explicitly caps confidence instead of guessing.
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
            Not connected (roadmap)
          </p>
        </div>
      </div>

      {/* Scoring matrix */}
      <div className="glass-panel overflow-hidden">
        <div className="border-b border-slate-800 px-5 py-4">
          <h3 className="text-sm font-semibold text-white">Base Penalty Matrix (0–100 Scale)</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Routes begin at 100 baseline points. Direct hits fall inside the report impact radius; nearby
            corridor passes (up to 800 m) apply 35% of the direct penalty. Each additional confirmation adds
            +5% weight (capped at 1.40×), scaled by transparent data freshness (≤6h: 1.00×, ≤24h: 0.90×,
            ≤72h: 0.78×, &gt;72h: 0.65×).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-navy-950/60 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3">Report Type</th>
                <th className="px-4 py-3">Low</th>
                <th className="px-4 py-3">Medium</th>
                <th className="px-4 py-3">High</th>
                <th className="px-4 py-3">Critical</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono">
              {PENALTY_ROWS.map((row) => (
                <tr key={row.type}>
                  <td className="px-5 py-3 font-sans font-medium text-slate-200">{row.type}</td>
                  <td className="px-4 py-3 text-sky-300">{row.low}</td>
                  <td className="px-4 py-3 text-amber-300">{row.medium}</td>
                  <td className="px-4 py-3 text-orange-300">{row.high}</td>
                  <td className="px-4 py-3 text-rose-300">{row.critical}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Smart Ranking & Duplicate Detection Rules */}
      <div className="glass-panel grid gap-4 p-5 md:grid-cols-2">
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
            Smart Route Ranking Weights
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Composite score = <strong>55% Safety</strong> + <strong>25% Est. Travel Time</strong> +{' '}
            <strong>15% Distance</strong> + <strong>5% Data Freshness</strong>. Routes are labeled{' '}
            <em>Recommended</em> (best composite), <em>Safest</em> (highest safety score), and{' '}
            <em>Fastest</em> (shortest baseline ETA).
          </p>
        </div>
        <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-purple-300">
            Duplicate Incident Detection
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            New submissions matching an active report in the <strong>same category</strong> within{' '}
            <strong>250 m &amp; 24 h</strong> (or <strong>100 m &amp; 48 h</strong>) and ≥50%
            similarity are preserved with a <em>Potential Duplicate</em> flag and{' '}
            <strong>excluded from route safety deductions</strong>.
          </p>
        </div>
      </div>

      {/* Separate Current Working Features vs. Future AI Prediction Roadmap */}
      <div className="glass-panel grid gap-4 p-5 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
            Currently Working Prototype
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-slate-300">
            <li>• Real OpenStreetMap Nominatim/Photon geocoding &amp; OSRM routing</li>
            <li>• Deterministic 0–100 proximity + confirmation + freshness scoring</li>
            <li>• SQLite community incident reporting with confirm/resolve controls</li>
            <li>• Working “Navigate with Google Maps” directions handoff</li>
          </ul>
        </div>
        <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-300">
            Future AI Prediction Roadmap (Not Yet Active)
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs text-slate-400">
            <li>• Historical crash &amp; weather risk forecasting models</li>
            <li>• Official municipal DOT closure &amp; construction API feeds</li>
            <li>• Live probe-speed traffic congestion verification</li>
            <li>• Photo-verified incident moderation &amp; automated expiry</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
