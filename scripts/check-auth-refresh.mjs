import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Exercise the real interceptor with only its network/storage boundaries replaced.
const source = readFileSync(
  new URL("../apps/web/src/shared/api/client.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText;

function setup() {
  const storage = new Map();
  const redirects = [];
  let rejectResponse;
  let finishRefresh;
  let refreshCount = 0;
  const client = Object.assign(
    async (request) => request.headers.Authorization,
    {
      interceptors: {
        request: { use() {} },
        response: {
          use(_success, failure) {
            rejectResponse = failure;
          },
        },
      },
    },
  );
  const exports = {};
  runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === "axios")
        return {
          create: () => client,
          post: () => {
            refreshCount += 1;
            return new Promise((resolve) => {
              finishRefresh = resolve;
            });
          },
        };
      if (name === "@/shared/config/env")
        return { env: { apiUrl: "http://test/api" } };
      throw new Error(`Unexpected dependency: ${name}`);
    },
    window: {
      sessionStorage: {
        getItem: (key) => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
        removeItem: (key) => storage.delete(key),
      },
      location: { pathname: "/chat", assign: (url) => redirects.push(url) },
    },
  });
  exports.saveAuthSession({
    accessToken: "old-access",
    refreshToken: "old-refresh",
  });
  return {
    session: exports,
    redirects,
    count: () => refreshCount,
    request: () =>
      rejectResponse({
        response: { status: 401 },
        config: { url: "/profiles/me", headers: {} },
      }),
    finish: () =>
      finishRefresh({
        data: {
          tokens: { accessToken: "new-access", refreshToken: "new-refresh" },
        },
      }),
  };
}

const concurrent = setup();
const requests = [concurrent.request(), concurrent.request()];
assert.equal(concurrent.count(), 1);
concurrent.finish();
assert.deepEqual(await Promise.all(requests), [
  "Bearer new-access",
  "Bearer new-access",
]);
assert.equal(concurrent.session.getRefreshToken(), "new-refresh");

for (const changeSession of [
  (session) => session.clearAuthSession(),
  (session) =>
    session.saveAuthSession({
      accessToken: "other-access",
      refreshToken: "other-refresh",
    }),
]) {
  const pending = setup();
  const request = pending.request().catch(() => undefined);
  changeSession(pending.session);
  const expected = pending.session.getRefreshToken();
  pending.finish();
  await request;
  assert.equal(pending.session.getRefreshToken(), expected);
  assert.deepEqual(pending.redirects, []);
}
console.log("Auth refresh: single flight and session-change isolation passed.");
