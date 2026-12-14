import { csrfFetch } from "./csrf.js";

async function authRequest(path, { method = "GET", body, signal } = {}) {
  let response;

  try {
    response = await csrfFetch(`/api/auth${path}`, {
      method,
      signal,
      credentials: "same-origin",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Geen verbinding met de API. Controleer of je backend draait.");
  }

  const data = response.status === 204
    ? null
    : await response.json().catch(() => null);

  if (!response.ok) {
    const errors = data?.errors;
    const messages = Array.isArray(errors)
      ? errors
      : Object.values(errors ?? {}).flat();

    const error = new Error(
      messages.join(" ") || data?.message ||
      `Het verzoek is mislukt (HTTP ${response.status}). Probeer het opnieuw.`
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function getCurrentUser(signal) {
  try {
    return await authRequest("/me", { signal });
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export function login(email, password) {
  return authRequest("/login", {
    method: "POST",
    body: { email, password },
  });
}

export function register(email, password) {
  return authRequest("/register", {
    method: "POST",
    body: { email, password },
  });
}

export async function logout() {
  try {
    await authRequest("/logout", { method: "POST" });
  } catch (error) {
    // Een verlopen sessie is al uitgelogd.
    if (error.status !== 401) throw error;
  }
}
