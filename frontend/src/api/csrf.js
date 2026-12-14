// Haal per schrijfactie een actueel token op, ook na login/logout.
export async function csrfFetch(path, options = {}) {
  const method = (options.method ?? "GET").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const response = await fetch("/api/auth/csrf", {
      credentials: "same-origin", cache: "no-store", signal: options.signal,
    });
    if (!response.ok) throw new Error("CSRF-token ophalen is mislukt.");
    const { token } = await response.json();
    if (!token) throw new Error("De API gaf geen CSRF-token terug.");
    const headers = new Headers(options.headers);
    headers.set("X-CSRF-TOKEN", token);
    options = { ...options, headers: Object.fromEntries(headers) };
  }
  return fetch(path, options);
}
