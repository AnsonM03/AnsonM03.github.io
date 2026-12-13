import { test } from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../src/api/projectsApi.js";
import { emptyProject, validateProject, toProjectInput } from "../src/forms/projectValidation.js";

const values = {
  titel: "Portfolio", beschrijving: "Mijn project", categorie: "Webontwikkeling",
  gitHubUrl: "https://github.com/AnsonM03/AnsonM03.github.io", datum: "2026-12-13",
};

test("Leeg formulier geeft fouten voor alle vijf velden", () => {
  assert.deepEqual(Object.keys(validateProject(emptyProject())).sort(),
    ["titel", "beschrijving", "categorie", "gitHubUrl", "datum"].sort());
});
test("Alleen witruimte geldt niet als ingevulde tekst", () => {
  const errors = validateProject({ ...values, titel: "  ", beschrijving: "\n ", categorie: " " });
  assert.ok(errors.titel && errors.beschrijving && errors.categorie);
});
test("Maximale lengtes sluiten aan op de DTO", () => {
  const errors = validateProject({ ...values, titel: "x".repeat(151), categorie: "x".repeat(101), gitHubUrl: "https://example.com/" + "x".repeat(2048) });
  assert.ok(errors.titel && errors.categorie && errors.gitHubUrl);
});
test("Geen javascript-URL of ongeldige link", () => {
  for (const gitHubUrl of ["javascript:alert(1)", "geen-url", "ftp://example.com"]) {
    assert.ok(validateProject({ ...values, gitHubUrl }).gitHubUrl);
  }
});
test("Bestaande kalenderdatums en schrikkeljaren", () => {
  assert.deepEqual(validateProject({ ...values, datum: "2024-02-29" }), {});
  for (const datum of ["2026-02-29", "2026-02-30", "2026-13-01", "0000-01-01", "10000-01-01", "geen-datum"]) {
    assert.ok(validateProject({ ...values, datum }).datum);
  }
  assert.deepEqual(validateProject({ ...values, datum: "0001-01-01" }), {});
});
test("Geldige gegevens behouden de datum en worden getrimd", () => {
  assert.deepEqual(validateProject(values), {});
  const input = toProjectInput({ ...values, titel: "  Portfolio  " });
  assert.equal(input.titel, "Portfolio");
  assert.equal(input.datum, "2026-12-13T00:00:00");
});
test("POST verstuurt JSON met de sessiecookie en geeft het opgeslagen id terug", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/projects");
    assert.equal(options.method, "POST");
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(options.body), toProjectInput(values));
    return Response.json({ id: 8, ...toProjectInput(values) }, { status: 201 });
  });
  assert.equal((await createProject(toProjectInput(values))).id, 8);
});
test("401 meldt dat opnieuw inloggen nodig is", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 401 }));
  await assert.rejects(createProject(toProjectInput(values)), error => error.status === 401 && error.message.includes("Log opnieuw in"));
});
test("403 meldt ontbrekende rechten", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 403 }));
  await assert.rejects(createProject(toProjectInput(values)), error => error.status === 403 && error.message.includes("geen toestemming"));
});
test("DTO-fouten worden gekoppeld aan de juiste invoervelden", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ errors: { Titel: ["Titel is verplicht."], GitHubUrl: ["Ongeldige URL."], "$.datum": ["Ongeldige datum."] } }, { status: 400 }));
  await assert.rejects(createProject(toProjectInput(values)), error => {
    assert.equal(error.status, 400);
    assert.deepEqual(error.fieldErrors, { titel: "Titel is verplicht.", gitHubUrl: "Ongeldige URL.", datum: "Ongeldige datum." });
    return true;
  });
});
test("Verbindingsfout doet geen automatische tweede POST", async (t) => {
  const mocked = t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Network failure"); });
  await assert.rejects(createProject(toProjectInput(values)), /Controleer eerst het projectenoverzicht/);
  assert.equal(mocked.mock.callCount(), 1);
});
test("Ongeldig succesantwoord wordt niet als opgeslagen bevestigd", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ message: "ok" }, { status: 201 }));
  await assert.rejects(createProject(toProjectInput(values)), /geen herkenbaar opgeslagen project/);
});
