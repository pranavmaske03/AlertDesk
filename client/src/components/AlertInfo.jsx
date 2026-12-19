import dayjs from "dayjs";
import SeverityBadge from "./SeverityBadge";
import StatusBadge from "./StatusBadge";
import SlaTimer from "./SlaTimer";

const formatTime = (date) => dayjs(date).format("MMM D, YYYY HH:mm");

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-gray-900">{children}</dd>
    </div>
  );
}

export default function AlertInfo({ alert }) {
  return (
    <section className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
      <p className="whitespace-pre-wrap text-gray-700">{alert.description}</p>
      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={alert.severity} />
        <StatusBadge status={alert.status} />
        <SlaTimer dueAt={alert.dueAt} status={alert.status} />
      </div>
      <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <Field label="Service">{alert.service}</Field>
        <Field label="Assignee">{alert.assignedTo?.name || "Unassigned"}</Field>
        <Field label="Created by">{alert.createdBy?.name}</Field>
        <Field label="Created">{formatTime(alert.createdAt)}</Field>
        {alert.resolvedAt && (
          <Field label="Resolved">{formatTime(alert.resolvedAt)}</Field>
        )}
      </dl>
    </section>
  );
}