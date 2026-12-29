const EARTH_RADIUS_M = 6371000;

/** Great-circle Haversine distance in meters between two lat/lng points. */
export function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Compute remaining distance & baseline duration from activeStepIndex onward. */
export function computeRemainingMetrics(steps = [], activeStepIndex = 0, userLocation = null) {
  if (!steps.length) {
    return { distanceMeters: 0, durationSeconds: 0, etaClock: '—' };
  }
  const safeIdx = Math.max(0, Math.min(steps.length - 1, activeStepIndex));
  let dist = 0;
  let dur = 0;

  for (let i = safeIdx; i < steps.length; i += 1) {
    dist += Number(steps[i].distance_meters || 0);
    dur += Number(steps[i].duration_seconds || 0);
  }

  // If live GPS is available, adjust remaining first-leg estimate gracefully
  if (userLocation && safeIdx < steps.length - 1 && steps[safeIdx + 1]?.location?.length === 2) {
    const [nextLat, nextLng] = steps[safeIdx + 1].location;
    const gpsToNext = haversineMeters(userLocation.lat, userLocation.lng, nextLat, nextLng);
    const stepDist = Number(steps[safeIdx].distance_meters || 0);
    if (stepDist > 0 && gpsToNext < stepDist * 2.5) {
      dist = Math.max(0, dist - stepDist + gpsToNext);
    }
  }

  const arrival = new Date(Date.now() + dur * 1000);
  const etaClock = arrival.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  return {
    distanceMeters: dist,
    durationSeconds: dur,
    etaClock,
  };
}

/** Find the nearest upcoming maneuver index based on live GPS location. */
export function findNextStepIndex(steps = [], currentIndex = 0, userLocation = null) {
  if (!steps.length || !userLocation) return currentIndex;
  let nextIdx = currentIndex;
  // Advance if within 55m of the upcoming maneuver point
  for (let i = currentIndex + 1; i < steps.length; i += 1) {
    const loc = steps[i].location;
    if (!loc || loc.length < 2) continue;
    const dist = haversineMeters(userLocation.lat, userLocation.lng, loc[0], loc[1]);
    if (dist <= 55) {
      nextIdx = i;
    } else {
      break;
    }
  }
  return nextIdx;
}

/** Speak a navigation instruction via browser Web Speech API when available. */
export function speakText(text, enabled = true) {
  if (!enabled || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
