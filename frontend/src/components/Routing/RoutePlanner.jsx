import {
  ArrowDownUp,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../api/client';
import { PRESET_CORRIDORS } from '../../utils/format';

function LocationInput({
  label,
  value,
  onSelect,
  onClear,
  placeholder,
  badgeColor,
  activePick,
  onTogglePick,
}) {
  const [query, setQuery] = useState(value?.label || '');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState('');
  const wrapperRef = useRef(null);
  const abortRef = useRef(null);
  const skipNextAutoSearchRef = useRef(false);
  const lastCompletedQueryRef = useRef('');

  // Keep input text synced when parent sets location via preset, swap, or map pin
  useEffect(() => {
    const nextLabel =
      value?.label || (value ? `${value.lat.toFixed(4)}, ${value.lng.toFixed(4)}` : '');
    skipNextAutoSearchRef.current = true;
    setQuery(nextLabel);
    setResults([]);
    setSearchError('');
    setHasSearched(false);
  }, [value]);

  // Close dropdown on outside click and cancel any pending request on unmount
  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      abortRef.current?.abort();
    };
  }, []);

  const executeSearch = useCallback(async (rawQuery) => {
    const trimmed = rawQuery.trim();
    if (trimmed.length < 3) {
      setResults([]);
      setSearchError('');
      setHasSearched(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSearching(true);
    setSearchError('');
    setOpen(true);

    try {
      const items = await api.searchPlaces(trimmed, 5, controller.signal);
      if (controller.signal.aborted) return;
      lastCompletedQueryRef.current = trimmed.toLowerCase();
      setResults(items);
      setHasSearched(true);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setResults([]);
      setHasSearched(true);
      setSearchError(err.message || 'Geocoding failed. Try again or pick a location on the map.');
    } finally {
      if (!controller.signal.aborted) {
        setSearching(false);
      }
    }
  }, []);

  // Policy-friendly debounce (1.1s pause after typing) so we respect Nominatim's 1 req/sec rule
  useEffect(() => {
    if (skipNextAutoSearchRef.current) {
      skipNextAutoSearchRef.current = false;
      return undefined;
    }

    const trimmed = query.trim();
    if (trimmed.length < 3) {
      abortRef.current?.abort();
      setSearching(false);
      setResults([]);
      setSearchError('');
      setHasSearched(false);
      return undefined;
    }

    if (trimmed.toLowerCase() === lastCompletedQueryRef.current && results.length > 0) {
      return undefined;
    }

    const timer = setTimeout(() => {
      executeSearch(trimmed);
    }, 1100);

    return () => clearTimeout(timer);
  }, [query, executeSearch]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      skipNextAutoSearchRef.current = true;
      executeSearch(query);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const handleClear = () => {
    abortRef.current?.abort();
    skipNextAutoSearchRef.current = true;
    lastCompletedQueryRef.current = '';
    setQuery('');
    setResults([]);
    setSearchError('');
    setHasSearched(false);
    setOpen(false);
    onClear?.();
  };

  const showDropdown = open && (searching || results.length > 0 || searchError || hasSearched);

  return (
    <div ref={wrapperRef} className="relative">
      <div className="mb-1.5 flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: badgeColor }} />
          {label}
        </label>
        <button
          type="button"
          onClick={onTogglePick}
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium transition ${
            activePick
              ? 'border border-electric-400/50 bg-electric-500/20 text-electric-300'
              : 'text-slate-400 hover:bg-navy-800 hover:text-electric-300'
          }`}
        >
          <MapPin className="h-3 w-3" />
          {activePick ? 'Cancel pin' : 'Pick on map'}
        </button>
      </div>

      <div className="relative flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => {
              if (results.length > 0 || searchError) setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="input-dark pl-9 pr-8"
          />
          {searching ? (
            <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-electric-400" />
          ) : (
            query && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-500 transition hover:bg-navy-800 hover:text-slate-200"
                aria-label={`Clear ${label}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )
          )}
        </div>

        <button
          type="button"
          disabled={searching || query.trim().length < 3}
          onClick={() => {
            skipNextAutoSearchRef.current = true;
            executeSearch(query);
          }}
          className="inline-flex h-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-700/70 bg-navy-800/80 px-3 text-xs font-medium text-slate-200 transition hover:border-electric-400/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
          title="Search OpenStreetMap now (or press Enter)"
          aria-label={`Search ${label}`}
        >
          Search
        </button>
      </div>

      {showDropdown && (
        <div className="absolute z-40 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-700 bg-navy-900 p-1.5 shadow-2xl">
          {searching && (
            <div className="flex items-center gap-2 px-3 py-2.5 text-xs text-slate-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-electric-400" />
              Searching OpenStreetMap...
            </div>
          )}

          {!searching && searchError && (
            <div className="space-y-2 rounded-lg bg-rose-500/10 p-3 text-xs text-rose-200">
              <p className="leading-relaxed">{searchError}</p>
              <button
                type="button"
                onClick={() => executeSearch(query)}
                className="inline-flex items-center gap-1 rounded-md border border-rose-400/40 bg-rose-500/20 px-2 py-1 text-[11px] font-medium text-rose-100 transition hover:bg-rose-500/30"
              >
                <RefreshCw className="h-3 w-3" />
                Retry search
              </button>
            </div>
          )}

          {!searching && !searchError && hasSearched && results.length === 0 && (
            <p className="px-3 py-2.5 text-xs text-slate-400">
              No places found for &ldquo;{query.trim()}&rdquo;. Try adding &ldquo;Hyderabad&rdquo; or
              click <span className="font-medium text-electric-300">Pick on map</span>.
            </p>
          )}

          {!searching &&
            results.map((item, i) => (
              <button
                key={`${item.lat}-${item.lng}-${i}`}
                type="button"
                onClick={() => {
                  skipNextAutoSearchRef.current = true;
                  onSelect({
                    lat: item.lat,
                    lng: item.lng,
                    label: item.display_name.split(',').slice(0, 3).join(','),
                  });
                  setOpen(false);
                }}
                className="flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-xs text-slate-200 transition hover:bg-navy-800 hover:text-white"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-electric-400" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2">{item.display_name}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {item.source === 'openstreetmap_photon'
                      ? 'OpenStreetMap (Photon fallback)'
                      : 'OpenStreetMap Nominatim'}
                  </p>
                </div>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

export function RoutePlanner({
  origin,
  destination,
  onChangeOrigin,
  onChangeDestination,
  onAnalyze,
  analyzing,
  pickMode,
  onSetPickMode,
}) {
  const handleSwap = () => {
    const prevOrig = origin;
    onChangeOrigin(destination);
    onChangeDestination(prevOrig);
  };

  const applyPreset = (preset) => {
    onChangeOrigin(preset.origin);
    onChangeDestination(preset.destination);
    onSetPickMode(null);
    onAnalyze(preset.origin, preset.destination);
  };

  return (
    <div className="glass-panel space-y-4 p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white">Plan & Verify Corridor</h2>
          <p className="text-xs text-slate-400">Powered by OpenStreetMap Geocoding & OSRM</p>
        </div>
        <button
          type="button"
          onClick={handleSwap}
          className="rounded-lg border border-slate-700/70 bg-navy-800/70 p-2 text-slate-300 transition hover:border-electric-400/50 hover:text-white"
          title="Swap origin and destination"
          aria-label="Swap origin and destination"
        >
          <ArrowDownUp className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-3">
        <LocationInput
          label="Source (A)"
          value={origin}
          onSelect={(loc) => {
            onChangeOrigin(loc);
            onSetPickMode(null);
          }}
          onClear={() => onChangeOrigin(null)}
          placeholder="Search address (press Enter or pause)..."
          badgeColor="#38bdf8"
          activePick={pickMode === 'origin'}
          onTogglePick={() => onSetPickMode(pickMode === 'origin' ? null : 'origin')}
        />

        <LocationInput
          label="Destination (B)"
          value={destination}
          onSelect={(loc) => {
            onChangeDestination(loc);
            onSetPickMode(null);
          }}
          onClear={() => onChangeDestination(null)}
          placeholder="Search destination..."
          badgeColor="#34d399"
          activePick={pickMode === 'destination'}
          onTogglePick={() => onSetPickMode(pickMode === 'destination' ? null : 'destination')}
        />
      </div>

      <button
        type="button"
        disabled={analyzing || !origin || !destination}
        onClick={() => onAnalyze(origin, destination)}
        className="btn-primary w-full"
      >
        {analyzing ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Analyzing OSM Routes...
          </>
        ) : (
          <>
            <Navigation className="h-4 w-4" />
            Analyze Route Reliability
          </>
        )}
      </button>

      {/* Preset corridors for fast testing */}
      <div className="border-t border-slate-800/80 pt-3.5">
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
          <Sparkles className="h-3 w-3 text-electric-400" />
          Quick Test Corridors
        </p>
        <div className="space-y-1.5">
          {PRESET_CORRIDORS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-700/50 bg-navy-950/60 px-3 py-2 text-left transition hover:border-electric-400/45 hover:bg-navy-800/70"
            >
              <div>
                <p className="text-xs font-medium text-slate-200">{preset.name}</p>
                <p className="text-[10px] text-slate-500">{preset.note}</p>
              </div>
              <span className="text-[11px] font-semibold text-electric-400">Run</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
