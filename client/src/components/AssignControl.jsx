export default function AssignControl({ assignedToId, users, disabled, onChange }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700">
        Assignee
      </label>
      <select
        value={assignedToId || ""}
        disabled={disabled}
        // Empty option means "Unassigned", which the API expects as null
        onChange={(e) => onChange(e.target.value || null)}
        className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
      >
        <option value="">Unassigned</option>
        {users.map((u) => (
          <option key={u._id} value={u._id}>
            {u.name}
          </option>
        ))}
      </select>
    </div>
  );
}