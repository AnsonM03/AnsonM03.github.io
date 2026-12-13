export async function getProjects(signal) {
    const response = await fetch("/api/projects", {
        signal,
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
    const response = await fetch(
        `/api/projects/${encodeURIComponent(id)}`,
        { signal }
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