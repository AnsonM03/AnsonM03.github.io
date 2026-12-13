import { Link, Route, Routes } from "react-router";
import ProjectsPage from "./pages/ProjectsPage.jsx";
import ProjectDetailPage from "./pages/ProjectDetailPage.jsx";
import ProjectCreatePage from "./pages/ProjectCreatePage.jsx";
import ProjectEditPage from "./pages/ProjectEditPage.jsx";
import BlogPage from "./pages/BlogPage.jsx";
import BlogDetailPage from "./pages/BlogDetailPage.jsx";
import BlogCreatePage from "./pages/BlogCreatePage.jsx";
import BlogEditPage from "./pages/BlogEditPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import Navigation from "./components/Navigation.jsx";

function Page({ title, children }) {
  return (
    <section>
      <h1>{title}</h1>
      {children}
    </section>
  );
}

export default function App() {
  return (
    <>
      <header className="site-header">
        <Link className="brand" to="/">
          Portfolio van Anson
        </Link>

        <Navigation />
      </header>

      <main className="container">
        <Routes>
          <Route
            path="/"
            element={
              <Page title="Welkom op mijn portfolio">
                <p>
                  Ik ben Anson Mok, student Software Engineering.
                  Hier deel ik mijn projecten en mijn leerproces.
                </p>
                <Link to="/projecten">Bekijk mijn projecten</Link>
              </Page>
            }
          />

          <Route path="/projecten" element={<ProjectsPage />} />
          <Route path="/projecten/nieuw" element={<ProjectCreatePage />} />
          <Route path="/projecten/:id/wijzigen" element={<ProjectEditPage />} />

          <Route
            path="/projecten/:id"
            element={<ProjectDetailPage />}
          />

          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/nieuw" element={<BlogCreatePage />} />
          <Route path="/blog/:id/wijzigen" element={<BlogEditPage />} />

          <Route
            path="/blog/:id"
            element={<BlogDetailPage />
            }
          />

          <Route path="/login" element={<AuthPage key="login" mode="login" />} />
          <Route path="/registreren" element={<AuthPage key="register" mode="register" />} />

          <Route
            path="*"
            element={
              <Page title="Pagina niet gevonden">
                <p>De pagina die je zoekt bestaat niet.</p>
                <Link to="/">Terug naar de homepage</Link>
              </Page>
            }
          />
        </Routes>
      </main>

      <footer className="site-footer">
        <p>© {new Date().getFullYear()} Anson Mok</p>
      </footer>
    </>
  );
}