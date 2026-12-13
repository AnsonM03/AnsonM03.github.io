import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { getBlogpostById } from "../api/blogpostsApi.js";
import BlogActions from "../components/BlogActions.jsx";

export default function BlogDetailPage() {
    const { id } = useParams();

    return <BlogDetails key={id} id={id} />;
}

function BlogDetails({ id }) {
    const [state, setState] = useState({
        status: "loading",
        blogpost: null,
    });

    useEffect(() => {
        const controller = new AbortController();

        async function loadBlogpost() {
            try {
                const blogpost = await getBlogpostById(
                    id,
                    controller.signal
                );

                if (controller.signal.aborted) {
                    return;
                }

                setState({
                    status: blogpost ? "success" : "not-found",
                    blogpost,
                });
            } catch {
                if (!controller.signal.aborted) {
                    setState({
                        status: "error",
                        blogpost: null,
                    });
                }
            }
        }

        loadBlogpost();

        return () => {
            controller.abort();
        };
    }, [id]);

    const { status, blogpost } = state;

    return (
        <section
            aria-labelledby="blogpost-title"
            aria-busy={status === "loading"}
        >
            <Link to="/blog">← Terug naar het blogoverzicht</Link>

            <h1 id="blogpost-title">
                {blogpost?.titel ?? "Blogbericht"}
            </h1>

            {status === "loading" && (
                <p role="status">Het blogbericht wordt geladen...</p>
            )}

            {status === "not-found" && (
                <p role="status">
                    Blogbericht niet gevonden. Het bericht bestaat niet
                    of is verwijderd.
                </p>
            )}

            {status === "error" && (
                <p role="alert">
                    Het blogbericht kon niet worden geladen.
                    Vernieuw de pagina om het opnieuw te proberen.
                </p>
            )}

            {status === "success" && (
                <article className="blog-card">
                    <p>
                        Gepubliceerd op{" "}
                        <time dateTime={blogpost.publicatiedatum}>
                            {new Date(blogpost.publicatiedatum)
                                .toLocaleDateString("nl-NL")}
                        </time>
                    </p>

                    <p className="blog-content">{blogpost.inhoud}</p>
                    <BlogActions blogpost={blogpost} />
                </article>
            )}
        </section>
    );
}