const defaultApiUrl = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://jyochat.onrender.com";

export const API_BASE_URL = (import.meta.env.VITE_API_URL || defaultApiUrl).replace(/\/$/, "");

export const API_ENDPOINTS = {
  auth: {
    login: "/api/auth/login",
    register: "/api/auth/register",
  },
  contacts: {
    list: "/api/contacts",
    sync: "/api/contacts/sync",
    update: (contactId: string) => `/api/contacts/${contactId}`,
  },
  profile: "/api/profile",
} as const;
