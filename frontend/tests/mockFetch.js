export function mockFetch(t, implementation) {
  const request = t.mock.fn(implementation);
  t.mock.method(globalThis, "fetch", (url, options) => {
    if (url === "/api/auth/csrf") return Promise.resolve(Response.json({ token: "test-csrf-token" }));
    return request(url, options);
  });
  return request;
}
