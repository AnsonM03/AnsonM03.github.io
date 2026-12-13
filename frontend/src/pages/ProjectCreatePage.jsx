import { useState } from "react";
import { Link } from "react-router";
import { createProject } from "../api/projectsApi.js";
import ManageContent from "../components/ManageContent.jsx";
import ProjectForm from "../components/ProjectForm.jsx";

export default function ProjectCreatePage() {
  const [created, setCreated] = useState(null);
  return (
    <ManageContent title="Project toevoegen">
      <section>
        <h1>{created ? "Project toegevoegd" : "Project toevoegen"}</h1>
        {created ? (
          <>
            <p role="status">Het project “{created.titel}” is opgeslagen.</p>
            <div className="form-actions">
              <Link to={`/projecten/${created.id}`}>Bekijk het project</Link>
              <Link to="/projecten">Naar het overzicht</Link>
              <button type="button" onClick={() => setCreated(null)}>
                Nog een project toevoegen
              </button>
            </div>
          </>
        ) : (
          <>
            <p>Vul alle velden in om een project op je portfolio te plaatsen.</p>
            <ProjectForm onSave={createProject} onSaved={setCreated} />
          </>
        )}
      </section>
    </ManageContent>
  );
}
