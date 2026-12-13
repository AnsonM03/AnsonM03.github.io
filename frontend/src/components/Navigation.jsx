import { useState } from "react";
import { NavLink } from "react-router";
import { useAuth } from "../auth/AuthContext.js";

export default function Navigation() {
  const { user, loading, error, busy, signOut, retrySession } = useAuth();
  const [logoutError, setLogoutError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleLogout() {
    setLogoutError("");
    setNotice("");
    try {
      await signOut();
      setNotice("Je bent uitgelogd.");
    } catch (failure) {
      setLogoutError(failure.message);
    }
  }

  return (
    <>
      <nav aria-label="Hoofdnavigatie">
        <ul className="navigation">
          <li><NavLink to="/" end>Home</NavLink></li>
          <li><NavLink to="/projecten">Projecten</NavLink></li>
          <li><NavLink to="/blog">Blog</NavLink></li>

          {loading && <li role="status">Inlogstatus controleren...</li>}

          {!loading && !error && user && (
            <>
              <li className="account-info">
                {user.email} — {user.roles.join(", ")}
              </li>
              <li>
                <button type="button" onClick={handleLogout} disabled={busy}>
                  {busy ? "Even wachten..." : "Uitloggen"}
                </button>
              </li>
            </>
          )}

          {!loading && !error && !user && !busy && (
            <>
              <li><NavLink to="/login">Inloggen</NavLink></li>
              <li><NavLink to="/registreren">Registreren</NavLink></li>
            </>
          )}
        </ul>
      </nav>

      {error && (
        <div>
          <p role="alert" className="form-error">{error}</p>
          <button type="button" onClick={retrySession}>
            Inlogstatus opnieuw controleren
          </button>
        </div>
      )}
      {logoutError && <p role="alert" className="form-error">{logoutError}</p>}
      {notice && !user && <p role="status">{notice}</p>}
    </>
  );
}
