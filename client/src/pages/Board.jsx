import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import FilterBar from "../components/FilterBar";
import AlertTable from "../components/AlertTable";
import CreateAlertForm from "../components/CreateAlertForm";

const EMPTY_FILTERS = { status: "", severity: "", service: "" };

export default function Board() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [showCreate, setShowCreate] = useState(false);

  // Fetch on mount and whenever filters change.
  // 300ms delay avoids a request per keystroke in the service box;
  // `cancelled` stops a slow, outdated response from overwriting a newer one.
  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      // Omit empty params
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.severity) params.severity = filters.severity;
      if (filters.service.trim()) params.service = filters.service.trim();

      try {
        const res = await api.get("/api/alerts", { params });
        if (!cancelled) setAlerts(res.data.alerts);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters]);

  function handleCreated(alert) {
    setAlerts((prev) => [alert, ...prev]);
    setShowCreate(false);
  }

  function renderList() {
    if (loading) {
      return <div className="p-6 text-gray-600">Loading alerts...</div>;
    }
    if (error) {
      return (
        <div className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      );
    }
    if (alerts.length === 0) {
      return (
        <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-500">
          No alerts match
        </div>
      );
    }
    return (
      <AlertTable
        alerts={alerts}
        onRowClick={(alert) => navigate(`/alerts/${alert._id}`)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <h1 className="text-xl font-semibold text-gray-900">AlertDesk</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Link to="/dashboard" className="text-blue-600 hover:underline">
              Dashboard
            </Link>
            <span className="text-gray-600">{user?.name}</span>
            <button
              onClick={logout}
              className="rounded border border-gray-300 px-3 py-1.5 text-gray-700 hover:bg-gray-100"
            >
              Logout
            </button>
            <button
              onClick={() => setShowCreate(true)}
              className="rounded bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-700"
            >
              New Alert
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
        {showCreate && (
          <CreateAlertForm
            onCreated={handleCreated}
            onCancel={() => setShowCreate(false)}
          />
        )}
        <FilterBar
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(EMPTY_FILTERS)}
        />
        {renderList()}
      </main>
    </div>
  );
}