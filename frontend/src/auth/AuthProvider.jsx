import { useEffect, useRef, useState } from "react";
import { getCurrentUser, login, logout } from "../api/authApi.js";
import { AuthContext } from "./AuthContext.js";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const actionInProgress = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function checkSession() {
      try {
        const currentUser = await getCurrentUser(controller.signal);
        if (!controller.signal.aborted) setUser(currentUser);
      } catch {
        if (!controller.signal.aborted) {
          setError("Je inlogstatus kon niet worden gecontroleerd. Controleer je API en probeer opnieuw.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    checkSession();
    return () => controller.abort();
  }, [attempt]);

  function retrySession() {
    setError("");
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  async function signIn(email, password) {
    if (actionInProgress.current) throw new Error("Er wordt al een inlogactie uitgevoerd.");
    actionInProgress.current = true;
    setBusy(true);
    try {
      await login(email, password);
      const currentUser = await getCurrentUser();
      if (!currentUser) throw new Error("De sessie kon niet worden bevestigd. Probeer opnieuw in te loggen.");
      setUser(currentUser);
    } finally {
      actionInProgress.current = false;
      setBusy(false);
    }
  }

  async function signOut() {
    if (actionInProgress.current) throw new Error("Er wordt al een inlogactie uitgevoerd.");
    actionInProgress.current = true;
    setBusy(true);
    try {
      await logout();
      setUser(null);
    } finally {
      actionInProgress.current = false;
      setBusy(false);
    }
  }

  const canManage = user?.roles.some(
    (role) => role === "Editor" || role === "Admin"
  ) ?? false;

  return (
    <AuthContext.Provider value={{
      user, loading, error, busy, canManage,
      signIn, signOut, retrySession,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
