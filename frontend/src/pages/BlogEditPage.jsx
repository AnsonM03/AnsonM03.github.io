import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getBlogpostById, updateBlogpost } from "../api/blogpostsApi.js";
import { blogpostToFormValues } from "../forms/blogpostValidation.js";
import ManageContent from "../components/ManageContent.jsx";
import BlogForm from "../components/BlogForm.jsx";

export default function BlogEditPage() {
  const { id } = useParams();
  return (
    <ManageContent title="Blogbericht wijzigen" backTo="/blog">
      <BlogEditor key={id} id={id} />
    </ManageContent>
  );
}

function BlogEditor({ id }) {
  const [state, setState] = useState({ status: "loading", blogpost: null });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadBlogpost() {
      try {
        const blogpost = await getBlogpostById(id, controller.signal);
        if (!controller.signal.aborted) {
          setState({ status: blogpost ? "success" : "not-found", blogpost });
        }
      } catch {
        if (!controller.signal.aborted) setState({ status: "error", blogpost: null });
      }
    }
    loadBlogpost();
    return () => controller.abort();
  }, [id]);

  async function saveBlogpost(input) {
    await updateBlogpost(id, input);
  }

  return (
    <section aria-busy={state.status === "loading"}>
      <h1>{saved ? "Blogbericht gewijzigd" : "Blogbericht wijzigen"}</h1>
      {state.status === "loading" && <p role="status">Het blogbericht wordt geladen...</p>}
      {state.status === "not-found" && (
        <p role="status">Blogbericht niet gevonden. Het bericht bestaat niet of is verwijderd.</p>
      )}
      {state.status === "error" && (
        <p role="alert">Het blogbericht kon niet worden geladen. Vernieuw de pagina om opnieuw te proberen.</p>
      )}
      {state.status !== "success" && <Link to="/blog">Terug naar het blogoverzicht</Link>}
      {state.status === "success" && (saved ? (
        <>
          <p role="status">Je wijzigingen zijn opgeslagen.</p>
          <div className="form-actions">
            <Link to={`/blog/${id}`}>Bekijk het gewijzigde blogbericht</Link>
            <Link to="/blog">Naar het blogoverzicht</Link>
          </div>
        </>
      ) : (
        <BlogForm
          initialValues={blogpostToFormValues(state.blogpost)}
          onSave={saveBlogpost}
          onSaved={() => setSaved(true)}
          cancelTo={`/blog/${id}`}
        />
      ))}
    </section>
  );
}
