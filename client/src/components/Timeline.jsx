import dayjs from "dayjs";

// Human-readable sentence for each timeline action.
// Assigned entries store names in from/to (null = unassigned).
function describe(entry) {
  switch (entry.action) {
    case "created":
      return "created the alert";
    case "status_changed":
      return `changed status from ${entry.from} to ${entry.to}`;
    case "assigned":
      return entry.to ? `assigned to ${entry.to}` : "unassigned";
    case "commented":
      return "commented:";
    default:
      return entry.action;
  }
}

export default function Timeline({ entries }) {
  if (!entries || entries.length === 0) {
    return <p className="text-sm text-gray-500">No activity yet</p>;
  }

  return (
    <ol className="space-y-3">
      {entries.map((entry, index) => (
        <li
          key={entry._id || index}
          className="rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm"
        >
          <div className="text-gray-900">
            <span className="font-medium">{entry.by?.name || "Someone"}</span>{" "}
            {describe(entry)}
          </div>
          {entry.note && (
            <p className="mt-1 whitespace-pre-wrap text-gray-700">
              {entry.note}
            </p>
          )}
          <div className="mt-1 text-xs text-gray-500">
            {dayjs(entry.at).format("MMM D, YYYY HH:mm")}
          </div>
        </li>
      ))}
    </ol>
  );
}