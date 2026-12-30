import { Plus } from "lucide-react";

export default function TripSwitcher({
  trips,
  currentTripId,
  onSelect,
  onAddTrip,
}) {
  return (
    <div className="mx-auto mb-3 flex max-w-md items-center gap-2">
      <select
        value={currentTripId || ""}
        onChange={(event) => onSelect(event.target.value)}
        aria-label="เลือกทริป"
        className="min-w-0 flex-1 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm font-bold text-gray-100 outline-none focus:border-lime-400"
      >
        {trips.length === 0 && <option value="">ยังไม่มีทริป</option>}
        {trips.map((trip) => (
          <option key={trip.id} value={trip.id}>
            {trip.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={onAddTrip}
        className="flex shrink-0 items-center gap-1 rounded-lg bg-lime-400 px-3 py-2 text-sm font-bold text-gray-950 transition hover:bg-lime-300"
      >
        <Plus size={16} />
        เพิ่มทริป
      </button>
    </div>
  );
}
