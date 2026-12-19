import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  // On mount: if a token exists, ask the server who we are
  useEffect(() => {
    async function restoreUser() {
      if (!localStorage.getItem("token")) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get("/api/auth/me");
        setUser(res.data.user || res.data); // ASSUMPTION: { user } or user
      } catch {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    restoreUser();
  }, []);

  function saveSession(data) {
    // ASSUMPTION: login/register respond with { token, user }
    localStorage.setItem("token", data.token);
    setToken(data.token);
    setUser(data.user);
  }

  async function login(email, password) {
    const res = await api.post("/api/auth/login", { email, password });
    saveSession(res.data);
  }

  async function register(name, email, password) {
    const res = await api.post("/api/auth/register", { name, email, password });
    saveSession(res.data);
  }

  function logout() {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    navigate("/login");
  }

  const value = { user, token, loading, login, register, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}