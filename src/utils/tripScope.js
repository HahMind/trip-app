export const tripKey = (base, tripId) => `${base}:${tripId}`;

// trips are ordered by created_at ascending; the newest is last.
export const resolveCurrentTripId = (trips, storedId) => {
  if (!Array.isArray(trips) || trips.length === 0) return null;
  if (storedId && trips.some((trip) => trip.id === storedId)) return storedId;
  return trips[trips.length - 1].id;
};

// Offline items made before trips existed carry no trip_id and count for any trip.
export const scopeQueue = (queue, tripId) =>
  (queue || []).filter((item) => !item.trip_id || item.trip_id === tripId);
