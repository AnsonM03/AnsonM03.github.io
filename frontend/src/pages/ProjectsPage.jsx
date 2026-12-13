import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { getProjects } from "../api/projectsApi.js";
import { useAuth } from "../auth/AuthContext.js";

function ProjectCard({ project }) {
    return (
        <article className="project-card">
            <p className="project-category">{project.categorie}</p>

            <h2>
                <Link to={`/projecten/${project.id}`}>
                    {project.titel}
                </Link>
            </h2>

            <p>{project.beschrijving}</p>

            <p>
                Datum:{" "}
                <time dateTime={project.datum}>
                    {new Date(project.datum).toLocaleDateString("nl-NL")}
                </time>
            </p>

            <a
                href={project.gitHubUrl}
                target="_blank"
                rel="noopener noreferrer"
            >
                Bekijk de code op GitHub (nieuw tabblad)
            </a>
        </article>
    );
}

export default function ProjectsPage() {
    const auth = useAuth();
    const location = useLocation();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        async function loadProjects() {
            try {
                const data = await getProjects(controller.signal);

                if (!controller.signal.aborted) {
                    setProjects(data);
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError(
                        "De projecten konden niet worden geladen. " +
                        "Probeer het later opnieuw."
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadProjects();

        return () => {
            controller.abort();
        };
    }, []);

    return (
        <section aria-labelledby="projects-title" aria-busy={loading}>
            <h1 id="projects-title">Mijn projecten</h1>

            {location.state?.notice && <p role="status">{location.state.notice}</p>}

            {!auth.loading && !auth.error && auth.canManage && (
                <p><Link to="/projecten/nieuw">Nieuw project toevoegen</Link></p>
            )}

            {loading && (
                <p role="status">Projecten worden geladen...</p>
            )}

            {error && (
                <p role="alert">{error}</p>
            )}

            {!loading && !error && projects.length === 0 && (
                <p role="status">Er zijn nog geen projecten toegevoegd.</p>
            )}

            {!loading && !error && projects.length > 0 && (
                <div className="project-grid">
                    {projects.map((project) => (
                        <ProjectCard key={project.id} project={project} />
                    ))}
                </div>
            )}
        </section>
    );
}