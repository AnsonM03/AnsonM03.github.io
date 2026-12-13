import { useState } from "react";
import { Link } from "react-router";
import { createBlogpost } from "../api/blogpostsApi.js";
import ManageContent from "../components/ManageContent.jsx";
import BlogForm from "../components/BlogForm.jsx";

export default function BlogCreatePage() {
  const [created, setCreated] = useState(null);
  return (
    <ManageContent title="Blogbericht toevoegen" backTo="/blog">
      <section>
        <h1>{created ? "Blogbericht toegevoegd" : "Blogbericht toevoegen"}</h1>
        {created ? (
          <>
            <p role="status">Het blogbericht “{created.titel}” is opgeslagen.</p>
            <div className="form-actions">
              <Link to={`/blog/${created.id}`}>Bekijk het blogbericht</Link>
              <Link to="/blog">Naar het blogoverzicht</Link>
              <button type="button" onClick={() => setCreated(null)}>
                Nog een blogbericht toevoegen
              </button>
            </div>
          </>
        ) : (
          <>
            <p>Vul alle velden in. Na opslaan is het bericht direct zichtbaar op je blog.</p>
            <BlogForm onSave={createBlogpost} onSaved={setCreated} />
          </>
        )}
      </section>
    </ManageContent>
  );
}
