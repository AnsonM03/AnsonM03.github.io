import { test } from "node:test";
import assert from "node:assert/strict";
import { getBlogposts, getBlogpostById, createBlogpost, updateBlogpost, deleteBlogpost } from "../src/api/blogpostsApi.js";
import { emptyBlogpost, validateBlogpost, toBlogpostInput, blogpostToFormValues } from "../src/forms/blogpostValidation.js";

const values = { titel: "Mijn leerproces", inhoud: "Eerste alinea.\n\nTweede alinea.", publicatiedatum: "2026-12-13" };
const input = toBlogpostInput(values);
const blogpost = { id: 8, ...input };

test("Leeg blogformulier geeft fouten bij alle drie de velden", () => {
  assert.deepEqual(Object.keys(validateBlogpost(emptyBlogpost())).sort(), ["titel", "inhoud", "publicatiedatum"].sort());
});
test("Witruimte geldt niet als titel of inhoud", () => {
  const errors = validateBlogpost({ ...values, titel: "  ", inhoud: "\n  " });
  assert.ok(errors.titel && errors.inhoud);
});
test("De titellimiet is 150 tekens", () => {
  assert.deepEqual(validateBlogpost({ ...values, titel: "x".repeat(150) }), {});
  assert.ok(validateBlogpost({ ...values, titel: "x".repeat(151) }).titel);
});
test("Kalenderdatums worden gecontroleerd, ook bij schrikkeljaren", () => {
  for (const publicatiedatum of ["2026-02-29", "2026-02-30", "2026-13-01", "0000-01-01", "10000-01-01", "geen-datum"]) {
    assert.ok(validateBlogpost({ ...values, publicatiedatum }).publicatiedatum);
  }
  for (const publicatiedatum of ["2024-02-29", "0001-01-01", "9999-12-31"]) {
    assert.deepEqual(validateBlogpost({ ...values, publicatiedatum }), {});
  }
});
test("Invoer behoudt alinea's en de gekozen datum", () => {
  assert.equal(input.inhoud, values.inhoud);
  assert.equal(input.publicatiedatum, "2026-12-13T00:00:00");
  assert.equal(toBlogpostInput({ ...values, titel: "  Titel  " }).titel, "Titel");
});
test("Bestaand bericht vult velden in zonder tijdzoneverschuiving", () => {
  assert.deepEqual(blogpostToFormValues({ ...blogpost, publicatiedatum: "2026-12-13T00:00:00+14:00" }), values);
});
test("Overzicht en details gebruiken actuele API-antwoorden", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.cache, "no-store");
    return Response.json(url === "/api/blogposts" ? [blogpost] : blogpost);
  });
  assert.equal((await getBlogposts()).length, 1);
  assert.equal((await getBlogpostById(8)).id, 8);
});
test("Een ontbrekend blogbericht geeft null", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 404 }));
  assert.equal(await getBlogpostById(999), null);
});
test("Een ongeldig overzicht is geen lege succeslijst", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ message: "geen lijst" }));
  await assert.rejects(getBlogposts(), /geen bloglijst/);
});
test("POST verstuurt de drie velden met sessiecookie en geeft het id terug", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/blogposts");
    assert.equal(options.method, "POST");
    assert.equal(options.credentials, "same-origin");
    assert.deepEqual(JSON.parse(options.body), input);
    return Response.json(blogpost, { status: 201 });
  });
  assert.equal((await createBlogpost(input)).id, 8);
});
test("Een onvolledig POST-antwoord wordt niet als opgeslagen bevestigd", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ message: "ok" }, { status: 201 }));
  await assert.rejects(createBlogpost(input), /geen herkenbaar opgeslagen blogbericht/);
});
test("PUT verstuurt de gewijzigde gegevens en accepteert 204", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/blogposts/8");
    assert.equal(options.method, "PUT");
    assert.equal(options.credentials, "same-origin");
    assert.deepEqual(JSON.parse(options.body), input);
    return new Response(null, { status: 204 });
  });
  assert.equal(await updateBlogpost(8, input), undefined);
});
test("DELETE verstuurt geen body en accepteert 204", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/api/blogposts/8");
    assert.equal(options.method, "DELETE");
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.body, undefined);
    assert.equal(options.headers, undefined);
    return new Response(null, { status: 204 });
  });
  assert.equal(await deleteBlogpost(8), undefined);
});
test("Een id blijft één gecodeerd URL-segment", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "/api/blogposts/8%2F9%3Fx%3D1");
    return new Response(null, { status: 204 });
  });
  await deleteBlogpost("8/9?x=1");
});
test("400 koppelt DTO-fouten aan titel, inhoud en publicatiedatum", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ errors: {
    Titel: ["Titel is verplicht."], Inhoud: ["Inhoud is verplicht."], "$.publicatiedatum": ["Ongeldige datum."]
  } }, { status: 400 }));
  await assert.rejects(updateBlogpost(8, input), error => {
    assert.equal(error.status, 400);
    assert.deepEqual(error.fieldErrors, { titel: "Titel is verplicht.", inhoud: "Inhoud is verplicht.", publicatiedatum: "Ongeldige datum." });
    return true;
  });
});
for (const [name, action] of [["POST", () => createBlogpost(input)], ["PUT", () => updateBlogpost(8, input)], ["DELETE", () => deleteBlogpost(8)]]) {
  for (const [status, message] of [[401, "Log opnieuw in"], [403, "geen toestemming"], [404, name === "POST" ? "niet beschikbaar" : "bestaat niet meer"]]) {
    test(`${name}: HTTP ${status} blijft herkenbaar voor de interface`, async (t) => {
      t.mock.method(globalThis, "fetch", async () => new Response(null, { status }));
      await assert.rejects(action(), error => error.status === status && error.message.includes(message));
    });
  }
  test(`${name}: netwerkprobleem veroorzaakt geen automatische herhaling`, async (t) => {
    const mock = t.mock.method(globalThis, "fetch", async () => { throw new TypeError("Network failure"); });
    await assert.rejects(action(), /Controleer eerst het blogoverzicht/);
    assert.equal(mock.mock.callCount(), 1);
  });
  test(`${name}: serverfout geeft geen succes`, async (t) => {
    t.mock.method(globalThis, "fetch", async () => new Response("error", { status: 500 }));
    await assert.rejects(action(), error => error.status === 500);
  });
}
