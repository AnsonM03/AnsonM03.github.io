import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext.js";
import { deleteProject } from "../api/projectsApi.js";
import "../project-form.css";

export default function ProjectActions({ project }) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [issue, setIssue] = useState(null);
  const inProgress = useRef(false);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  async function handleDelete() {
    if (inProgress.current || auth.loading || auth.error || auth.busy || !auth.canManage) return;
    const confirmed = window.confirm(
      `Wil je het project “${project.titel}” definitief verwijderen?`
    );
    if (!confirmed) return;

    inProgress.current = true;
    setDeleting(true);
    setIssue(null);
    try {
      await deleteProject(project.id);
      if (!active.current) return;
      navigate("/projecten", {
        replace: true,
        state: { notice: `Het project “${project.titel}” is verwijderd.` },
      });
    } catch (failure) {
      if (!active.current) return;
      if (failure.status === 404) {
        navigate("/projecten", {
          replace: true,
          state: { notice: "Het project bestaat niet meer en staat niet meer in het overzicht." },
        });
      } else {
        setIssue(failure);
        if (failure.status === 401) auth.retrySession();
      }
    } finally {
      inProgress.current = false;
      if (active.current) setDeleting(false);
    }
  }

  const showActions = !auth.loading && !auth.error && auth.canManage && issue?.status !== 403;
  if (!showActions && !issue && !deleting) return null;

  return (
    <div className="project-actions" aria-busy={deleting}>
      {showActions && (
        <div className="form-actions">
          {!deleting && !auth.busy && (
            <Link to={`/projecten/${project.id}/wijzigen`}>Wijzigen</Link>
          )}
          <button type="button" className="danger-button"
            onClick={handleDelete} disabled={deleting || auth.busy}>
            {deleting ? "Verwijderen..." : "Verwijderen"}
          </button>
        </div>
      )}
      {deleting && <p role="status">Het project wordt verwijderd...</p>}
      {issue && <p role="alert" className="form-error">{issue.message}</p>}
      {issue?.status === 401 && !auth.loading && !auth.user && (
        <Link to="/login">Naar inloggen</Link>
      )}
    </div>
  );
}
