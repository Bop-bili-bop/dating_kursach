import assert from "node:assert/strict";

const baseUrl = process.env.API_URL ?? "http://localhost:3001";
const response = await fetch(`${baseUrl}/docs-json`);
assert.equal(response.status, 200, "OpenAPI JSON must be available");
const document = await response.json();
const publicPaths = {
  "/api/v1/health": ["get"],
  "/api/v1/auth/register": ["post"],
  "/api/v1/auth/login": ["post"],
  "/api/v1/auth/refresh": ["post"],
  "/api/v1/auth/logout": ["post"],
};
const protectedPaths = {
  "/api/v1/profiles/me": ["get", "put"],
  "/api/v1/profiles/me/photo": ["post"],
  "/api/v1/matching/feed": ["get"],
  "/api/v1/matching/sky/me": ["get"],
  "/api/v1/matching/decisions": ["post"],
  "/api/v1/matching/matches": ["get"],
  "/api/v1/matching/details/{otherUserId}": ["get"],
  "/api/v1/chat/conversations": ["get"],
  "/api/v1/chat/messages/{otherUserId}": ["get"],
  "/api/v1/chat/messages": ["post"],
};
for (const [path, methods] of Object.entries({
  ...publicPaths,
  ...protectedPaths,
})) {
  for (const method of methods) {
    const operation = document.paths[path]?.[method];
    assert.ok(operation, `${method.toUpperCase()} ${path} must be documented`);
    if (path in protectedPaths) {
      assert.ok(
        operation.security?.some((security) => "bearer" in security),
        `${path} must require bearer auth`,
      );
    } else {
      assert.ok(!operation.security?.length, `${path} must remain public`);
    }
  }
}
assert.equal(document.components.securitySchemes.bearer.scheme, "bearer");
assert.ok(document.components.schemas.RegisterDto.properties.email);
assert.ok(document.components.schemas.RegisterDto.properties.password);
assert.ok(
  !document.components.schemas.UpsertProfileDto.required.includes("birthTime"),
);
const photo =
  document.paths["/api/v1/profiles/me/photo"].post.requestBody.content[
    "multipart/form-data"
  ].schema;
assert.equal(photo.properties.photo.format, "binary");
assert.ok(photo.required.includes("photo"));
const ui = await fetch(`${baseUrl}/docs`);
assert.equal(ui.status, 200, "Swagger UI must be available");
assert.match(await ui.text(), /swagger-ui/);
console.log(
  "Swagger UI, routes, JWT security, DTO schemas, and multipart upload: OK",
);
