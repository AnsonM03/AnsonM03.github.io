import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getProjectById } from "../api/projectsApi.js";
import ProjectActions from "../components/ProjectActions.jsx";

export default function ProjectDetailPage() {
    const { id } = useParams();

    return <ProjectDetails key={id} id={id} />;
}

function ProjectDetails({ id }) {
    const [state, setState] = useState({
        status: "loading",
        project: null,
    });

    useEffect(() => {
        const controller = new AbortController();

        async function loadProject() {
            try {
                const project = await getProjectById(
                    id,
                    controller.signal
                );

                if (controller.signal.aborted) {
                    return;
                }

                setState({
                    status: project ? "success" : "not-found",
                    project,
                });
            } catch {
                if (!controller.signal.aborted) {
                    setState({
                        status: "error",
                        project: null,
                    });
                }
            }
        }

        loadProject();

        return () => {
            controller.abort();
        };
    }, [id]);

    const { status, project } = state;

    return (
        <section
            aria-labelledby="project-title"
            aria-busy={status === "loading"}
        >
            <Link to="/projecten">← Terug naar projecten</Link>

            <h1 id="project-title">
                {project?.titel ?? "Projectdetails"}
            </h1>

            {status === "loading" && (
                <p role="status">Het project wordt geladen...</p>
            )}

            {status === "not-found" && (
                <p role="status">
                    Project niet gevonden. Het project bestaat niet
                    of is verwijderd.
                </p>
            )}

            {status === "error" && (
                <p role="alert">
                    Het project kon niet worden geladen.
                    Vernieuw de pagina om het opnieuw te proberen.
                </p>
            )}

            {status === "success" && (
                <article className="project-card">
                    <p className="project-category">
                        {project.categorie}
                    </p>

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
                    <ProjectActions project={project} />
                </article>
            )}
        </section>
    );
}