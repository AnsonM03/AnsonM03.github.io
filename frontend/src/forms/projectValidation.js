export function emptyProject() {
  return { titel: "", beschrijving: "", categorie: "", gitHubUrl: "", datum: "" };
}

export function validateProject(values) {
  const errors = {};
  if (!values.titel.trim()) errors.titel = "Vul een titel in.";
  else if (values.titel.trim().length > 150) errors.titel = "Gebruik maximaal 150 tekens.";

  if (!values.beschrijving.trim()) errors.beschrijving = "Vul een beschrijving in.";

  if (!values.categorie.trim()) errors.categorie = "Vul een categorie in.";
  else if (values.categorie.trim().length > 100) errors.categorie = "Gebruik maximaal 100 tekens.";

  if (!values.gitHubUrl.trim()) {
    errors.gitHubUrl = "Vul een link naar je code in.";
  } else if (values.gitHubUrl.trim().length > 2048) {
    errors.gitHubUrl = "Gebruik een URL van maximaal 2048 tekens.";
  } else {
    try {
      const url = new URL(values.gitHubUrl.trim());
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
    } catch {
      errors.gitHubUrl = "Vul een geldige URL in die begint met https:// of http://.";
    }
  }

  const date = values.datum;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!date) {
    errors.datum = "Kies de datum van je project.";
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.slice(0, 4) === "0000" ||
    Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    errors.datum = "Kies een geldige datum tussen het jaar 1 en 9999.";
  }
  return errors;
}

export function toProjectInput(values) {
  return {
    titel: values.titel.trim(),
    beschrijving: values.beschrijving.trim(),
    categorie: values.categorie.trim(),
    gitHubUrl: values.gitHubUrl.trim(),
    // Behoud de gekozen kalenderdatum; geen omzetting naar een andere tijdzone.
    datum: `${values.datum}T00:00:00`,
  };
}


export function projectToFormValues(project) {
  return {
    titel: project.titel,
    beschrijving: project.beschrijving,
    categorie: project.categorie,
    gitHubUrl: project.gitHubUrl,
    // Neem de opgeslagen kalenderdatum over zonder tijdzoneverschuiving.
    datum: project.datum.slice(0, 10),
  };
}
