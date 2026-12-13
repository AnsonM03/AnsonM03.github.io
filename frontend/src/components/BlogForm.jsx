import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/AuthContext.js";
import { emptyBlogpost, toBlogpostInput, validateBlogpost } from "../forms/blogpostValidation.js";
import "../blog-form.css";

const fields = [
  { name: "titel", label: "Titel", type: "text", maxLength: 150 },
  { name: "inhoud", label: "Inhoud", type: "textarea" },
  { name: "publicatiedatum", label: "Publicatiedatum", type: "date" },
];

export default function BlogForm({ initialValues, onSave, onSaved, cancelTo = "/blog" }) {
  const auth = useAuth();
  const [values, setValues] = useState(() => initialValues ? { ...initialValues } : emptyBlogpost());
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

    const errors = validateBlogpost(values);
    setFieldErrors(errors);
    setIssue(null);
    if (Object.keys(errors).length > 0) return;

    inProgress.current = true;
    setSaving(true);
    try {
      const result = await onSave(toBlogpostInput(values));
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
      <Link to="/blog">Terug naar het overzicht</Link>
    </div>
  );

  return (
    <form ref={formRef} className="auth-form blog-form" onSubmit={handleSubmit} noValidate aria-busy={saving}>
      {fields.map((field) => {
        const props = {
          id: `blogpost-${field.name}`,
          name: field.name,
          value: values[field.name],
          onChange: handleChange,
          required: true,
          maxLength: field.maxLength,
          disabled: saving || auth.busy,
          "aria-invalid": Boolean(fieldErrors[field.name]),
          "aria-describedby": fieldErrors[field.name] ? `blogpost-${field.name}-error` : undefined,
        };
        return (
          <div className="form-field" key={field.name}>
            <label htmlFor={props.id}>{field.label}</label>
            {field.type === "textarea"
              ? <textarea {...props} rows={10} />
              : <input {...props} type={field.type}
                  min={field.type === "date" ? "0001-01-01" : undefined}
                  max={field.type === "date" ? "9999-12-31" : undefined} />}
            {fieldErrors[field.name] && (
              <p id={`blogpost-${field.name}-error`} className="form-error">
                {fieldErrors[field.name]}
              </p>
            )}
          </div>
        );
      })}

      {issue && <p role="alert" className="form-error">{issue.message}</p>}
      {saving && <p role="status">Het blogbericht wordt opgeslagen...</p>}
      <div className="form-actions">
        <button type="submit" disabled={saving || auth.busy}>
          {saving ? "Opslaan..." : "Blogbericht opslaan"}
        </button>
        <Link to={cancelTo}>Annuleren</Link>
      </div>
    </form>
  );
}
