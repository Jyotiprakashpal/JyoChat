const defaultApiUrl = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://jyochat.onrender.com";

const configuredApiUrl = String(import.meta.env.VITE_API_URL || "").trim();
const isInvalidProductionLocalhost = import.meta.env.PROD && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(configuredApiUrl);

export const API_BASE_URL = (configuredApiUrl && !isInvalidProductionLocalhost ? configuredApiUrl : defaultApiUrl).replace(/\/$/, "");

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
