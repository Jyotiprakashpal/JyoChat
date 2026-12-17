import { useState, type FormEvent } from "react";
import { emptyAuthFields, type AuthFields, type AuthMode } from "../models/auth";

// MVC Controller: coordinates local auth form behavior until a backend adapter is connected.
export function useAuthController() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [fields, setFields] = useState<AuthFields>(emptyAuthFields);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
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

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!fields.email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (mode === "forgot") {
      setNotice("A secure reset link is on its way.");
      return;
    }
    if (mode === "register" && fields.name.trim().length < 2) {
      setError("Tell us the name your friends will recognize.");
      return;
    }
    if (fields.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setIsSyncing(true);
    setSyncProgress(12);
    setSyncLabel("Securing your session");
    window.setTimeout(() => {
      setSyncProgress(42);
      setSyncLabel("Syncing conversations");
    }, 450);
    window.setTimeout(() => {
      setSyncProgress(74);
      setSyncLabel("Checking new messages");
    }, 950);
    window.setTimeout(() => {
      setSyncProgress(96);
      setSyncLabel("Preparing your space");
    }, 1450);
    window.setTimeout(() => {
      setSyncProgress(100);
      setIsAuthenticated(true);
      setIsSyncing(false);
    }, 1900);
  }

  function logout() {
    setIsAuthenticated(false);
    setMode("login");
    setFields(emptyAuthFields);
  }

  return {
    error,
    fields,
    isAuthenticated,
    isSyncing,
    mode,
    notice,
    syncLabel,
    syncProgress,
    changeMode,
    logout,
    submit,
    updateField,
  };
}

export type AuthController = ReturnType<typeof useAuthController>;
