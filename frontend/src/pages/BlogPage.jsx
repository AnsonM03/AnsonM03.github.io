import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { getBlogposts } from "../api/blogpostsApi.js";
import { useAuth } from "../auth/AuthContext.js";

function BlogPreview({ blogpost }) {
    const preview = blogpost.inhoud.length > 180
        ? `${blogpost.inhoud.slice(0, 180)}…`
        : blogpost.inhoud;

    return (
        <article className="blog-card">
            <h2>
                <Link to={`/blog/${blogpost.id}`}>
                    {blogpost.titel}
                </Link>
            </h2>

            <p>
                <time dateTime={blogpost.publicatiedatum}>
                    {new Date(blogpost.publicatiedatum)
                        .toLocaleDateString("nl-NL")}
                </time>
            </p>

            <p>{preview}</p>
        </article>
    );
}

export default function BlogPage() {
    const auth = useAuth();
    const location = useLocation();
    const [state, setState] = useState({
        status: "loading",
        blogposts: [],
    });

    useEffect(() => {
        const controller = new AbortController();

        async function loadBlogposts() {
            try {
                const blogposts = await getBlogposts(controller.signal);

                if (!controller.signal.aborted) {
                    setState({ status: "success", blogposts });
                }
            } catch {
                if (!controller.signal.aborted) {
                    setState({ status: "error", blogposts: [] });
                }
            }
        }

        loadBlogposts();

        return () => {
            controller.abort();
        };
    }, []);

    const { status, blogposts } = state;

    return (
        <section
            aria-labelledby="blog-title"
            aria-busy={status === "loading"}
        >
            <h1 id="blog-title">Mijn blog</h1>
            {location.state?.notice && <p role="status">{location.state.notice}</p>}
            {!auth.loading && !auth.error && auth.canManage && (
                <p><Link to="/blog/nieuw">Nieuw blogbericht toevoegen</Link></p>
            )}
            <p>Berichten over mijn projecten en mijn leerproces.</p>

            {status === "loading" && (
                <p role="status">Blogberichten worden geladen...</p>
            )}

            {status === "error" && (
                <p role="alert">
                    De blogberichten konden niet worden geladen.
                    Vernieuw de pagina om het opnieuw te proberen.
                </p>
            )}

            {status === "success" && blogposts.length === 0 && (
                <p role="status">
                    Er zijn nog geen blogberichten gepubliceerd.
                </p>
            )}

            {status === "success" && blogposts.length > 0 && (
                <div className="blog-list">
                    {blogposts.map((blogpost) => (
                        <BlogPreview key={blogpost.id} blogpost={blogpost} />
                    ))}
                </div>
            )}
        </section>
    );
}