import { test } from "node:test";
import assert from "node:assert/strict";
import { csrfFetch } from "../src/api/csrf.js";

test("Schrijfactie stuurt actueel CSRF-token met JSON en cookies", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, options });
    return url === "/api/auth/csrf"
      ? Response.json({ token: "fresh-token" }) : new Response(null, { status: 204 });
  });
  await csrfFetch("/api/projects/1", {
    method: "PUT", credentials: "same-origin",
    headers: { "Content-Type": "application/json" }, body: "{}",
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.cache, "no-store");
  assert.equal(calls[0].options.credentials, "same-origin");
  assert.equal(calls[1].options.headers["x-csrf-token"], "fresh-token");
  assert.equal(calls[1].options.headers["content-type"], "application/json");
});

test("Ontbrekend CSRF-token voorkomt de schrijfactie", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({}));
  await assert.rejects(csrfFetch("/api/projects", { method: "POST" }), /CSRF-token/);
  assert.equal(mock.mock.callCount(), 1);
});
