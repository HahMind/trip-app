import { useCallback, useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { resolveCurrentTripId } from "../utils/tripScope";

const TRIPS_CACHE_KEY = "tripsCache";
const CURRENT_TRIP_KEY = "currentTripId";

const readCachedTrips = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(TRIPS_CACHE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

export default function useTrips() {
  const [trips, setTrips] = useState(readCachedTrips);
  const [currentTripId, setCurrentTripId] = useState(() =>
    resolveCurrentTripId(readCachedTrips(), localStorage.getItem(CURRENT_TRIP_KEY)),
  );
  const [loadingTrips, setLoadingTrips] = useState(true);

  const refreshTrips = useCallback(async () => {
    if (!navigator.onLine) {
      setLoadingTrips(false);
      return;
    }
    const { data, error } = await supabase
      .from("trips")
      .select("id, name, created_at")
      .order("created_at", { ascending: true });
    if (!error && data) {
      setTrips(data);
      localStorage.setItem(TRIPS_CACHE_KEY, JSON.stringify(data));
      setCurrentTripId((previous) =>
        resolveCurrentTripId(
          data,
          previous || localStorage.getItem(CURRENT_TRIP_KEY),
        ),
      );
    }
    setLoadingTrips(false);
  }, []);

  useEffect(() => {
    refreshTrips();
  }, [refreshTrips]);

  const selectTrip = useCallback((id) => {
    localStorage.setItem(CURRENT_TRIP_KEY, id);
    setCurrentTripId(id);
  }, []);

  const createTrip = useCallback(
    async (name, memberNames) => {
      const { data, error } = await supabase
        .from("trips")
        .insert([{ name }])
        .select("id, name, created_at")
        .single();
      if (error) throw error;
      if (memberNames.length > 0) {
        const { error: participantError } = await supabase
          .from("trip_participants")
          .insert(
            memberNames.map((memberName) => ({
              trip_id: data.id,
              member_name: memberName,
            })),
          );
        if (participantError) throw participantError;
      }
      const nextTrips = [...trips, data];
      setTrips(nextTrips);
      localStorage.setItem(TRIPS_CACHE_KEY, JSON.stringify(nextTrips));
      selectTrip(data.id);
      return data.id;
    },
    [trips, selectTrip],
  );

  const currentTrip = trips.find((trip) => trip.id === currentTripId) || null;

  return {
    trips,
    currentTripId,
    currentTrip,
    selectTrip,
    createTrip,
    refreshTrips,
    loadingTrips,
  };
}
