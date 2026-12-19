import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";

// TEMPORARY placeholder with a logout button so we can test auth.
// Replaced when the real Board is built.
function BoardPlaceholder() {
  const { user, logout } = useAuth();
  return (
    <div className="p-6 space-y-3">
      <div>Board (coming soon) — signed in as {user?.name}</div>
      <button
        onClick={logout}
        className="rounded bg-gray-800 px-3 py-1 text-white text-sm"
      >
        Logout (temporary)
      </button>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      {/* AuthProvider sits inside BrowserRouter because it uses useNavigate */}
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/board"
            element={
              <ProtectedRoute>
                <BoardPlaceholder />
              </ProtectedRoute>
            }
          />
          <Route
            path="/alerts/:id"
            element={
              <ProtectedRoute>
                <div className="p-6">AlertDetail (coming soon)</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div className="p-6">Dashboard (coming soon)</div>
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/board" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}