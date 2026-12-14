import { csrfFetch } from "./csrf.js";

export async function getProjects(signal) {
    const response = await csrfFetch("/api/projects", {
        signal,
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error(
            `Projecten ophalen is mislukt: HTTP ${response.status}`
        );
    }

    const projects = await response.json();

    if (!Array.isArray(projects)) {
        throw new Error("De API heeft geen projectenlijst teruggestuurd.");
    }

    return projects;
}

export async function getProjectById(id, signal) {
    const response = await csrfFetch(
        `/api/projects/${encodeURIComponent(id)}`,
        { signal, cache: "no-store" }
    );

    if (response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error(
            `Project ophalen is mislukt: HTTP ${response.status}`
        );
    }

    return response.json();
}

async function writeProject(path, method, input) {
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
      "Geen bevestiging van de API ontvangen. Controleer eerst het projectenoverzicht voordat je de actie opnieuw uitvoert."
    );
  }

  const data = response.status === 204
    ? null
    : await response.json().catch(() => null);

  if (!response.ok) {
    const message = response.status === 401
      ? "Je sessie is verlopen of je bent niet ingelogd. Log opnieuw in."
      : response.status === 403
        ? "Je bent ingelogd, maar hebt geen toestemming om projecten te beheren."
        : response.status === 404
          ? "Dit project bestaat niet meer. Ga terug naar het projectenoverzicht."
          : response.status === 400
            ? "Controleer de ingevoerde gegevens."
            : "De actie kon niet worden bevestigd. Controleer het projectenoverzicht en probeer later opnieuw.";

    const error = new Error(message);
    error.status = response.status;
    error.fieldErrors = {};
    const names = {
      titel: "titel", beschrijving: "beschrijving", categorie: "categorie",
      githuburl: "gitHubUrl", datum: "datum",
    };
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

export async function createProject(input) {
  const data = await writeProject("/api/projects", "POST", input);
  if (!Number.isInteger(data?.id) || data.id < 1) {
    throw new Error(
      "De API gaf geen herkenbaar opgeslagen project terug. Controleer eerst het projectenoverzicht voordat je opnieuw opslaat."
    );
  }
  return data;
}

export async function updateProject(id, input) {
  await writeProject(`/api/projects/${encodeURIComponent(id)}`, "PUT", input);
}

export async function deleteProject(id) {
  await writeProject(`/api/projects/${encodeURIComponent(id)}`, "DELETE");
}
