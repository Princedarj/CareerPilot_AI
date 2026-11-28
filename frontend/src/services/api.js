import axios from "axios";
import { clearAdminSession, clearUserSession } from "../utils/authSession";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use(
  (config) => {
    const url = config.url || "";
    const isAdminRequest = url.startsWith("/admin");
    const token = isAdminRequest
      ? localStorage.getItem("adminToken")
      : localStorage.getItem("userToken");

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    const isAuthEndpoint = url.startsWith("/auth/login") || url.startsWith("/auth/register");

    if (status === 401 && !isAuthEndpoint) {
      const isAdminRequest = url.startsWith("/admin");
      if (isAdminRequest) {
        clearAdminSession();
        if (window.location.pathname !== "/login") {
          window.location.replace("/login");
        }
      } else {
        clearUserSession();
        if (
          window.location.pathname !== "/user-login" &&
          window.location.pathname !== "/login"
        ) {
          window.location.replace("/user-login");
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
