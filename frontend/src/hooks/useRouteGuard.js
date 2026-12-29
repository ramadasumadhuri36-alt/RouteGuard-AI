import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';

export function useRouteGuard() {
  const [health, setHealth] = useState(null);
  const [backendOnline, setBackendOnline] = useState(null);

  const [includeSimulated, setIncludeSimulated] = useState(true);
  const [alertsData, setAlertsData] = useState(null);
  const [reports, setReports] = useState([]);

  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [routeAnalysis, setRouteAnalysis] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState(null);

  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [analyzingRoutes, setAnalyzingRoutes] = useState(false);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [error, setError] = useState(null);

  const checkHealth = useCallback(async () => {
    try {
      const data = await api.health();
      setHealth(data);
      setBackendOnline(true);
      return true;
    } catch {
      setBackendOnline(false);
      return false;
    }
  }, []);

  const refreshData = useCallback(
    async (simFlag = includeSimulated) => {
      setLoadingDashboard(true);
      try {
        const [alertsResp, reportsResp] = await Promise.all([
          api.getAlerts(simFlag),
          api.getReports({ includeSimulated: simFlag }),
        ]);
        setAlertsData(alertsResp);
        setReports(reportsResp);
        setBackendOnline(true);
        setError(null);
      } catch (err) {
        setBackendOnline(false);
        setError(err.message || 'Unable to load road alert data.');
      } finally {
        setLoadingDashboard(false);
      }
    },
    [includeSimulated],
  );

  useEffect(() => {
    checkHealth();
    refreshData(includeSimulated);
  }, [checkHealth, refreshData, includeSimulated]);

  const analyzeRoutes = useCallback(
    async (orig = origin, dest = destination, simFlag = includeSimulated) => {
      if (!orig || !dest) {
        setError('Please select both a source and destination location.');
        return null;
      }
      setAnalyzingRoutes(true);
      setError(null);
      try {
        const resp = await api.analyzeRoutes({
          origin: orig,
          destination: dest,
          includeSimulated: simFlag,
        });
        setRouteAnalysis(resp);
        setSelectedRouteId(resp.recommended_route_id);
        refreshData(simFlag);
        return resp;
      } catch (err) {
        setError(err.message || 'Route analysis failed.');
        return null;
      } finally {
        setAnalyzingRoutes(false);
      }
    },
    [origin, destination, includeSimulated, refreshData],
  );

  const submitReport = useCallback(
    async (payload) => {
      setSubmittingReport(true);
      setError(null);
      try {
        const created = await api.createReport(payload);
        await refreshData(includeSimulated);
        // Re-score active route automatically if one is loaded
        if (origin && destination && routeAnalysis) {
          analyzeRoutes(origin, destination, includeSimulated);
        }
        return created;
      } catch (err) {
        setError(err.message || 'Failed to submit road report.');
        throw err;
      } finally {
        setSubmittingReport(false);
      }
    },
    [includeSimulated, refreshData, origin, destination, routeAnalysis, analyzeRoutes],
  );

  const verifyReport = useCallback(
    async (reportId) => {
      try {
        await api.verifyReport(reportId);
        await refreshData(includeSimulated);
        if (origin && destination && routeAnalysis) {
          analyzeRoutes(origin, destination, includeSimulated);
        }
      } catch (err) {
        setError(err.message || 'Failed to confirm report.');
      }
    },
    [includeSimulated, refreshData, origin, destination, routeAnalysis, analyzeRoutes],
  );

  const toggleReportStatus = useCallback(
    async (reportId, nextStatus) => {
      try {
        await api.updateReportStatus(reportId, nextStatus);
        await refreshData(includeSimulated);
        if (origin && destination && routeAnalysis) {
          analyzeRoutes(origin, destination, includeSimulated);
        }
      } catch (err) {
        setError(err.message || 'Failed to update report status.');
      }
    },
    [includeSimulated, refreshData, origin, destination, routeAnalysis, analyzeRoutes],
  );

  const deleteReport = useCallback(
    async (reportId) => {
      try {
        await api.deleteReport(reportId);
        await refreshData(includeSimulated);
        if (origin && destination && routeAnalysis) {
          analyzeRoutes(origin, destination, includeSimulated);
        }
      } catch (err) {
        setError(err.message || 'Failed to delete report.');
      }
    },
    [includeSimulated, refreshData, origin, destination, routeAnalysis, analyzeRoutes],
  );

  const clearError = useCallback(() => setError(null), []);

  const clearRoute = useCallback(() => {
    setOrigin(null);
    setDestination(null);
    setRouteAnalysis(null);
    setSelectedRouteId(null);
  }, []);

  const selectedRoute =
    routeAnalysis?.routes?.find((r) => r.route_id === selectedRouteId) ||
    routeAnalysis?.routes?.[0] ||
    null;

  return {
    health,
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
  };
}
