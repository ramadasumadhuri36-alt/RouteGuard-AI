import { Bot, CheckCircle2, Loader2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api/client';
import {
  buildAssistantRoutePayload,
  JourneyAssistant,
} from './components/Assistant/JourneyAssistant';
import { DataBanner } from './components/Common/DataBanner';
import { ErrorAlert } from './components/Common/ErrorAlert';
import { AlertsPanel } from './components/Dashboard/AlertsPanel';
import { DashboardOverview } from './components/Dashboard/DashboardOverview';
import { MethodologyView } from './components/Dashboard/MethodologyView';
import { Sidebar } from './components/Layout/Sidebar';
import { TopBar } from './components/Layout/TopBar';
import { RouteMap } from './components/Map/RouteMap';
import { ReportFeed } from './components/Reports/ReportFeed';
import { ReportModal } from './components/Reports/ReportModal';
import { HazardRerouteAlert } from './components/Routing/HazardRerouteAlert';
import { NavigationHUD } from './components/Routing/NavigationHUD';
import { RouteCard } from './components/Routing/RouteCard';
import { RouteComparisonTable } from './components/Routing/RouteComparisonTable';
import { RoutePlanner } from './components/Routing/RoutePlanner';
import { ScoreBreakdown } from './components/Routing/ScoreBreakdown';
import { useRouteGuard } from './hooks/useRouteGuard';
import { findNextStepIndex, haversineMeters, speakText, stopSpeech } from './utils/geo';

export function DashboardApp({ initialView = 'dashboard', onGoHome, isDark = true, onToggleTheme }) {
  const [activeView, setActiveView] = useState(initialView);
  const [toast, setToast] = useState(null);
  const [keptOriginalRouteId, setKeptOriginalRouteId] = useState(null);

  useEffect(() => {
    if (initialView) {
      setActiveView(initialView);
    }
  }, [initialView]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [pickMode, setPickMode] = useState(null);
  const [mapFocusTarget, setMapFocusTarget] = useState(null);

  // AI Journey Assistant state (persisted across dashboard tabs)
  const [assistantDrawerOpen, setAssistantDrawerOpen] = useState(false);
  const [assistantMessages, setAssistantMessages] = useState([]);
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState(null);
  const [assistantLastFailed, setAssistantLastFailed] = useState(null);

  // Live Navigation state
  const [isNavigating, setIsNavigating] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [userLocation, setUserLocation] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle'); // 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable'
  const [gpsError, setGpsError] = useState('');
  const [recenterSignal, setRecenterSignal] = useState(0);
  const gpsWatchIdRef = useRef(null);
  const announcedIncidentsRef = useRef(new Set());
  const selectedRouteRef = useRef(null);
  const activeStepRef = useRef(0);
  const voiceRef = useRef(true);

  voiceRef.current = voiceEnabled;
  activeStepRef.current = activeStepIndex;

  const {
    backendOnline,
    includeSimulated,
    setIncludeSimulated,
    alertsData,
    reports,
    origin,
    setOrigin,
    destination,
    setDestination,
    routeAnalysis,
    selectedRouteId,
    setSelectedRouteId,
    selectedRoute,
    loadingDashboard,
    analyzingRoutes,
    submittingReport,
    error,
    clearError,
    clearRoute,
    refreshData,
    analyzeRoutes,
    submitReport,
    verifyReport,
    toggleReportStatus,
    deleteReport,
  } = useRouteGuard();

  selectedRouteRef.current = selectedRoute;

  const stopGpsWatch = useCallback(() => {
    if (gpsWatchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopGpsWatch();
      stopSpeech();
    };
  }, [stopGpsWatch]);

  // Identify any alternative with a strictly better reliability score
  const saferAlternative = useMemo(() => {
    if (!selectedRoute || !routeAnalysis?.routes?.length) return null;
    const better = routeAnalysis.routes
      .filter(
        (r) =>
          r.route_id !== selectedRoute.route_id &&
          r.reliability_score > selectedRoute.reliability_score + 0.5,
      )
      .sort((a, b) => b.reliability_score - a.reliability_score);
    return better[0] || null;
  }, [routeAnalysis, selectedRoute]);

  const handleSelectStep = useCallback(
    (nextIdx) => {
      setActiveStepIndex(nextIdx);
      const step = selectedRouteRef.current?.steps?.[nextIdx];
      if (step && isNavigating && voiceRef.current) {
        speakText(step.instruction, true);
      }
    },
    [isNavigating],
  );

  const handleStartNavigation = useCallback(() => {
    if (!selectedRoute || !selectedRoute.steps?.length) return;
    setIsNavigating(true);
    setActiveStepIndex(0);
    announcedIncidentsRef.current = new Set();
    setGpsError('');

    const firstStep = selectedRoute.steps[0];
    const incidents = selectedRoute.matched_reports || [];
    const simCount = incidents.filter((m) => m.report.is_simulated).length;
    const userCount = incidents.length - simCount;

    let startAnnouncement = `Starting navigation. ${firstStep.instruction}.`;
    if (userCount > 0) {
      startAnnouncement += ` Note: ${userCount} user reported road incident${userCount === 1 ? '' : 's'} along this route.`;
    }
    if (simCount > 0) {
      startAnnouncement += ` ${simCount} simulated demo alert${simCount === 1 ? '' : 's'} shown on map.`;
    }
    speakText(startAnnouncement, voiceRef.current);

    if (!navigator.geolocation) {
      setGpsStatus('unavailable');
      setGpsError(
        'Browser GPS is unavailable. You can still follow every real turn manually with Next Turn.',
      );
      return;
    }

    stopGpsWatch();
    setGpsStatus('requesting');

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const loc = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          heading: pos.coords.heading,
        };
        setUserLocation(loc);
        setGpsStatus('active');
        setGpsError('');

        const activeRoute = selectedRouteRef.current;
        if (!activeRoute?.steps?.length) return;

        // Auto-advance step when user reaches upcoming maneuver point
        const nextIdx = findNextStepIndex(activeRoute.steps, activeStepRef.current, loc);
        if (nextIdx > activeStepRef.current) {
          setActiveStepIndex(nextIdx);
          speakText(activeRoute.steps[nextIdx].instruction, voiceRef.current);
        }

        // Alert once when approaching any reported incident along the route (<= 600 m)
        (activeRoute.matched_reports || []).forEach((m) => {
          if (announcedIncidentsRef.current.has(m.report.id)) return;
          const dist = haversineMeters(loc.lat, loc.lng, m.report.latitude, m.report.longitude);
          if (dist <= 600) {
            announcedIncidentsRef.current.add(m.report.id);
            const label = m.report.is_simulated ? 'Simulated demo alert' : 'User reported incident';
            speakText(`${label} ahead in ${Math.round(dist)} meters: ${m.report.title}.`, voiceRef.current);
          }
        });
      },
      (err) => {
        setGpsStatus(err.code === 1 ? 'denied' : 'unavailable');
        setGpsError(
          err.code === 1
            ? 'Location permission was denied. Enable browser location for live GPS tracking, or step through turns manually.'
            : `GPS signal unavailable (${err.message}). You can still follow turns manually.`,
        );
        gpsWatchIdRef.current = null;
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 3000 },
    );
    gpsWatchIdRef.current = watchId;
  }, [selectedRoute, stopGpsWatch]);

  const handleEndNavigation = useCallback(() => {
    setIsNavigating(false);
    stopGpsWatch();
    stopSpeech();
    setUserLocation(null);
    setGpsStatus('idle');
    setGpsError('');
    setActiveStepIndex(0);
    announcedIncidentsRef.current = new Set();
  }, [stopGpsWatch]);

  const handleToggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) stopSpeech();
      return next;
    });
  }, []);

  const handleSwitchToSafer = useCallback(
    (routeId) => {
      setSelectedRouteId(routeId);
      setKeptOriginalRouteId(null);
      setActiveStepIndex(0);
      announcedIncidentsRef.current = new Set();
      const target = routeAnalysis?.routes?.find((r) => r.route_id === routeId);
      if (target && isNavigating) {
        speakText(`Switched to ${target.label}. ${target.steps?.[0]?.instruction || ''}`, voiceRef.current);
      }
    },
    [routeAnalysis, setSelectedRouteId, isNavigating],
  );

  const handleRecalculateFromGps = useCallback(async () => {
    if (!userLocation || !destination) return;
    const gpsOrigin = {
      lat: Number(userLocation.lat.toFixed(6)),
      lng: Number(userLocation.lng.toFixed(6)),
      label: 'My GPS Location',
    };
    setOrigin(gpsOrigin);
    setActiveStepIndex(0);
    announcedIncidentsRef.current = new Set();
    const res = await analyzeRoutes(gpsOrigin, destination, includeSimulated);
    if (res && isNavigating) {
      speakText('Route recalculated from your current GPS location.', voiceRef.current);
    }
  }, [userLocation, destination, setOrigin, analyzeRoutes, includeSimulated, isNavigating]);

  const handleMapPick = async (lat, lng, mode) => {
    const coord = {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      label: `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    };
    if (mode === 'origin') {
      setOrigin(coord);
      setPickMode(null);
    } else if (mode === 'destination') {
      setDestination(coord);
      setPickMode(null);
      setActiveStepIndex(0);
      // Automatically route directly on the map once both Start (A) and End (B) are picked
      if (origin) {
        await analyzeRoutes(origin, coord, includeSimulated);
      }
    }
  };

  const handleRunPreset = async (preset) => {
    handleEndNavigation();
    setOrigin(preset.origin);
    setDestination(preset.destination);
    setPickMode(null);
    setActiveView('planner');
    await analyzeRoutes(preset.origin, preset.destination, includeSimulated);
  };

  const handleToggleSimulated = (nextValue) => {
    setIncludeSimulated(nextValue);
    if (origin && destination && routeAnalysis) {
      analyzeRoutes(origin, destination, nextValue);
    }
  };

  const handleAssistantSend = useCallback(
    async (rawText, { skipUserBubble = false } = {}) => {
      const text = rawText.trim();
      if (!text || assistantLoading) return;

      const userMsg = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'user',
        content: text,
        timestamp: new Date().toISOString(),
      };

      const historyPayload = assistantMessages.slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      if (!skipUserBubble) {
        setAssistantMessages((prev) => [...prev, userMsg]);
      }
      setAssistantLoading(true);
      setAssistantError(null);
      setAssistantLastFailed(null);

      try {
        const routeContext = buildAssistantRoutePayload(
          routeAnalysis,
          selectedRoute?.route_id || selectedRouteId,
          includeSimulated,
        );
        const resp = await api.chatAssistant({
          message: text,
          history: historyPayload,
          ...routeContext,
        });
        setAssistantMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            role: 'assistant',
            content: resp.reply,
            mode: resp.mode,
            modeLabel: resp.mode_label,
            sourcesUsed: resp.sources_used || [],
            suggestedQuestions: resp.suggested_questions || [],
            timestamp: resp.generated_at || new Date().toISOString(),
          },
        ]);
      } catch (err) {
        setAssistantError(
          err.message || 'Unable to reach the Journey Assistant endpoint. Verify the backend is running.',
        );
        setAssistantLastFailed(text);
      } finally {
        setAssistantLoading(false);
      }
    },
    [assistantLoading, assistantMessages, routeAnalysis, selectedRoute, selectedRouteId, includeSimulated],
  );

  const handleAssistantRetry = useCallback(() => {
    if (!assistantLastFailed) return;
    handleAssistantSend(assistantLastFailed, { skipUserBubble: true });
  }, [assistantLastFailed, handleAssistantSend]);

  const handleAssistantClear = useCallback(() => {
    setAssistantMessages([]);
    setAssistantError(null);
    setAssistantLastFailed(null);
  }, []);

  return (
    <div className="flex min-h-screen text-slate-100">
      <Sidebar
        activeView={activeView}
        onNavigate={setActiveView}
        onGoHome={onGoHome}
        activeAlertCount={alertsData?.summary?.active_alerts || 0}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeView={activeView}
          backendOnline={backendOnline}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onOpenReportModal={() => setReportModalOpen(true)}
          onRefresh={() => refreshData(includeSimulated)}
          refreshing={loadingDashboard}
          isDark={isDark}
          onToggleTheme={onToggleTheme}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-5 px-4 py-5 sm:px-6 lg:px-8">
          {toast && (
            <div className="animate-fade-up flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-medium text-emerald-200">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                {toast}
              </span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="rounded p-1 text-emerald-300 hover:bg-emerald-500/20"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <DataBanner
            includeSimulated={includeSimulated}
            onToggleSimulated={handleToggleSimulated}
            compact={activeView !== 'dashboard'}
          />

          <ErrorAlert
            message={error}
            onDismiss={clearError}
            onRetry={() => refreshData(includeSimulated)}
          />

          {activeView === 'dashboard' && (
            <DashboardOverview
              alertsData={alertsData}
              reports={reports}
              routeAnalysis={routeAnalysis}
              selectedRouteId={selectedRouteId}
              onSelectRoute={setSelectedRouteId}
              onNavigate={setActiveView}
              onRunPreset={handleRunPreset}
            />
          )}

          {activeView === 'planner' && (
            <div className="space-y-6">
              <div className="grid gap-6 xl:grid-cols-12">
                {/* Left control column */}
                <div className="space-y-4 xl:col-span-4">
                  <RoutePlanner
                    origin={origin}
                    destination={destination}
                    onChangeOrigin={setOrigin}
                    onChangeDestination={setDestination}
                    onAnalyze={(orig, dest) => analyzeRoutes(orig, dest, includeSimulated)}
                    analyzing={analyzingRoutes}
                    pickMode={pickMode}
                    onSetPickMode={setPickMode}
                  />

                  {analyzingRoutes && (
                    <div className="glass-panel flex items-center gap-3 p-4 text-xs text-slate-300">
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-electric-400" />
                      <span>Fetching real OpenStreetMap alternatives and calculating safety scores...</span>
                    </div>
                  )}

                  {routeAnalysis?.routes?.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Alternative Routes ({routeAnalysis.routes.length})
                        </h3>
                        <span className="text-[11px] text-slate-500">Click to compare</span>
                      </div>
                      {routeAnalysis.routes.map((route) => (
                        <RouteCard
                          key={route.route_id}
                          route={route}
                          origin={origin}
                          destination={destination}
                          selected={route.route_id === selectedRoute?.route_id}
                          onSelect={(id) => {
                            setSelectedRouteId(id);
                            setActiveStepIndex(0);
                          }}
                          onStartNavigation={handleStartNavigation}
                          isNavigating={isNavigating}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Right interactive map + explanation */}
                <div className="space-y-5 xl:col-span-8">
                  <RouteMap
                    origin={origin}
                    destination={destination}
                    routes={routeAnalysis?.routes || []}
                    selectedRouteId={selectedRoute?.route_id}
                    onSelectRoute={(id) => {
                      setSelectedRouteId(id);
                      setActiveStepIndex(0);
                    }}
                    reports={reports.filter((r) => !r.is_duplicate)}
                    pickMode={pickMode}
                    autoRouteOnClick={!isNavigating}
                    onMapPick={handleMapPick}
                    activeStep={
                      isNavigating ? selectedRoute?.steps?.[activeStepIndex] || null : null
                    }
                    userLocation={userLocation}
                    recenterSignal={recenterSignal}
                    focusTarget={mapFocusTarget}
                    heightClass="h-[520px]"
                  />

                  {selectedRoute ? (
                    <>
                      <HazardRerouteAlert
                        route={selectedRoute}
                        alternatives={routeAnalysis?.routes || []}
                        keptOriginal={keptOriginalRouteId === selectedRoute.route_id}
                        onSwitchRoute={handleSwitchToSafer}
                        onKeepOriginal={(id) => {
                          setKeptOriginalRouteId(id);
                          setToast('Keeping your original selected route. Review hazards below before departing.');
                        }}
                      />
                      <RouteComparisonTable
                        routes={routeAnalysis?.routes || []}
                        selectedRouteId={selectedRoute.route_id}
                        onSelectRoute={(id) => {
                          setSelectedRouteId(id);
                          setKeptOriginalRouteId(null);
                          setActiveStepIndex(0);
                        }}
                      />
                      <NavigationHUD
                        route={selectedRoute}
                        origin={origin}
                        destination={destination}
                        saferAlternative={saferAlternative}
                        activeStepIndex={activeStepIndex}
                        onSelectStep={handleSelectStep}
                        gpsStatus={gpsStatus}
                        gpsError={gpsError}
                        userLocation={userLocation}
                        voiceEnabled={voiceEnabled}
                        onToggleVoice={handleToggleVoice}
                        onStartNavigation={handleStartNavigation}
                        onEndNavigation={handleEndNavigation}
                        onSwitchToSafer={handleSwitchToSafer}
                        onRecalculateFromGps={handleRecalculateFromGps}
                        onRecenterGps={() => setRecenterSignal((n) => n + 1)}
                        recalculating={analyzingRoutes}
                        isNavigating={isNavigating}
                      />
                      <ScoreBreakdown
                        route={selectedRoute}
                        transparency={routeAnalysis?.transparency}
                      />
                    </>
                  ) : (
                    <div className="glass-panel p-6 text-center">
                      <p className="text-sm font-semibold text-slate-200">
                        Click directly on the map — 1st click sets Start (A), 2nd click draws the route
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Or search any address on the left, or launch one of the Hyderabad quick test
                        corridors. Once routed, press <strong className="text-emerald-300">START Navigation</strong> for live GPS & voice guidance.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeView === 'assistant' && (
            <JourneyAssistant
              variant="full"
              messages={assistantMessages}
              loading={assistantLoading}
              error={assistantError}
              lastFailedMessage={assistantLastFailed}
              onSendMessage={(text) => handleAssistantSend(text)}
              onRetry={handleAssistantRetry}
              onDismissError={() => setAssistantError(null)}
              onClearChat={handleAssistantClear}
              routeAnalysis={routeAnalysis}
              selectedRoute={selectedRoute}
              includeSimulated={includeSimulated}
              activeAlertCount={alertsData?.summary?.active_alerts || 0}
              onNavigateToPlanner={() => setActiveView('planner')}
            />
          )}

          {activeView === 'alerts' && (
            <AlertsPanel
              alertsData={alertsData}
              onVerify={verifyReport}
              onToggleStatus={toggleReportStatus}
            />
          )}

          {activeView === 'reports' && (
            <ReportFeed
              reports={reports}
              onVerify={verifyReport}
              onToggleStatus={toggleReportStatus}
              onDelete={deleteReport}
              onJumpToMap={(report) => {
                setMapFocusTarget({ lat: report.latitude, lng: report.longitude, ts: Date.now() });
                setActiveView('planner');
              }}
            />
          )}

          {activeView === 'methodology' && <MethodologyView />}
        </main>
      </div>

      <ReportModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        onSubmit={async (payload) => {
          const created = await submitReport(payload);
          if (created?.is_duplicate) {
            setToast(
              `Saved as potential duplicate of #${created.duplicate_of_id} (excluded from route safety penalties).`,
            );
          } else {
            setToast(`Report submitted: "${created?.title || payload.title}" is now saved and active.`);
          }
          return created;
        }}
        onVerifyOriginal={async (reportId) => {
          await verifyReport(reportId);
          setToast(`Confirmed existing report #${reportId} instead of adding a duplicate.`);
        }}
        onViewReports={() => setActiveView('reports')}
        submitting={submittingReport}
        existingReports={reports.filter((r) => r.status === 'active' && !r.is_duplicate)}
      />

      {/* Docked AI Journey Assistant Drawer (available across all dashboard views) */}
      {activeView !== 'assistant' && (
        <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
          {assistantDrawerOpen && (
            <div className="w-[min(420px,calc(100vw-2rem))]">
              <JourneyAssistant
                variant="drawer"
                messages={assistantMessages}
                loading={assistantLoading}
                error={assistantError}
                lastFailedMessage={assistantLastFailed}
                onSendMessage={(text) => handleAssistantSend(text)}
                onRetry={handleAssistantRetry}
                onDismissError={() => setAssistantError(null)}
                onClearChat={handleAssistantClear}
                routeAnalysis={routeAnalysis}
                selectedRoute={selectedRoute}
                includeSimulated={includeSimulated}
                activeAlertCount={alertsData?.summary?.active_alerts || 0}
                onNavigateToPlanner={() => {
                  setAssistantDrawerOpen(false);
                  setActiveView('planner');
                }}
                onExpandFull={() => {
                  setAssistantDrawerOpen(false);
                  setActiveView('assistant');
                }}
                onClose={() => setAssistantDrawerOpen(false)}
              />
            </div>
          )}

          {!assistantDrawerOpen && (
            <button
              type="button"
              onClick={() => setAssistantDrawerOpen(true)}
              className="btn-primary rounded-full px-4 py-3 text-xs shadow-glow-cyan sm:text-sm"
              aria-label="Open AI Journey Assistant"
            >
              <Bot className="h-4 w-4" />
              <span>Journey Assistant</span>
              {selectedRoute && (
                <span className="rounded-full bg-white/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                  {Math.round(selectedRoute.reliability_score)}
                </span>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
