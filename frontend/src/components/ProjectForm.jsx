import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/AuthContext.js";
import { emptyProject, toProjectInput, validateProject } from "../forms/projectValidation.js";
import "../project-form.css";

const fields = [
  { name: "titel", label: "Titel", type: "text", maxLength: 150 },
  { name: "beschrijving", label: "Beschrijving", type: "textarea" },
  { name: "categorie", label: "Categorie", type: "text", maxLength: 100 },
  { name: "gitHubUrl", label: "Link naar je code", type: "url", maxLength: 2048 },
  { name: "datum", label: "Datum van het project", type: "date" },
];

export default function ProjectForm({ initialValues, onSave, onSaved, cancelTo = "/projecten" }) {
  const auth = useAuth();
  const [values, setValues] = useState(() => initialValues ? { ...initialValues } : emptyProject());
  const [fieldErrors, setFieldErrors] = useState({});
  const [issue, setIssue] = useState(null);
  const [saving, setSaving] = useState(false);
  const inProgress = useRef(false);
  const formRef = useRef(null);

  useEffect(() => {
    if (!saving && Object.keys(fieldErrors).length > 0) {
      formRef.current?.elements.namedItem(Object.keys(fieldErrors)[0])?.focus();
    }
  }, [fieldErrors, saving]);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (inProgress.current || auth.loading || auth.error || auth.busy || !auth.canManage) return;

    const errors = validateProject(values);
    setFieldErrors(errors);
    setIssue(null);
    if (Object.keys(errors).length > 0) return;

    inProgress.current = true;
    setSaving(true);
    try {
      const result = await onSave(toProjectInput(values));
      onSaved(result);
    } catch (failure) {
      setFieldErrors(failure.fieldErrors ?? {});
      setIssue(failure);
      if (failure.status === 401) auth.retrySession();
    } finally {
      inProgress.current = false;
      setSaving(false);
    }
  }

  if (issue?.status === 403 || issue?.status === 404) return (
    <div>
      <p role="alert" className="form-error">{issue.message}</p>
      <Link to="/projecten">Terug naar het overzicht</Link>
    </div>
  );

  return (
    <form ref={formRef} className="auth-form project-form" onSubmit={handleSubmit} noValidate aria-busy={saving}>
      {fields.map((field) => {
        const props = {
          id: `project-${field.name}`,
          name: field.name,
          value: values[field.name],
          onChange: handleChange,
          required: true,
          maxLength: field.maxLength,
          disabled: saving || auth.busy,
          "aria-invalid": Boolean(fieldErrors[field.name]),
          "aria-describedby": fieldErrors[field.name] ? `project-${field.name}-error` : undefined,
        };
        return (
          <div className="form-field" key={field.name}>
            <label htmlFor={props.id}>{field.label}</label>
            {field.type === "textarea"
              ? <textarea {...props} rows={6} />
              : <input {...props} type={field.type}
                  min={field.type === "date" ? "0001-01-01" : undefined}
                  max={field.type === "date" ? "9999-12-31" : undefined} />}
            {fieldErrors[field.name] && (
              <p id={`project-${field.name}-error`} className="form-error">
                {fieldErrors[field.name]}
              </p>
            )}
          </div>
        );
      })}

      {issue && <p role="alert" className="form-error">{issue.message}</p>}
      {saving && <p role="status">Het project wordt opgeslagen...</p>}
      <div className="form-actions">
        <button type="submit" disabled={saving || auth.busy}>
          {saving ? "Opslaan..." : "Project opslaan"}
        </button>
        <Link to={cancelTo}>Annuleren</Link>
      </div>
    </form>
  );
}
