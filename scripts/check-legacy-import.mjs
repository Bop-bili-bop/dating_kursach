import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const require = createRequire(
  new URL("../apps/api/package.json", import.meta.url),
);
const { Client } = require("pg");
const { DataSource } = require("typeorm");
await require("@nestjs/config").ConfigModule.forRoot({
  envFilePath: fileURLToPath(new URL("../apps/api/.env", import.meta.url)),
});
assert.notEqual(
  process.env.NODE_ENV,
  "production",
  "Run import fixtures locally, not in production",
);
const connection = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 5_000,
};
const migrations = [
  "1720900000000-CreateUsers",
  "1721000000000-CreateProfiles",
  "1721100000000-CreateMatching",
  "1721200000000-CreateMessages",
].map(
  (file) => Object.values(require(`./dist/database/migrations/${file}.js`))[0],
);
const prefix = "astro_import_test_" + randomUUID().replaceAll("-", "");
const names = ["auth", "users", "matching", "chat", "target", "rollback"].map(
  (suffix) => `${prefix}_${suffix}`,
);
const created = [];
const admin = new Client({ ...connection, database: "postgres" });
const query = async (database, sql, values) => {
  const client = new Client({ ...connection, database });
  await client.connect();
  try {
    return await client.query(sql, values);
  } finally {
    await client.end();
  }
};
const runImport = (database, missingChat = false, merge = false) =>
  spawnSync(
    process.execPath,
    [
      fileURLToPath(new URL("./import-legacy-data.mjs", import.meta.url)),
      ...(merge ? ["--merge"] : []),
    ],
    {
      env: {
        ...process.env,
        DB_DATABASE: database,
        LEGACY_AUTH_DATABASE: names[0],
        LEGACY_USERS_DATABASE: names[1],
        LEGACY_COMPATIBILITY_DATABASE: names[2],
        LEGACY_CHAT_DATABASE: missingChat ? `${prefix}_missing` : names[3],
      },
      encoding: "utf8",
      timeout: 20_000,
    },
  );
await admin.connect();
try {
  for (const [index, name] of names.entries()) {
    assert.match(name, /^astro_import_test_[a-f0-9]+_[a-z]+$/);
    await admin.query(`CREATE DATABASE "${name}"`);
    created.push(name);
    const database = new DataSource({
      type: "postgres",
      ...connection,
      username: connection.user,
      database: name,
      migrations: index < 4 ? [migrations[index]] : migrations,
    });
    try {
      await database.initialize();
      await database.runMigrations();
    } finally {
      if (database.isInitialized) await database.destroy();
    }
  }
  const a = randomUUID(),
    b = randomUUID();
  await query(
    names[0],
    'INSERT INTO users (id, email, "passwordHash", "refreshTokenHash") VALUES ($1, $2, $3, $4)',
    [a, "import@test.local", "fixture-password-hash", "fixture-refresh-hash"],
  );
  await query(
    names[1],
    'INSERT INTO profiles ("userId", "displayName", "birthDate", "birthCity", city, interests, "photoUrl") VALUES ($1, $2, $3, $4, $4, $5, $6)',
    [
      a,
      "Import test",
      "2000-02-29",
      "Kyiv",
      JSON.stringify(["music"]),
      "/media/profiles/fixture.png",
    ],
  );
  await query(
    names[2],
    'INSERT INTO decisions ("sourceUserId", "targetUserId", action) VALUES ($1, $2, $3)',
    [a, b, "like"],
  );
  await query(
    names[2],
    'INSERT INTO matches ("userAId", "userBId") VALUES ($1, $2)',
    [a, b],
  );
  await query(
    names[3],
    'INSERT INTO messages ("senderId", "recipientId", text) VALUES ($1, $2, $3)',
    [a, b, "Persist me"],
  );
  assert.equal(runImport(names[4]).status, 0, "Import should succeed");
  const user = (await query(names[4], "SELECT * FROM users")).rows[0];
  assert.equal(user.id, a);
  assert.equal(user.passwordHash, "fixture-password-hash");
  assert.equal(user.refreshTokenHash, "fixture-refresh-hash");
  const profile = (
    await query(names[4], 'SELECT *, "birthDate"::text AS date FROM profiles')
  ).rows[0];
  assert.equal(profile.date, "2000-02-29");
  assert.deepEqual(profile.interests, ["music"]);
  assert.equal(profile.photoUrl, "/media/profiles/fixture.png");
  assert.equal(
    (await query(names[4], "SELECT text FROM messages")).rows[0].text,
    "Persist me",
  );
  assert.equal(
    runImport(names[4]).status,
    1,
    "Repeat import must refuse nonempty target",
  );
  assert.equal(
    (await query(names[4], "SELECT count(*)::int AS n FROM users")).rows[0].n,
    1,
  );
  assert.equal(
    runImport(names[5], true).status,
    1,
    "Missing last source must fail",
  );
  for (const table of [
    "users",
    "profiles",
    "decisions",
    "matches",
    "messages",
  ]) {
    assert.equal(
      (await query(names[5], `SELECT count(*)::int AS n FROM "${table}"`))
        .rows[0].n,
      0,
      "Failed import must roll back earlier tables",
    );
  }
  assert.equal(
    (await query(names[0], "SELECT count(*)::int AS n FROM users")).rows[0].n,
    1,
    "Source must remain unchanged",
  );
  const existingId = randomUUID();
  await query(
    names[5],
    'INSERT INTO users (id, email, "passwordHash") VALUES ($1, $2, $3)',
    [existingId, "existing@test.local", "existing-hash"],
  );
  assert.equal(
    runImport(names[5], false, true).status,
    0,
    "Merge should preserve existing users",
  );
  assert.equal(
    (await query(names[5], "SELECT count(*)::int AS n FROM users")).rows[0].n,
    2,
  );
  assert.equal(
    (
      await query(names[5], 'SELECT "passwordHash" FROM users WHERE id = $1', [
        existingId,
      ])
    ).rows[0].passwordHash,
    "existing-hash",
  );
  assert.equal(
    runImport(names[5], false, true).status,
    1,
    "Merge must refuse conflicting records, never overwrite",
  );
  assert.equal(
    (await query(names[5], "SELECT count(*)::int AS n FROM users")).rows[0].n,
    2,
  );
  console.log(
    "Legacy import: IDs, credentials, birth dates, JSON, photos, messages, refusal, and rollback passed.",
  );
} finally {
  // Only databases created by this test are removed; no user databases are touched.
  for (const name of created.reverse())
    await admin.query(`DROP DATABASE "${name}"`);
  await admin.end();
}
