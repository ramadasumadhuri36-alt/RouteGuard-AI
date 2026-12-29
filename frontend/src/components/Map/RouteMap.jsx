import L from 'leaflet';
import { Layers, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getScoreTheme, REPORT_TYPE_META, SEVERITY_META } from '../../utils/format';

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const TILE_LAYERS = {
  osm: {
    name: 'OSM Standard',
    url: OSM_TILE_URL,
    attribution: OSM_ATTRIBUTION,
    className: '',
  },
  dark: {
    name: 'Dark Mode',
    url: OSM_TILE_URL,
    attribution: OSM_ATTRIBUTION,
    className: 'rg-tiles-dark',
  },
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function makeEndpointIcon(label, bgHex) {
  return L.divIcon({
    className: '',
    html: `
      <div class="rg-marker-wrap" style="width:28px;height:28px;">
        <div class="rg-pin-pulse" style="background:${bgHex};"></div>
        <div style="width:26px;height:26px;border-radius:9999px;background:${bgHex};border:2.5px solid #050b18;display:flex;align-items:center;justify-content:center;color:#050b18;font-weight:800;font-size:12px;box-shadow:0 4px 12px rgba(0,0,0,0.6);">
          ${label}
        </div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function makeReportIcon(report) {
  const typeMeta = REPORT_TYPE_META[report.report_type] || REPORT_TYPE_META.hazard;
  const isResolved = report.status === 'resolved';
  const fill = isResolved ? '#475569' : typeMeta.color;
  const ringStyle = report.is_simulated ? '2px dashed #fbbf24' : '2px solid #f8fafc';
  const size = report.severity === 'critical' ? 20 : 16;

  return L.divIcon({
    className: '',
    html: `
      <div class="rg-marker-wrap" style="width:${size}px;height:${size}px;">
        ${!isResolved && report.severity === 'critical'
        ? `<div class="rg-pin-pulse" style="background:${fill};"></div>`
        : ''
      }
        <div style="width:${size}px;height:${size}px;border-radius:9999px;background:${fill};border:${ringStyle};box-shadow:0 2px 10px rgba(0,0,0,0.7);"></div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function RouteMap({
  origin,
  destination,
  routes = [],
  selectedRouteId,
  onSelectRoute,
  reports = [],
  pickMode = null, // 'origin' | 'destination' | 'report' | null
  autoRouteOnClick = false,
  onMapPick,
  tempPin = null,
  activeStep = null,
  userLocation = null,
  recenterSignal = 0,
  heightClass = 'h-[460px]',
  defaultCenter = [17.425, 78.44],
  defaultZoom = 12,
  focusTarget = null,
  showLegend = true,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileRef = useRef(null);
  const routeLayerRef = useRef(null);
  const markerLayerRef = useRef(null);
  const reportLayerRef = useRef(null);
  const navLayerRef = useRef(null);
  const pickModeRef = useRef(pickMode);
  const autoModeRef = useRef(null);
  const onMapPickRef = useRef(onMapPick);
  const [tileStyle, setTileStyle] = useState('osm');

  const computedAutoMode = autoRouteOnClick
    ? !origin
      ? 'origin'
      : !destination
        ? 'destination'
        : null
    : null;
  const effectivePickMode = pickMode || computedAutoMode;

  pickModeRef.current = pickMode;
  autoModeRef.current = computedAutoMode;
  onMapPickRef.current = onMapPick;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: defaultZoom,
      zoomControl: true,
    });

    routeLayerRef.current = L.layerGroup().addTo(map);
    reportLayerRef.current = L.layerGroup().addTo(map);
    markerLayerRef.current = L.layerGroup().addTo(map);
    navLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (evt) => {
      const mode = pickModeRef.current || autoModeRef.current;
      if (mode && onMapPickRef.current) {
        onMapPickRef.current(evt.latlng.lat, evt.latlng.lng, mode);
      }
    });

    mapRef.current = map;
    const resizeTimer = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Pan to focused target when requested (e.g., clicking "View" on a report)
  useEffect(() => {
    if (!mapRef.current || !focusTarget) return;
    mapRef.current.setView([focusTarget.lat, focusTarget.lng], 15, { animate: true });
  }, [focusTarget]);

  // Apply / switch tile layer (default: OpenStreetMap Standard; Dark uses CSS filter on OSM tiles)
  useEffect(() => {
    if (!mapRef.current) return;
    if (tileRef.current) {
      mapRef.current.removeLayer(tileRef.current);
    }
    const cfg = TILE_LAYERS[tileStyle] || TILE_LAYERS.osm;
    tileRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
      className: cfg.className,
    }).addTo(mapRef.current);
    tileRef.current.bringToBack();
  }, [tileStyle]);

  // Cursor style when picking coordinates
  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.style.cursor = effectivePickMode ? 'crosshair' : '';
  }, [effectivePickMode]);

  // Active turn-by-turn navigation step beacon & live GPS dot
  useEffect(() => {
    const map = mapRef.current;
    const layer = navLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    if (activeStep?.location?.length === 2) {
      const [lat, lng] = activeStep.location;
      L.marker([lat, lng], {
        icon: L.divIcon({
          className: '',
          html: `
            <div class="rg-marker-wrap" style="width:26px;height:26px;">
              <div class="rg-pin-pulse" style="background:#38bdf8;"></div>
              <div style="width:20px;height:20px;border-radius:9999px;background:#0ea5e9;border:3px solid #f8fafc;box-shadow:0 0 14px rgba(56,189,248,0.9);"></div>
            </div>
          `,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        }),
      })
        .bindTooltip(escapeHtml(activeStep.instruction), {
          permanent: false,
          direction: 'top',
          offset: [0, -12],
        })
        .addTo(layer);

      map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: true });
    }

    if (userLocation) {
      if (userLocation.accuracy && Number.isFinite(userLocation.accuracy)) {
        L.circle([userLocation.lat, userLocation.lng], {
          radius: Math.min(userLocation.accuracy, 500),
          color: '#10b981',
          fillColor: '#10b981',
          fillOpacity: 0.14,
          weight: 1,
          interactive: false,
        }).addTo(layer);
      }

      L.marker([userLocation.lat, userLocation.lng], {
        icon: L.divIcon({
          className: '',
          html: `
            <div class="rg-marker-wrap" style="width:22px;height:22px;">
              <div class="rg-pin-pulse" style="background:#10b981;"></div>
              <div style="width:16px;height:16px;border-radius:9999px;background:#10b981;border:3px solid #f8fafc;box-shadow:0 0 12px rgba(16,185,129,0.9);"></div>
            </div>
          `,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        }),
      })
        .bindTooltip(
          userLocation.accuracy
            ? `Your GPS location (±${Math.round(userLocation.accuracy)} m)`
            : 'Your live GPS location',
          { direction: 'top' },
        )
        .addTo(layer);
    }
  }, [activeStep, userLocation]);

  // Smoothly recenter on user's live GPS when requested
  useEffect(() => {
    if (!mapRef.current || !recenterSignal || !userLocation) return;
    mapRef.current.setView([userLocation.lat, userLocation.lng], Math.max(mapRef.current.getZoom(), 16), {
      animate: true,
    });
  }, [recenterSignal]);

  // Draw routes
  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    if (!routes.length) return;

    const allBounds = [];

    // Draw non-selected routes first so selected stays cleanly on top
    const ordered = [...routes].sort((a, b) =>
      a.route_id === selectedRouteId ? 1 : b.route_id === selectedRouteId ? -1 : 0,
    );

    ordered.forEach((route) => {
      if (!route.geometry || route.geometry.length < 2) return;
      const isSelected = route.route_id === selectedRouteId;
      const theme = getScoreTheme(route.reliability_score);

      if (isSelected) {
        // Subtle electric outer glow polyline
        L.polyline(route.geometry, {
          color: theme.hex,
          weight: 12,
          opacity: 0.2,
          lineCap: 'round',
          lineJoin: 'round',
          interactive: false,
        }).addTo(layer);
      }

      const line = L.polyline(route.geometry, {
        color: isSelected ? theme.hex : '#64748b',
        weight: isSelected ? 5.5 : 4,
        opacity: isSelected ? 0.95 : 0.65,
        dashArray: isSelected ? null : '8 7',
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(layer);

      line.on('click', () => {
        onSelectRoute?.(route.route_id);
      });

      line.bindTooltip(
        `<div style="font-size:12px;">
          <strong>${escapeHtml(route.label)}</strong><br/>
          Score: <strong style="color:${theme.hex}">${escapeHtml(route.reliability_score)}/100</strong>
          &middot; ${(route.distance_meters / 1000).toFixed(1)} km
        </div>`,
        { sticky: true, direction: 'top' },
      );

      allBounds.push(...route.geometry);
    });

    if (allBounds.length > 1) {
      map.fitBounds(L.latLngBounds(allBounds), { padding: [46, 46], maxZoom: 15 });
    }
  }, [routes, selectedRouteId, onSelectRoute]);

  // Draw origin, destination, and temporary picker markers
  useEffect(() => {
    const layer = markerLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (origin) {
      L.marker([origin.lat, origin.lng], { icon: makeEndpointIcon('A', '#38bdf8') })
        .bindPopup(
          `<strong>Origin</strong><br/>${escapeHtml(origin.label || `${origin.lat.toFixed(4)}, ${origin.lng.toFixed(4)}`)}`,
        )
        .addTo(layer);
    }

    if (destination) {
      L.marker([destination.lat, destination.lng], { icon: makeEndpointIcon('B', '#34d399') })
        .bindPopup(
          `<strong>Destination</strong><br/>${escapeHtml(destination.label || `${destination.lat.toFixed(4)}, ${destination.lng.toFixed(4)}`)}`,
        )
        .addTo(layer);
    }

    if (tempPin) {
      L.marker([tempPin.lat, tempPin.lng], { icon: makeEndpointIcon('+', '#fbbf24') })
        .bindPopup('Selected report location')
        .addTo(layer);
    }
  }, [origin, destination, tempPin]);

  // Draw road report pins & impact circles
  useEffect(() => {
    const layer = reportLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    reports.forEach((report) => {
      const typeMeta = REPORT_TYPE_META[report.report_type] || REPORT_TYPE_META.hazard;
      const sevMeta = SEVERITY_META[report.severity] || SEVERITY_META.medium;

      if (report.status === 'active') {
        L.circle([report.latitude, report.longitude], {
          radius: report.radius_meters || 250,
          color: typeMeta.color,
          fillColor: typeMeta.color,
          fillOpacity: 0.12,
          weight: 1,
          dashArray: report.is_simulated ? '4 4' : null,
          interactive: false,
        }).addTo(layer);
      }

      const marker = L.marker([report.latitude, report.longitude], {
        icon: makeReportIcon(report),
      }).addTo(layer);

      const sourceLabel = report.is_simulated
        ? '<span style="color:#fbbf24;font-weight:700;">SIMULATED DEMO</span>'
        : '<span style="color:#38bdf8;font-weight:700;">USER REPORT</span>';

      marker.bindPopup(`
        <div style="min-width:200px;font-size:12px;line-height:1.45;">
          <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;">
            <span style="color:${typeMeta.color};font-weight:700;">${escapeHtml(typeMeta.label)}</span>
            <span style="font-size:10px;">${sourceLabel}</span>
          </div>
          <div style="font-weight:700;color:#f8fafc;margin-bottom:4px;">${escapeHtml(report.title)}</div>
          <div style="color:#94a3b8;margin-bottom:6px;">${escapeHtml(report.road_name || 'Corridor pin')} &middot; ${escapeHtml(sevMeta.label)} severity</div>
          <div style="color:#cbd5e1;font-size:11px;margin-bottom:6px;">${escapeHtml(report.description)}</div>
          <div style="color:#64748b;font-size:10px;">
            Status: <strong style="color:#e2e8f0;">${escapeHtml(report.status)}</strong> &middot;
            Confirmations: <strong style="color:#e2e8f0;">${escapeHtml(report.confirmations)}</strong>
          </div>
        </div>
      `);
    });
  }, [reports]);

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-slate-700/60 bg-navy-950 ${heightClass}`}>
      <div ref={containerRef} className="h-full w-full" />

      {/* Active pick-mode banner */}
      {effectivePickMode && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-[400] -translate-x-1/2 rounded-full border border-electric-400/50 bg-navy-900/95 px-4 py-1.5 text-xs font-semibold text-electric-300 shadow-glow backdrop-blur">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            {effectivePickMode === 'origin'
              ? 'Click anywhere on map to set Start (A)'
              : effectivePickMode === 'destination'
                ? 'Now click map to set Destination (B) & route'
                : 'Click on map to place Report Pin'}
          </span>
        </div>
      )}

      {/* Map style switcher */}
      <button
        type="button"
        onClick={() => setTileStyle((prev) => (prev === 'osm' ? 'dark' : 'osm'))}
        className="absolute right-3 top-3 z-[400] inline-flex items-center gap-1.5 rounded-xl border border-slate-600/70 bg-navy-900/90 px-3 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur transition hover:border-electric-400/50 hover:text-white"
        title="Toggle between OpenStreetMap Standard and dark-tinted OpenStreetMap tiles"
      >
        <Layers className="h-3.5 w-3.5 text-electric-400" />
        {tileStyle === 'osm' ? 'OSM' : 'Dark'}
      </button>

      {/* Legend */}
      {showLegend && (
        <div className="absolute bottom-6 left-3 z-[400] hidden flex-wrap items-center gap-3 rounded-xl border border-slate-700/60 bg-navy-900/90 px-3 py-2 text-[11px] text-slate-300 backdrop-blur sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> Closure
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Construction
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Flooding
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-dashed border-amber-300 bg-transparent" /> Simulated ring
          </span>
        </div>
      )}
    </div>
  );
}
