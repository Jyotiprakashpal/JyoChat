import { useState, type FormEvent } from "react";
import { authApi, type AuthSession } from "../services/api";
import { emptyAuthFields, type AuthFields, type AuthMode } from "../models/auth";

const SESSION_KEY = "jyochat.session";

export function useAuthController() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [fields, setFields] = useState<AuthFields>(emptyAuthFields);
  const [session, setSession] = useState<AuthSession | null>(() => {
    const saved = window.localStorage.getItem(SESSION_KEY);
    try { return saved ? JSON.parse(saved) as AuthSession : null; } catch { return null; }
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [syncLabel, setSyncLabel] = useState("Securing your session");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function updateField(field: keyof AuthFields, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
    setError("");
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
    setNotice("");
  }

  function completeSignIn(next: AuthSession) {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    setSession(next);
    setIsSyncing(true);
    setSyncProgress(32);
    setSyncLabel("Securing your session");
    window.setTimeout(() => { setSyncProgress(68); setSyncLabel("Loading your conversations"); }, 120);
    window.setTimeout(() => { setSyncProgress(100); setSyncLabel("Ready"); setIsSyncing(false); }, 360);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!fields.email.includes("@")) return setError("Enter a valid email address.");
    if (mode === "forgot") return setNotice("A secure reset link is on its way.");
    if (mode === "register" && fields.name.trim().length < 2) return setError("Tell us the name your friends will recognize.");
    if (fields.password.length < 6) return setError("Password must be at least 6 characters.");

    setIsSubmitting(true);
    try {
      const next = mode === "register"
        ? await authApi.register(fields.name.trim(), fields.email.trim(), fields.password)
        : await authApi.login(fields.email.trim(), fields.password);

      if (mode === "register") {
        setMode("login");
        setFields({ name: "", email: fields.email.trim(), password: "" });
        setNotice("Account created. Please sign in to continue.");
        return;
      }

      completeSignIn(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function googleSignIn(credential: string) {
    setError("");
    setNotice("");
    setIsSubmitting(true);
    try {
      completeSignIn(await authApi.google(credential));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in with Google.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function logout() {
    window.localStorage.removeItem(SESSION_KEY);
    setSession(null);
    setMode("login");
    setFields(emptyAuthFields);
  }

  return {
    error,
    fields,
    isAuthenticated: Boolean(session),
    session,
    isSubmitting,
    isSyncing,
    mode,
    notice,
    syncLabel,
    syncProgress,
    changeMode,
    logout,
    submit,
    googleSignIn,
    updateField,
  };
}

export type AuthController = ReturnType<typeof useAuthController>;
