import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const parse = (path) =>
  existsSync(path)
    ? Object.fromEntries(
        readFileSync(path, "utf8")
          .split(/\r?\n/)
          .filter(Boolean)
          .map((line) => {
            const index = line.indexOf("=");
            return [line.slice(0, index), line.slice(index + 1)];
          }),
      )
    : {};
const apiEnv = parse(resolve(root, "apps/api/.env"));
const existing = Object.keys(apiEnv).length
  ? apiEnv
  : parse(resolve(root, "apps/gateway/.env"));
const accessSecret =
  existing.JWT_ACCESS_SECRET || randomBytes(48).toString("base64url");
const refreshSecret =
  existing.JWT_REFRESH_SECRET || randomBytes(48).toString("base64url");
const serialize = (values) =>
  Object.entries(values)
    .map(([key, value]) => key + "=" + value)
    .join("\n") + "\n";
const write = (relative, values) =>
  writeFileSync(resolve(root, relative), serialize(values), { mode: 0o600 });
const legacyPhotos = resolve(root, "apps/gateway/storage/profile-photos");
write("apps/api/.env", {
  PORT: "3001",
  NODE_ENV: "development",
  DB_HOST: "localhost",
  DB_PORT: "5432",
  DB_USERNAME: "postgres",
  DB_PASSWORD: "postgres",
  DB_DATABASE: "dating_app",
  JWT_ACCESS_SECRET: accessSecret,
  JWT_REFRESH_SECRET: refreshSecret,
  WEB_ORIGIN: "http://localhost:3000",
  TRUST_PROXY_HOPS: "0",
  ...(existing.PROFILE_PHOTOS_DIR
    ? { PROFILE_PHOTOS_DIR: existing.PROFILE_PHOTOS_DIR }
    : existsSync(legacyPhotos)
      ? { PROFILE_PHOTOS_DIR: legacyPhotos }
      : {}),
});
write("apps/web/.env.local", {
  NEXT_PUBLIC_API_URL: "http://localhost:3001/api/v1",
  NEXT_PUBLIC_CHAT_URL: "http://localhost:3001/chat",
});
console.log(
  "API and web environments are ready. Existing JWT secrets and legacy photos are preserved; no secrets were printed.",
);
