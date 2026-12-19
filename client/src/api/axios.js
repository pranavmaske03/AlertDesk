import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      const path = window.location.pathname;
      if (path !== "/login" && path !== "/register") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(err) {
  const apiError = err.response?.data?.error;
  if (!apiError) {
    return err.message || "Something went wrong";
  }
  if (Array.isArray(apiError.details) && apiError.details.length > 0) {
    return apiError.details.map((d) => d.msg || d.message || d).join(", ");
  }
  return apiError.message || "Something went wrong";
}

export default api;