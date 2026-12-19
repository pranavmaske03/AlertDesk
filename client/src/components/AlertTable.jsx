import dayjs from "dayjs";
import SeverityBadge from "./SeverityBadge";
import StatusBadge from "./StatusBadge";
import SlaTimer from "./SlaTimer";

const COLUMNS = [
  "Title",
  "Service",
  "Severity",
  "Status",
  "Assignee",
  "SLA",
  "Created",
];

export default function AlertTable({ alerts, onRowClick }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead className="bg-gray-50">
          <tr>
            {COLUMNS.map((col) => (
              <th
                key={col}
                className="px-4 py-3 text-left font-medium text-gray-600"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {alerts.map((alert) => (
            <tr
              key={alert._id}
              onClick={() => onRowClick(alert)}
              className="cursor-pointer hover:bg-gray-50"
            >
              <td className="px-4 py-3 font-medium text-gray-900">
                {alert.title}
              </td>
              <td className="px-4 py-3 text-gray-700">{alert.service}</td>
              <td className="px-4 py-3">
                <SeverityBadge severity={alert.severity} />
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={alert.status} />
              </td>
              <td className="px-4 py-3 text-gray-700">
                {alert.assignedTo?.name || "Unassigned"}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <SlaTimer dueAt={alert.dueAt} status={alert.status} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                {dayjs(alert.createdAt).format("MMM D, HH:mm")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}