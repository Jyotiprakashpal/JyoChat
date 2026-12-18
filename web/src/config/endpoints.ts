const defaultApiUrl = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://jyochat.onrender.com";

export const API_BASE_URL = (import.meta.env.VITE_API_URL || defaultApiUrl).replace(/\/$/, "");

export const API_ENDPOINTS = {
  auth: {
    login: "/api/auth/login",
    register: "/api/auth/register",
  },
  profile: "/api/profile",
} as const;
