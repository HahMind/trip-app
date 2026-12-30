import { useCallback, useEffect, useRef, useState } from "react";
import { getOfflineQueue, getStoredMembers } from "../utils/trip";
import { scopeQueue, tripKey } from "../utils/tripScope";
import { supabase } from "../services/supabase";

export default function useTripData(
  tripId,
  onMembersUpdated,
  onMemberDetailsUpdated,
) {
  const [members, setMembers] = useState(() => getStoredMembers(tripId));
  const [expenses, setExpenses] = useState([]);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  // ใช้ทิ้งคำตอบเก่าที่มาช้าหลังสลับทริปไปแล้ว
  const activeTripRef = useRef(tripId);
  activeTripRef.current = tripId;

  const refreshMembers = useCallback(async () => {
    if (!navigator.onLine || !tripId) return;

    const { data: participants } = await supabase
      .from("trip_participants")
      .select("member_name")
      .eq("trip_id", tripId);
    if (!participants || activeTripRef.current !== tripId) return;

    const names = participants.map((row) => row.member_name);
    const { data } = names.length
      ? await supabase
          .from("trip_members")
          .select("name, promptpay, bank_id, bank_acc, created_at")
          .in("name", names)
          .order("created_at", { ascending: true })
      : { data: [] };
    if (!data || activeTripRef.current !== tripId) return;

    const fetchedMembers = data.map((member) => member.name);
    const fetchedDetails = data.reduce((details, member) => {
      details[member.name] = {
        promptpay: member.promptpay || "",
        bankId: member.bank_id || "kbank",
        bankAcc: member.bank_acc || "",
      };
      return details;
    }, {});
    setMembers(fetchedMembers);
    localStorage.setItem(
      tripKey("tripMembers", tripId),
      JSON.stringify(fetchedMembers),
    );
    let storedDetails = {};
    try {
      storedDetails = JSON.parse(localStorage.getItem("memberDetails") || "{}");
    } catch {
      storedDetails = {};
    }
    localStorage.setItem(
      "memberDetails",
      JSON.stringify({ ...storedDetails, ...fetchedDetails }),
    );
    onMembersUpdated(fetchedMembers);
    if (onMemberDetailsUpdated) onMemberDetailsUpdated(fetchedDetails);
  }, [tripId, onMembersUpdated, onMemberDetailsUpdated]);

  const refreshExpenses = useCallback(async () => {
    if (!tripId) {
      setExpenses([]);
      return;
    }
    const cacheKey = tripKey("tripExpensesCache", tripId);
    if (!navigator.onLine) {
      const cachedData = localStorage.getItem(cacheKey);
      const cachedExpenses = cachedData ? JSON.parse(cachedData) : [];
      const queuedExpenses = scopeQueue(getOfflineQueue(), tripId);
      const mergedById = new Map();
      [...cachedExpenses, ...queuedExpenses].forEach((expense) => {
        mergedById.set(expense.id, expense);
      });
      const mergedExpenses = [...mergedById.values()].sort(
        (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0),
      );
      setExpenses(mergedExpenses);
      localStorage.setItem(cacheKey, JSON.stringify(mergedExpenses));
      return;
    }

    setIsSyncing(true);
    try {
      const { data, error } = await supabase
        .from("trip_expenses")
        .select("*")
        .eq("trip_id", tripId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (activeTripRef.current !== tripId) return;

      if (data) {
        const pendingQueue = scopeQueue(getOfflineQueue(), tripId);
        const mergedById = new Map();
        [...data, ...pendingQueue].forEach((expense) => {
          mergedById.set(expense.id, expense);
        });
        const mergedExpenses = [...mergedById.values()].sort(
          (a, b) =>
            new Date(b.created_at || 0) - new Date(a.created_at || 0),
        );
        setExpenses(mergedExpenses);
        localStorage.setItem(cacheKey, JSON.stringify(mergedExpenses));
      }
    } catch {
      const cachedData = localStorage.getItem(cacheKey);
      if (cachedData && activeTripRef.current === tripId)
        setExpenses(JSON.parse(cachedData));
    } finally {
      setTimeout(() => setIsSyncing(false), 500);
    }
  }, [tripId]);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    setLoading(true);
    setExpenses([]);
    setMembers(getStoredMembers(tripId));

    const handleOnline = () => {
      setIsOffline(false);
      Promise.all([refreshMembers(), refreshExpenses()]).then(() =>
        setLoading(false),
      );
    };
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    Promise.all([refreshMembers(), refreshExpenses()]).then(() =>
      setLoading(false),
    );

    const expenseSub = supabase
      .channel("trip_expenses_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "trip_expenses" },
        refreshExpenses,
      )
      .subscribe();
    const memberSub = supabase
      .channel("trip_members_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "trip_members" },
        refreshMembers,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "trip_participants" },
        refreshMembers,
      )
      .subscribe();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      supabase.removeChannel(expenseSub);
      supabase.removeChannel(memberSub);
    };
  }, [tripId, refreshExpenses, refreshMembers]);

  return {
    members,
    setMembers,
    expenses,
    setExpenses,
    isOffline,
    loading,
    isSyncing,
    refreshMembers,
    refreshExpenses,
  };
}
