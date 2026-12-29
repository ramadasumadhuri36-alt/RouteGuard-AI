import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  CornerUpLeft,
  CornerUpRight,
  ExternalLink,
  Flag,
  LocateFixed,
  Navigation,
  RefreshCw,
  Route,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { buildGoogleMapsUrl, formatDistance, formatDuration, REPORT_TYPE_META } from '../../utils/format';
import { computeRemainingMetrics, haversineMeters } from '../../utils/geo';
import { SourceBadge } from '../Common/Badge';

function ManeuverIcon({ maneuverType, modifier, className = 'h-6 w-6' }) {
  const m = `${maneuverType || ''} ${modifier || ''}`.toLowerCase();
  if (m.includes('arrive')) return <Flag className={`${className} text-emerald-300`} />;
  if (m.includes('left')) return <CornerUpLeft className={`${className} text-electric-300`} />;
  if (m.includes('right')) return <CornerUpRight className={`${className} text-electric-300`} />;
  return <Navigation className={`${className} text-electric-300`} />;
}

export function NavigationHUD({
  route,
  origin = null,
  destination = null,
  saferAlternative = null,
  activeStepIndex = 0,
  onSelectStep,
  gpsStatus = 'idle', // 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable'
  gpsError = '',
  userLocation = null,
  voiceEnabled = true,
  onToggleVoice,
  onStartNavigation,
  onEndNavigation,
  onSwitchToSafer,
  onRecalculateFromGps,
  onRecenterGps,
  recalculating = false,
  isNavigating = false,
}) {
  const [showAllSteps, setShowAllSteps] = useState(false);

  const steps = route?.steps || [];
  const currentIdx = Math.max(0, Math.min(Math.max(0, steps.length - 1), activeStepIndex));
  const activeStep = steps[currentIdx];

  const remaining = useMemo(
    () => computeRemainingMetrics(steps, currentIdx, userLocation),
    [steps, currentIdx, userLocation],
  );

  // Measure distance from current position (live GPS or current step) to every reported incident on route
  const upcomingIncidents = useMemo(() => {
    const matched = route?.matched_reports || [];
    if (!matched.length) return [];

    const refPoint =
      userLocation ||
      (activeStep?.location?.length === 2
        ? { lat: activeStep.location[0], lng: activeStep.location[1] }
        : null);

    return matched
      .map((m) => {
        const distFromUser = refPoint
          ? haversineMeters(refPoint.lat, refPoint.lng, m.report.latitude, m.report.longitude)
          : m.distance_meters;
        return {
          ...m,
          distFromUser,
        };
      })
      .sort((a, b) => a.distFromUser - b.distFromUser);
  }, [route?.matched_reports, userLocation, activeStep]);

  if (!route) return null;

  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const googleMapsUrl = buildGoogleMapsUrl(origin, destination);

  return (
    <div className="glass-panel animate-fade-up overflow-hidden">
      {/* Top Google-Maps-inspired instruction banner */}
      {isNavigating ? (
        <div className="border-b border-electric-400/30 bg-gradient-to-r from-navy-850 via-blue-950/80 to-navy-850 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-electric-400/40 bg-electric-500/20 shadow-glow">
                <ManeuverIcon
                  maneuverType={activeStep?.maneuver_type}
                  modifier={activeStep?.modifier}
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Navigating
                  </span>
                  <span className="text-[11px] font-medium text-slate-300">
                    Step {currentIdx + 1} of {steps.length}
                  </span>
                  {gpsStatus === 'active' && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                      GPS Live
                      {userLocation?.accuracy ? ` (±${Math.round(userLocation.accuracy)}m)` : ''}
                    </span>
                  )}
                  {gpsStatus === 'requesting' && (
                    <span className="text-[11px] text-sky-300">Requesting GPS permission...</span>
                  )}
                </div>

                <h3 className="mt-1 text-base font-bold text-white sm:text-lg">
                  {activeStep?.instruction || 'Follow the highlighted route'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-300">
                  In <strong className="text-electric-300">{formatDistance(activeStep?.distance_meters)}</strong>
                  {steps[currentIdx + 1] && (
                    <span className="text-slate-400">
                      {' '}
                      &middot; Then: {steps[currentIdx + 1].instruction}
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Right controls */}
            <div className="flex shrink-0 items-center gap-2">
              {speechSupported && (
                <button
                  type="button"
                  onClick={onToggleVoice}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    voiceEnabled
                      ? 'border-electric-400/50 bg-electric-500/20 text-electric-200'
                      : 'border-slate-600 bg-navy-900/80 text-slate-400 hover:text-white'
                  }`}
                  title={voiceEnabled ? 'Mute voice guidance' : 'Enable voice guidance'}
                >
                  {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  <span className="hidden sm:inline">{voiceEnabled ? 'Voice On' : 'Muted'}</span>
                </button>
              )}

              {gpsStatus === 'active' && (
                <button
                  type="button"
                  onClick={onRecenterGps}
                  className="rounded-xl border border-slate-600 bg-navy-900/80 p-2 text-slate-200 transition hover:border-electric-400/50 hover:text-white"
                  title="Center map on my GPS position"
                  aria-label="Center map on GPS"
                >
                  <LocateFixed className="h-4 w-4 text-emerald-400" />
                </button>
              )}

              <button
                type="button"
                onClick={onEndNavigation}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-500/20 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/35 hover:text-white"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                End Navigation
              </button>
            </div>
          </div>

          {/* Remaining distance / ETA / Baseline honesty strip */}
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-700/50 pt-3 text-xs">
            <div className="inline-flex items-center gap-1.5 text-white">
              <Route className="h-4 w-4 text-electric-400" />
              <span className="font-bold">{formatDistance(remaining.distanceMeters)}</span>
              <span className="text-slate-400">remaining</span>
            </div>
            <div className="inline-flex items-center gap-1.5 text-white">
              <Clock className="h-4 w-4 text-emerald-400" />
              <span className="font-bold">{formatDuration(remaining.durationSeconds)}</span>
              <span className="text-slate-400">ETA {remaining.etaClock}</span>
            </div>
            <span className="text-[11px] text-amber-200/80">
              Baseline OSRM speed estimate (live traffic not connected)
            </span>
          </div>
        </div>
      ) : (
        /* Pre-navigation bar with prominent START button */
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 p-4 sm:px-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-electric-400">
              Ready to Navigate
            </p>
            <h3 className="mt-0.5 text-sm font-bold text-white">
              {route.label} &middot; {formatDistance(route.distance_meters)} &middot; ~
              {formatDuration(route.duration_seconds)} baseline
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {steps.length} real OpenStreetMap turn-by-turn steps ready. Click START to enable GPS & voice.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {googleMapsUrl && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary border-electric-400/45 text-xs font-semibold text-electric-300 hover:border-electric-300"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Navigate with Google Maps
              </a>
            )}
            <button
              type="button"
              disabled={!steps.length}
              onClick={onStartNavigation}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-electric-500 px-5 py-2.5 text-sm font-bold text-white shadow-glow transition hover:from-emerald-400 hover:to-electric-400 active:scale-[0.98] disabled:opacity-50"
            >
              <Navigation className="h-4 w-4 fill-current" />
              START Navigation
            </button>
          </div>
        </div>
      )}

      {/* GPS status notice */}
      {gpsError && (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-5 py-2.5 text-xs text-amber-200">
          {gpsError}
        </div>
      )}

      {/* Safer alternative recalculation prompt */}
      {saferAlternative && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-500/30 bg-emerald-500/10 px-5 py-3">
          <div className="flex items-start gap-2 text-xs text-emerald-100">
            <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <p>
              <strong>Safer alternative available:</strong> {saferAlternative.label} scores{' '}
              <strong>{saferAlternative.reliability_score}/100</strong> (+
              {(saferAlternative.reliability_score - route.reliability_score).toFixed(1)} higher than
              current route).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSwitchToSafer(saferAlternative.route_id)}
            className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
          >
            Switch Route
          </button>
        </div>
      )}

      {/* Reported road incidents along selected route */}
      {upcomingIncidents.length > 0 && (
        <div className="border-b border-slate-800/80 bg-rose-500/5 px-5 py-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-300">
              <AlertTriangle className="h-4 w-4" />
              {upcomingIncidents.length} Reported Road Incident
              {upcomingIncidents.length === 1 ? '' : 's'} Along Selected Route
            </p>
            <span className="text-[10px] text-slate-400">
              Not official live traffic — verify source badge
            </span>
          </div>
          <div className="space-y-1.5">
            {upcomingIncidents.slice(0, 3).map((item) => {
              const typeMeta = REPORT_TYPE_META[item.report.report_type] || REPORT_TYPE_META.hazard;
              return (
                <div
                  key={item.report.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-700/60 bg-navy-950/75 px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold" style={{ color: typeMeta.color }}>
                      {typeMeta.label}
                    </span>
                    <span className="text-slate-100">{item.report.title}</span>
                    <SourceBadge
                      isSimulated={item.report.is_simulated}
                      confirmations={item.report.confirmations}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    ~{formatDistance(item.distFromUser)} away ({item.impact_zone})
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Navigation step controls & recalculate from GPS */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentIdx <= 0}
            onClick={() => onSelectStep(Math.max(0, currentIdx - 1))}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          <button
            type="button"
            disabled={currentIdx >= steps.length - 1}
            onClick={() => onSelectStep(Math.min(steps.length - 1, currentIdx + 1))}
            className="btn-primary px-3 py-1.5 text-xs"
          >
            Next Turn
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {googleMapsUrl && isNavigating && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary border-electric-400/45 px-3 py-1.5 text-xs font-semibold text-electric-300"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Google Maps
            </a>
          )}
          {userLocation && (
            <button
              type="button"
              disabled={recalculating}
              onClick={onRecalculateFromGps}
              className="btn-secondary px-3 py-1.5 text-xs"
              title="Recompute real OSRM route starting from your current GPS position"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${recalculating ? 'animate-spin' : ''}`} />
              Recalculate from GPS
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowAllSteps((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-navy-800 hover:text-white"
          >
            {showAllSteps ? (
              <>
                Hide steps <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                All {steps.length} turns <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expandable turn-by-turn list */}
      {showAllSteps && (
        <div className="max-h-64 space-y-1.5 overflow-y-auto border-t border-slate-800/80 px-5 py-3">
          {steps.map((step, idx) => {
            const isActive = idx === currentIdx;
            return (
              <button
                key={`${step.index}-${idx}`}
                type="button"
                onClick={() => onSelectStep(idx)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-xs transition ${
                  isActive
                    ? 'border-electric-400/60 bg-electric-500/15 text-white'
                    : 'border-slate-800/80 bg-navy-950/60 text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-navy-900 font-mono text-[10px] text-slate-300">
                    {idx + 1}
                  </span>
                  <ManeuverIcon
                    maneuverType={step.maneuver_type}
                    modifier={step.modifier}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span className="truncate">{step.instruction}</span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400">
                  {formatDistance(step.distance_meters)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
