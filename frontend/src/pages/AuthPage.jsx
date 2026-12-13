import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { register } from "../api/authApi.js";
import { useAuth } from "../auth/AuthContext.js";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const title = isRegister ? "Registreren" : "Inloggen";
  const { user, loading, error: sessionError, busy, signIn } = useAuth();
  const navigate = useNavigate();
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting || busy || loading || sessionError) return;

    const form = event.currentTarget;
    const email = form.elements.namedItem("email").value.trim();
    const password = form.elements.namedItem("password").value;
    const errors = {};

    if (!email || !form.elements.namedItem("email").validity.valid) {
      errors.email = "Vul een geldig e-mailadres in.";
    }
    if (!password) {
      errors.password = "Vul je wachtwoord in.";
    } else if (isRegister && (
      password.length < 6 || !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) || !/[0-9]/.test(password) ||
      !/[^a-zA-Z0-9]/.test(password)
    )) {
      errors.password = "Gebruik minimaal 6 tekens, met een hoofdletter, kleine letter, cijfer en speciaal teken.";
    }
    if (isRegister && (
      !form.elements.namedItem("confirmPassword").value ||
      form.elements.namedItem("confirmPassword").value !== password
    )) {
      errors.confirmPassword = "De wachtwoorden komen niet overeen.";
    }

    setFieldErrors(errors);
    setError("");
    if (Object.keys(errors).length > 0) {
      form.elements.namedItem(Object.keys(errors)[0]).focus();
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register(email, password);
        form.reset();
        setRegistered(true);
      } else {
        await signIn(email, password);
        form.reset();
        navigate("/projecten", { replace: true });
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p role="status">Inlogstatus controleren...</p>;
  if (sessionError) return (
    <section>
      <h1>{title}</h1>
      <p>Controleer je inlogstatus met de knop bovenaan de pagina.</p>
    </section>
  );
  if (user) return (
    <section>
      <h1>Je bent ingelogd</h1>
      <p>Je bent ingelogd als {user.email}.</p>
      <Link to="/projecten">Naar mijn projecten</Link>
    </section>
  );
  if (registered) return (
    <section>
      <h1>Account aangemaakt</h1>
      <p role="status">Je registratie is gelukt. Je account heeft de rol Gast.</p>
      <Link to="/login">Log in met je nieuwe account</Link>
    </section>
  );

  const fields = [
    { name: "email", label: "E-mailadres", type: "email", autoComplete: "email" },
    {
      name: "password", label: "Wachtwoord", type: "password",
      autoComplete: isRegister ? "new-password" : "current-password",
    },
    ...(isRegister ? [{
      name: "confirmPassword", label: "Herhaal wachtwoord", type: "password",
      autoComplete: "new-password",
    }] : []),
  ];

  return (
    <section aria-labelledby="auth-title">
      <h1 id="auth-title">{title}</h1>
      {isRegister && <p>Maak een account aan. Nieuwe accounts krijgen de rol Gast.</p>}

      <form className="auth-form" onSubmit={handleSubmit} noValidate aria-busy={submitting}>
        {fields.map((field) => (
          <div className="form-field" key={field.name}>
            <label htmlFor={field.name}>{field.label}</label>
            <input
              id={field.name}
              name={field.name}
              type={field.type}
              autoComplete={field.autoComplete}
              required
              disabled={submitting || busy}
              aria-invalid={Boolean(fieldErrors[field.name])}
              aria-describedby={[
                fieldErrors[field.name] ? `${field.name}-error` : null,
                field.name === "password" && isRegister ? "password-help" : null,
              ].filter(Boolean).join(" ") || undefined}
            />
            {field.name === "password" && isRegister && (
              <p id="password-help" className="form-hint">
                Minimaal 6 tekens, met een hoofdletter, kleine letter, cijfer en speciaal teken.
                Een langer wachtwoord is beter.
              </p>
            )}
            {fieldErrors[field.name] && (
              <p id={`${field.name}-error`} className="form-error">
                {fieldErrors[field.name]}
              </p>
            )}
          </div>
        ))}

        {error && <p role="alert" className="form-error">{error}</p>}
        {submitting && <p role="status">Je verzoek wordt verwerkt...</p>}
        <button type="submit" disabled={submitting || busy}>
          {submitting ? "Even wachten..." : title}
        </button>
      </form>

      {!submitting && !busy && (
        <p>
          {isRegister ? "Heb je al een account? " : "Nog geen account? "}
          <Link to={isRegister ? "/login" : "/registreren"}>
            {isRegister ? "Log in" : "Registreer je"}
          </Link>
        </p>
      )}
    </section>
  );
}
