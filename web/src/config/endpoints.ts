export const API_BASE_URL = import.meta.env.VITE_API_URL || "https://jyochat.onrender.com";

export const API_ENDPOINTS = {
  auth: {
    login: "/api/auth/login",
    register: "/api/auth/register",
  },
  profile: "/api/profile",
} as const;
