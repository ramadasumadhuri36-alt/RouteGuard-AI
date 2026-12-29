export function formatDistance(meters) {
  if (meters == null || Number.isNaN(meters)) return '—';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatDuration(seconds) {
  if (seconds == null || Number.isNaN(seconds)) return '—';
  const totalMin = Math.round(seconds / 60);
  if (totalMin < 60) return `${totalMin} min`;
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}

export function formatRelativeTime(isoString) {
  if (!isoString) return 'Unknown';
  const diffSec = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function getScoreTheme(score) {
  if (score >= 82) {
    return {
      text: 'text-emerald-400',
      bg: 'bg-emerald-500/15',
      border: 'border-emerald-500/40',
      stroke: '#34d399',
      hex: '#34d399',
      label: 'Reliable',
    };
  }
  if (score >= 62) {
    return {
      text: 'text-sky-400',
      bg: 'bg-sky-500/15',
      border: 'border-sky-500/40',
      stroke: '#38bdf8',
      hex: '#38bdf8',
      label: 'Moderate Caution',
    };
  }
  if (score >= 40) {
    return {
      text: 'text-amber-400',
      bg: 'bg-amber-500/15',
      border: 'border-amber-500/40',
      stroke: '#fbbf24',
      hex: '#fbbf24',
      label: 'Elevated Risk',
    };
  }
  return {
    text: 'text-rose-400',
    bg: 'bg-rose-500/15',
    border: 'border-rose-500/40',
    stroke: '#fb7185',
    hex: '#fb7185',
    label: 'High Disruption',
  };
}

export const REPORT_TYPE_META = {
  closure: {
    label: 'Road Closure',
    color: '#fb7185',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  },
  construction: {
    label: 'Construction',
    color: '#fbbf24',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  },
  flooding: {
    label: 'Flooding',
    color: '#38bdf8',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  },
  accident: {
    label: 'Incident',
    color: '#f97316',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
  },
  hazard: {
    label: 'Road Hazard',
    color: '#c084fc',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  },
  surface: {
    label: 'Surface Issue',
    color: '#94a3b8',
    badgeClass: 'bg-slate-500/20 text-slate-300 border-slate-500/35',
  },
};

export const SEVERITY_META = {
  critical: {
    label: 'Critical',
    className: 'bg-rose-500/20 text-rose-300 border-rose-500/45',
    dot: '#fb7185',
  },
  high: {
    label: 'High',
    className: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    dot: '#f97316',
  },
  medium: {
    label: 'Medium',
    className: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    dot: '#fbbf24',
  },
  low: {
    label: 'Low',
    className: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    dot: '#38bdf8',
  },
};

export const PRESET_CORRIDORS = [
  {
    id: 'hyd-it',
    name: 'Secunderabad → Hitech City',
    note: 'Crosses Begumpet & Cyber Towers demo zones',
    origin: { lat: 17.4344, lng: 78.5016, label: 'Secunderabad Junction' },
    destination: { lat: 17.4504, lng: 78.3808, label: 'Hitech City Cyber Towers' },
  },
  {
    id: 'hyd-west',
    name: 'Banjara Hills → Gachibowli ORR',
    note: 'Passes Punjagutta & Biodiversity corridors',
    origin: { lat: 17.4126, lng: 78.4366, label: 'Banjara Hills Road No. 12' },
    destination: { lat: 17.4401, lng: 78.3489, label: 'Gachibowli ORR Junction' },
  },
  {
    id: 'hyd-ns',
    name: 'Charminar → Kukatpally JNTU',
    note: 'North–south Hyderabad corridor check',
    origin: { lat: 17.3616, lng: 78.4747, label: 'Charminar' },
    destination: { lat: 17.4948, lng: 78.3996, label: 'Kukatpally JNTU Junction' },
  },
];

/**
 * Builds an official Google Maps Directions URL using route origin & destination.
 */
export function buildGoogleMapsUrl(origin, destination) {
  if (!origin || !destination) return null;
  const oLat = Number(origin.lat);
  const oLng = Number(origin.lng);
  const dLat = Number(destination.lat);
  const dLng = Number(destination.lng);
  if (![oLat, oLng, dLat, dLng].every(Number.isFinite)) return null;
  const params = new URLSearchParams({
    api: '1',
    origin: `${oLat.toFixed(6)},${oLng.toFixed(6)}`,
    destination: `${dLat.toFixed(6)},${dLng.toFixed(6)}`,
    travelmode: 'driving',
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
