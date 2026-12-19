const STATUS_OPTIONS = ["open", "investigating", "resolved"];
const SEVERITY_OPTIONS = ["critical", "high", "medium", "low"];

const inputClass =
  "rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function FilterBar({ filters, onChange, onReset }) {
  // onChange receives the full updated filters object
  function update(name, value) {
    onChange({ ...filters, [name]: value });
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Status
        </label>
        <select
          value={filters.status}
          onChange={(e) => update("status", e.target.value)}
          className={inputClass}
        >
          <option value="">All</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Severity
        </label>
        <select
          value={filters.severity}
          onChange={(e) => update("severity", e.target.value)}
          className={inputClass}
        >
          <option value="">All</option>
          {SEVERITY_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Service
        </label>
        <input
          type="text"
          value={filters.service}
          onChange={(e) => update("service", e.target.value)}
          placeholder="e.g. payments-api"
          className={inputClass}
        />
      </div>

      <button
        type="button"
        onClick={onReset}
        className="rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
      >
        Clear filters
      </button>
    </div>
  );
}