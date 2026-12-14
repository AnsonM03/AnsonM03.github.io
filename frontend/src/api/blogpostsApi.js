import { csrfFetch } from "./csrf.js";

export async function getBlogposts(signal) {
    const response = await csrfFetch("/api/blogposts", { signal, cache: "no-store" });

    if (!response.ok) {
        throw new Error(
            `Blogberichten ophalen is mislukt: HTTP ${response.status}`
        );
    }

    const blogposts = await response.json();

    if (!Array.isArray(blogposts)) {
        throw new Error("De API heeft geen bloglijst teruggestuurd.");
    }

    return blogposts;
}

export async function getBlogpostById(id, signal) {
    const response = await csrfFetch(
        `/api/blogposts/${encodeURIComponent(id)}`,
        { signal, cache: "no-store" }
    );

    if (response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error(
            `Blogbericht ophalen is mislukt: HTTP ${response.status}`
        );
    }

    return response.json();
}

async function writeBlogpost(path, method, input) {
  let response;
  try {
    response = await csrfFetch(path, {
      method,
      credentials: "same-origin",
      headers: input ? { "Content-Type": "application/json" } : undefined,
      body: input ? JSON.stringify(input) : undefined,
    });
  } catch {
    throw new Error(
      "Geen bevestiging van de API ontvangen. Controleer eerst het blogoverzicht voordat je de actie opnieuw uitvoert."
    );
  }

  const data = response.status === 204
    ? null
    : await response.json().catch(() => null);

  if (!response.ok) {
    const message = response.status === 401
      ? "Je sessie is verlopen of je bent niet ingelogd. Log opnieuw in."
      : response.status === 403
        ? "Je bent ingelogd, maar hebt geen toestemming om blogberichten te beheren."
        : response.status === 404
          ? method === "POST"
            ? "Het blogonderdeel is niet beschikbaar. Probeer het later opnieuw."
            : "Dit blogbericht bestaat niet meer. Ga terug naar het blogoverzicht."
          : response.status === 400
            ? "Controleer de ingevoerde gegevens."
            : "De actie kon niet worden bevestigd. Controleer het blogoverzicht en probeer later opnieuw.";

    const error = new Error(message);
    error.status = response.status;
    error.fieldErrors = {};
    const names = { titel: "titel", inhoud: "inhoud", publicatiedatum: "publicatiedatum" };
    if (data?.errors && !Array.isArray(data.errors)) {
      for (const [key, messages] of Object.entries(data.errors)) {
        const field = key.split(".").pop().toLowerCase();
        if (!Object.hasOwn(names, field)) continue;
        error.fieldErrors[names[field]] = Array.isArray(messages)
          ? messages.join(" ") : String(messages);
      }
    }
    throw error;
  }
  return data;
}

export async function createBlogpost(input) {
  const data = await writeBlogpost("/api/blogposts", "POST", input);
  if (!Number.isInteger(data?.id) || data.id < 1) {
    throw new Error(
      "De API gaf geen herkenbaar opgeslagen blogbericht terug. Controleer eerst het blogoverzicht voordat je opnieuw opslaat."
    );
  }
  return data;
}

export async function updateBlogpost(id, input) {
  await writeBlogpost(`/api/blogposts/${encodeURIComponent(id)}`, "PUT", input);
}

export async function deleteBlogpost(id) {
  await writeBlogpost(`/api/blogposts/${encodeURIComponent(id)}`, "DELETE");
}
