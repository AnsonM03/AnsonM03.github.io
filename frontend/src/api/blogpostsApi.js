export async function getBlogposts(signal) {
    const response = await fetch("/api/blogposts", { signal });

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
    const response = await fetch(
        `/api/blogposts/${encodeURIComponent(id)}`,
        { signal }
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