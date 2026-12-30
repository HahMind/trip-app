import { useState } from "react";
import ModalShell from "./ModalShell";

export default function NewTripModal({
  allMembers,
  defaultName,
  onCreate,
  onClose,
}) {
  const [name, setName] = useState(defaultName || "");
  const [selected, setSelected] = useState([]);
  const [newNames, setNewNames] = useState([]);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const toggle = (member) =>
    setSelected((previous) =>
      previous.includes(member)
        ? previous.filter((m) => m !== member)
        : [...previous, member],
    );

  const addDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (allMembers.includes(trimmed)) {
      setSelected((previous) =>
        previous.includes(trimmed) ? previous : [...previous, trimmed],
      );
    } else if (!newNames.includes(trimmed)) {
      setNewNames((previous) => [...previous, trimmed]);
    }
    setDraft("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || submitting) return;
    setSubmitting(true);
    await onCreate(trimmedName, selected, newNames);
    setSubmitting(false);
  };

  const canSubmit = name.trim() && selected.length + newNames.length > 0;

  return (
    <ModalShell onClose={onClose} panelClassName="max-w-sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
        <h2 className="text-lg font-bold">เพิ่มทริปใหม่</h2>
        <label className="flex flex-col gap-1 text-sm text-gray-300">
          ชื่อทริป
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-gray-100 outline-none focus:border-lime-400"
          />
        </label>
        <div className="flex flex-col gap-2">
          <span className="text-sm text-gray-300">ใครไปทริปนี้บ้าง</span>
          <div className="flex flex-wrap gap-2">
            {allMembers.map((member) => (
              <button
                key={member}
                type="button"
                onClick={() => toggle(member)}
                className={`rounded-full border px-3 py-1 text-sm font-bold transition ${
                  selected.includes(member)
                    ? "border-lime-400 bg-lime-400 text-gray-950"
                    : "border-gray-700 bg-gray-800 text-gray-300"
                }`}
              >
                {member}
              </button>
            ))}
            {newNames.map((member) => (
              <span
                key={member}
                className="rounded-full border border-lime-400 bg-lime-400 px-3 py-1 text-sm font-bold text-gray-950"
              >
                {member} (ใหม่)
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addDraft();
                }
              }}
              placeholder="เพิ่มคนใหม่"
              className="min-w-0 flex-1 rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-gray-100 outline-none focus:border-lime-400"
            />
            <button
              type="button"
              onClick={addDraft}
              className="rounded-lg bg-gray-800 px-3 text-sm font-bold text-gray-200 hover:bg-gray-700"
            >
              เพิ่ม
            </button>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gray-800 px-4 py-2 text-sm font-bold text-gray-300 hover:bg-gray-700"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={!canSubmit || submitting}
            className="rounded-lg bg-lime-400 px-4 py-2 text-sm font-bold text-gray-950 hover:bg-lime-300 disabled:opacity-50"
          >
            สร้างทริป
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
