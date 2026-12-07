import { useState, type FormEvent } from "react";
import { emptyAuthFields, type AuthFields, type AuthMode } from "../models/auth";

// MVC Controller: coordinates local auth form behavior until a backend adapter is connected.
export function useAuthController() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [fields, setFields] = useState<AuthFields>(emptyAuthFields);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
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
    setIsAuthenticated(true);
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
    mode,
    notice,
    changeMode,
    logout,
    submit,
    updateField,
  };
}

export type AuthController = ReturnType<typeof useAuthController>;
