import assert from "node:assert/strict";

// Run on a fresh API/staging instance: this deliberately consumes the login limit.
const baseUrl = process.env.API_URL ?? "http://localhost:3001";
const allowedOrigin = process.env.WEB_ORIGIN ?? "http://localhost:3000";
const preflight = (origin) =>
  fetch(`${baseUrl}/api/v1/profiles/me`, {
    method: "OPTIONS",
    headers: { origin, "access-control-request-method": "GET" },
  });
const allowed = await preflight(allowedOrigin);
assert.equal(allowed.headers.get("access-control-allow-origin"), allowedOrigin);
const denied = await preflight("https://untrusted.example");
assert.notEqual(
  denied.headers.get("access-control-allow-origin"),
  "https://untrusted.example",
);
for (let attempt = 0; attempt < 11; attempt++) {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  assert.equal(response.status, attempt < 10 ? 400 : 429);
}
for (let attempt = 0; attempt < 125; attempt++) {
  assert.equal((await fetch(`${baseUrl}/api/v1/health`)).status, 200);
}
console.log(
  "CORS allowlist, login rate limiting, and unthrottled healthcheck: OK",
);
