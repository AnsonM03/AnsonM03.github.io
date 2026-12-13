export function emptyBlogpost() {
  return { titel: "", inhoud: "", publicatiedatum: "" };
}

export function validateBlogpost(values) {
  const errors = {};
  if (!values.titel.trim()) errors.titel = "Vul een titel in.";
  else if (values.titel.trim().length > 150) errors.titel = "Gebruik maximaal 150 tekens.";

  if (!values.inhoud.trim()) errors.inhoud = "Schrijf de inhoud van je blogbericht.";

  const date = values.publicatiedatum;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!date) {
    errors.publicatiedatum = "Kies de publicatiedatum.";
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.slice(0, 4) === "0000" ||
    Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    errors.publicatiedatum = "Kies een geldige datum tussen het jaar 1 en 9999.";
  }
  return errors;
}

export function toBlogpostInput(values) {
  return {
    titel: values.titel.trim(),
    inhoud: values.inhoud.trim(),
    // De kalenderdatum blijft behouden; er wordt geen tijdzoneconversie gedaan.
    publicatiedatum: `${values.publicatiedatum}T00:00:00`,
  };
}

export function blogpostToFormValues(blogpost) {
  return {
    titel: blogpost.titel,
    inhoud: blogpost.inhoud,
    publicatiedatum: blogpost.publicatiedatum.slice(0, 10),
  };
}
