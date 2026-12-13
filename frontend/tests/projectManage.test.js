import { test } from "node:test";
import assert from "node:assert/strict";
import { getProjects, getProjectById, updateProject, deleteProject } from "../src/api/projectsApi.js";
import { projectToFormValues, toProjectInput } from "../src/forms/projectValidation.js";

const project = {
  id: 8, titel: "Portfolio", beschrijving: "Mijn project", categorie: "Web",
  gitHubUrl: "https://github.com/AnsonM03/AnsonM03.github.io", datum: "2026-12-13T00:00:00",
};
const input = toProjectInput(projectToFormValues(project));

test("Wijzigen vult alle bestaande velden in zonder tijdzoneverschuiving", () => {
  const values = projectToFormValues({ ...project, datum: "2026-12-13T00:00:00+14:00" });
  assert.deepEqual(values, { titel: project.titel, beschrijving: project.beschrijving,
    categorie: project.categorie, gitHubUrl: project.gitHubUrl, datum: "2026-12-13" });
});
test("PUT verstuurt het id, JSON en de sessiecookie en accepteert 204", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/projects/8");
    assert.equal(options.method, "PUT");
    assert.equal(options.credentials, "same-origin");
    assert.deepEqual(JSON.parse(options.body), input);
    return new Response(null, { status: 204 });
  });
  assert.equal(await updateProject(8, input), undefined);
});
test("DELETE verstuurt geen onnodige JSON-body en accepteert 204", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/projects/8");
    assert.equal(options.method, "DELETE");
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.body, undefined);
    assert.equal(options.headers, undefined);
    return new Response(null, { status: 204 });
  });
  assert.equal(await deleteProject(8), undefined);
});
test("Een project-id wordt als één URL-segment gecodeerd", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "/api/projects/8%2F9%3Fx%3D1");
    return new Response(null, { status: 204 });
  });
  await deleteProject("8/9?x=1");
});
test("PUT-validatiefouten worden bij de juiste velden geplaatst", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ errors: {
    Titel: ["Titel is verplicht."], GitHubUrl: ["Ongeldige URL."]
  } }, { status: 400 }));
  await assert.rejects(updateProject(8, input), error => {
    assert.equal(error.status, 400);
    assert.deepEqual(error.fieldErrors, { titel: "Titel is verplicht.", gitHubUrl: "Ongeldige URL." });
    return true;
  });
});
for (const [name, action] of [["PUT", () => updateProject(8, input)], ["DELETE", () => deleteProject(8)]]) {
  for (const [status, message] of [[401, "Log opnieuw in"], [403, "geen toestemming"], [404, "bestaat niet meer"]]) {
    test(`${name}: HTTP ${status} blijft herkenbaar voor de interface`, async (t) => {
      t.mock.method(globalThis, "fetch", async () => new Response(null, { status }));
      await assert.rejects(action(), error => error.status === status && error.message.includes(message));
    });
  }
  test(`${name}: bij netwerkproblemen geen automatische herhaling`, async (t) => {
    const mock = t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Network failure"); });
    await assert.rejects(action(), /Controleer eerst het projectenoverzicht/);
    assert.equal(mock.mock.callCount(), 1);
  });
  test(`${name}: een serverfout geeft geen succes`, async (t) => {
    t.mock.method(globalThis, "fetch", async () => new Response("server error", { status: 500 }));
    await assert.rejects(action(), error => error.status === 500);
  });
}


test("Overzicht en details worden opnieuw bij de API opgevraagd", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.cache, "no-store");
    return Response.json(url === "/api/projects" ? [project] : project);
  });
  assert.equal((await getProjects()).length, 1);
  assert.equal((await getProjectById(8)).id, 8);
});
