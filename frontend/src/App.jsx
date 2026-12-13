import { Link, NavLink, Route, Routes } from "react-router";
import ProjectsPage from "./pages/ProjectsPage.jsx";
import ProjectDetailPage from "./pages/ProjectDetailPage.jsx";
import BlogPage from "./pages/BlogPage.jsx";
import BlogDetailPage from "./pages/BlogDetailPage.jsx";

function Navigation() {
  return (
    <nav aria-label="Hoofdnavigatie">
      <ul className="navigation">
        <li>
          <NavLink to="/" end>Home</NavLink>
        </li>
        <li>
          <NavLink to="/projecten">Projecten</NavLink>
        </li>
        <li>
          <NavLink to="/blog">Blog</NavLink>
        </li>
        <li>
          <NavLink to="/login">Inloggen</NavLink>
        </li>
        <li>
          <NavLink to="/registreren">Registreren</NavLink>
        </li>
      </ul>
    </nav>
  );
}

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

          <Route
            path="/projecten/:id"
            element={<ProjectDetailPage />}
          />

          <Route path="/blog" element={<BlogPage />} />

          <Route
            path="/blog/:id"
            element={<BlogDetailPage />
            }
          />

          <Route
            path="/login"
            element={
              <Page title="Inloggen">
                <p>Hier komt het inlogformulier.</p>
              </Page>
            }
          />

          <Route
            path="/registreren"
            element={
              <Page title="Registreren">
                <p>Hier komt het registratieformulier.</p>
              </Page>
            }
          />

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