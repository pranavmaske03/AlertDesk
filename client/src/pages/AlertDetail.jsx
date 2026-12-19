import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../api/axios";
import AlertInfo from "../components/AlertInfo";
import StatusControl from "../components/StatusControl";
import AssignControl from "../components/AssignControl";
import CommentForm from "../components/CommentForm";
import Timeline from "../components/Timeline";

const errorClass =
  "rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700";

function BackLink() {
  return (
    <Link to="/board" className="text-sm text-blue-600 hover:underline">
      ← Back to Board
    </Link>
  );
}

export default function AlertDetail() {
  const { id } = useParams();
  const [alert, setAlert] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  // Load the alert and the users (for the assign dropdown) together
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [alertRes, usersRes] = await Promise.all([
          api.get(`/api/alerts/${id}`),
          api.get("/api/users"),
        ]);
        if (cancelled) return;
        setAlert(alertRes.data.alert);
        setUsers(usersRes.data.users);
      } catch (err) {
        if (cancelled) return;
        setError(
          err.response?.status === 404 ? "Alert not found" : getErrorMessage(err)
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Runs one mutation and replaces the local alert with the response.
  // The response timeline is already populated, so no extra request.
  async function mutate(request) {
    setBusy(true);
    setActionError("");
    try {
      const res = await request();
      setAlert(res.data.alert);
      return true;
    } catch (err) {
      setActionError(getErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const changeStatus = (status) =>
    mutate(() => api.patch(`/api/alerts/${id}/status`, { status }));

  const assign = (assignedTo) =>
    mutate(() => api.patch(`/api/alerts/${id}/assign`, { assignedTo }));

  const addComment = (note) =>
    mutate(() => api.post(`/api/alerts/${id}/comments`, { note }));

  if (loading) {
    return <div className="p-6 text-gray-600">Loading alert...</div>;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl space-y-3 p-6">
        <BackLink />
        <div className={errorClass}>{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        <BackLink />
        <h1 className="text-2xl font-semibold text-gray-900">{alert.title}</h1>

        <AlertInfo alert={alert} />

        <section className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
          {actionError && <div className={errorClass}>{actionError}</div>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatusControl
              status={alert.status}
              disabled={busy}
              onChange={changeStatus}
            />
            <AssignControl
              assignedToId={alert.assignedTo?._id}
              users={users}
              disabled={busy}
              onChange={assign}
            />
          </div>
        </section>

        <CommentForm disabled={busy} onSubmit={addComment} />

        <section className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Timeline</h2>
          <Timeline entries={alert.timeline} />
        </section>
      </div>
    </div>
  );
}