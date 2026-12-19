import { useEffect, useState } from "react";
import dayjs from "dayjs";

const ONE_HOUR_MS = 60 * 60 * 1000;

// Compact duration: "2d 3h", "1h 20m", "15m", "<1m"
function formatDuration(ms) {
  const totalMinutes = Math.floor(Math.abs(ms) / 60000);
  if (totalMinutes < 1) return "<1m";
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export default function SlaTimer({ dueAt, status }) {
  const [now, setNow] = useState(dayjs());

  // Re-render every 30s so colors and text stay current.
  // Resolved alerts never change, so no timer for them.
  useEffect(() => {
    if (status === "resolved") return;
    const id = setInterval(() => setNow(dayjs()), 30000);
    return () => clearInterval(id);
  }, [status]);

  const base = "inline-block rounded-full px-2.5 py-0.5 text-xs font-medium";

  if (status === "resolved") {
    return <span className={`${base} bg-green-100 text-green-700`}>Resolved</span>;
  }

  const remaining = dayjs(dueAt).diff(now); // milliseconds

  if (remaining <= 0) {
    return (
      <span className={`${base} bg-red-100 text-red-700`}>
        Overdue {formatDuration(remaining)}
      </span>
    );
  }

  const color =
    remaining <= ONE_HOUR_MS
      ? "bg-yellow-100 text-yellow-800"
      : "bg-green-100 text-green-700";

  return (
    <span className={`${base} ${color}`}>{formatDuration(remaining)} left</span>
  );
}