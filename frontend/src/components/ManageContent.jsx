import { Link } from "react-router";
import { useAuth } from "../auth/AuthContext.js";

export default function ManageContent({ title, backTo = "/projecten", children }) {
  const auth = useAuth();
  if (auth.loading) return <p role="status">Inlogstatus controleren...</p>;

  if (auth.error) return (
    <section>
      <h1>{title}</h1>
      <p>Je inlogstatus is onbekend. Gebruik de knop bovenaan om opnieuw te controleren.</p>
    </section>
  );

  if (!auth.user) return (
    <section>
      <h1>{title}</h1>
      <p role="alert">Je bent niet (meer) ingelogd. Log in met een Editor- of Admin-account.</p>
      <Link to="/login">Naar inloggen</Link>
    </section>
  );

  if (!auth.canManage) return (
    <section>
      <h1>Geen toegang</h1>
      <p role="alert">Je bent ingelogd, maar alleen Editor en Admin mogen deze inhoud beheren.</p>
      <Link to={backTo}>Terug naar het overzicht</Link>
    </section>
  );
  return children;
}
