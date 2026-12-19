import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../api/axios";

const SEVERITIES = [
  { key: "critical", label: "Critical", bar: "bg-red-500" },
  { key: "high", label: "High", bar: "bg-orange-500" },
  { key: "medium", label: "Medium", bar: "bg-yellow-400" },
  { key: "low", label: "Low", bar: "bg-gray-400" },
];

function StatCard({ label, value, valueClass = "text-gray-900" }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="text-sm text-gray-600">{label}</div>
      <div className={`mt-1 text-3xl font-semibold ${valueClass}`}>{value}</div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await api.get("/api/stats");
        if (!cancelled) setStats(res.data);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function renderContent() {
    if (loading) {
      return <div className="p-6 text-gray-600">Loading stats...</div>;
    }
    if (error) {
      return (
        <div className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      );
    }
    if (stats.total === 0) {
      return (
        <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-500">
          No alerts yet
        </div>
      );
    }

    return (
      <>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Total" value={stats.total} />
          <StatCard
            label="Open"
            value={stats.byStatus.open}
            valueClass="text-blue-700"
          />
          <StatCard
            label="Investigating"
            value={stats.byStatus.investigating}
            valueClass="text-purple-700"
          />
          <StatCard
            label="Resolved"
            value={stats.byStatus.resolved}
            valueClass="text-green-700"
          />
          <StatCard
            label="Overdue"
            value={stats.overdue}
            valueClass="text-red-700"
          />
        </div>

        <section className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="text-lg font-semibold text-gray-900">By severity</h2>
          {SEVERITIES.map(({ key, label, bar }) => {
            const count = stats.bySeverity[key] ?? 0;
            const percent = Math.round((count / stats.total) * 100);
            return (
              <div key={key}>
                <div className="mb-1 flex justify-between text-sm text-gray-700">
                  <span>{label}</span>
                  <span>{count}</span>
                </div>
                <div className="h-2 rounded bg-gray-100">
                  <div
                    className={`h-2 rounded ${bar}`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </section>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
          <Link to="/board" className="text-sm text-blue-600 hover:underline">
            ← Back to Board
          </Link>
        </div>
        {renderContent()}
      </div>
    </div>
  );
}