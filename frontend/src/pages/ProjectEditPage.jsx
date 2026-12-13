import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getProjectById, updateProject } from "../api/projectsApi.js";
import { projectToFormValues } from "../forms/projectValidation.js";
import ManageContent from "../components/ManageContent.jsx";
import ProjectForm from "../components/ProjectForm.jsx";

export default function ProjectEditPage() {
  const { id } = useParams();
  return (
    <ManageContent title="Project wijzigen">
      <ProjectEditor key={id} id={id} />
    </ManageContent>
  );
}

function ProjectEditor({ id }) {
  const [state, setState] = useState({ status: "loading", project: null });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadProject() {
      try {
        const project = await getProjectById(id, controller.signal);
        if (!controller.signal.aborted) {
          setState({ status: project ? "success" : "not-found", project });
        }
      } catch {
        if (!controller.signal.aborted) setState({ status: "error", project: null });
      }
    }
    loadProject();
    return () => controller.abort();
  }, [id]);

  async function saveProject(input) {
    await updateProject(id, input);
  }

  return (
    <section aria-busy={state.status === "loading"}>
      <h1>{saved ? "Project gewijzigd" : "Project wijzigen"}</h1>
      {state.status === "loading" && <p role="status">Het project wordt geladen...</p>}
      {state.status === "not-found" && (
        <p role="status">Project niet gevonden. Het project bestaat niet of is verwijderd.</p>
      )}
      {state.status === "error" && (
        <p role="alert">Het project kon niet worden geladen. Vernieuw de pagina om opnieuw te proberen.</p>
      )}
      {state.status !== "success" && <Link to="/projecten">Terug naar projecten</Link>}
      {state.status === "success" && (saved ? (
        <>
          <p role="status">Je wijzigingen zijn opgeslagen.</p>
          <div className="form-actions">
            <Link to={`/projecten/${id}`}>Bekijk het gewijzigde project</Link>
            <Link to="/projecten">Naar het overzicht</Link>
          </div>
        </>
      ) : (
        <ProjectForm
          initialValues={projectToFormValues(state.project)}
          onSave={saveProject}
          onSaved={() => setSaved(true)}
          cancelTo={`/projecten/${id}`}
        />
      ))}
    </section>
  );
}
