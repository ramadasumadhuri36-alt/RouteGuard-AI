const DEFAULT_PROD_API_BASE = 'https://routeguard-backend-ivory.vercel.app';

const rawApiBase =
  import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? DEFAULT_PROD_API_BASE : '');
const API_BASE = rawApiBase.trim().replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, status = 0, detail = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

async function request(path, options = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const externalSignal = options.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    if (response.status === 204) {
      return null;
    }

    let data = null;
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { detail: text };
      }
    }

    if (!response.ok) {
      let message = `Request failed with status ${response.status}.`;
      if (data && typeof data.detail === 'string') {
        message = data.detail;
      } else if (data && Array.isArray(data.detail) && data.detail.length > 0) {
        const first = data.detail[0];
        const loc = Array.isArray(first.loc) ? first.loc.slice(1).join('.') : '';
        message = loc ? `${loc}: ${first.msg}` : first.msg || message;
      }
      throw new ApiError(message, response.status, data);
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err.name === 'AbortError') {
      if (externalSignal?.aborted) {
        const abortErr = new Error('Request cancelled');
        abortErr.name = 'AbortError';
        throw abortErr;
      }
      throw new ApiError('Request timed out. Verify the FastAPI backend is running.', 504);
    }
    throw new ApiError(
      API_BASE
        ? `Cannot reach the RouteGuard AI backend API at ${API_BASE}. Check the deployed service and CORS settings, then retry.`
        : 'Cannot reach the RouteGuard AI backend API. Start FastAPI on port 8000 and retry.',
      0,
    );
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export const api = {
  health: () => request('/api/health', {}, 6000),

  searchPlaces: (query, limit = 6, signal) =>
    request(`/api/geocode/search?q=${encodeURIComponent(query)}&limit=${limit}`, { signal }, 18000),

  analyzeRoutes: ({ origin, destination, includeSimulated }) =>
    request(
      '/api/routes/analyze',
      {
        method: 'POST',
        body: JSON.stringify({
          origin,
          destination,
          include_simulated: includeSimulated,
        }),
      },
      20000,
    ),

  getReports: ({ status, type, severity, includeSimulated = true } = {}) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (type) params.set('type', type);
    if (severity) params.set('severity', severity);
    params.set('include_simulated', String(includeSimulated));
    return request(`/api/reports?${params.toString()}`);
  },

  checkDuplicate: (payload) =>
    request('/api/reports/check-duplicate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createReport: (payload) =>
    request('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyReport: (reportId) =>
    request(`/api/reports/${reportId}/verify`, {
      method: 'POST',
    }),

  updateReportStatus: (reportId, status) =>
    request(`/api/reports/${reportId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteReport: (reportId) =>
    request(`/api/reports/${reportId}`, {
      method: 'DELETE',
    }),

  getAlerts: (includeSimulated = true) =>
    request(`/api/alerts?include_simulated=${encodeURIComponent(String(includeSimulated))}`),

  chatAssistant: (payload) =>
    request(
      '/api/assistant/chat',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      15000,
    ),
};
