// Allowed next statuses, derived from the state machine in PROJECT.md.
// The backend still enforces this; the UI just never offers a bad option.
const NEXT_STATUSES = {
  open: ["investigating", "resolved"],
  investigating: ["open", "resolved"],
  resolved: ["open"],
};

export default function StatusControl({ status, disabled, onChange }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700">
        Change status
      </label>
      <select
        value=""
        disabled={disabled}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
      >
        <option value="" disabled>
          {`Current: ${status}`}
        </option>
        {(NEXT_STATUSES[status] || []).map((s) => (
          <option key={s} value={s}>
            {`Move to ${s}`}
          </option>
        ))}
      </select>
    </div>
  );
}