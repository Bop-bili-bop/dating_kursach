import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(
  new URL("../apps/api/package.json", import.meta.url),
);
const { Client, types } = require("pg");
// Keep DATE values as YYYY-MM-DD rather than converting birth dates through local time.
types.setTypeParser(1082, (value) => value);
const { ConfigModule } = require("@nestjs/config");
await ConfigModule.forRoot({
  envFilePath: fileURLToPath(new URL("../apps/api/.env", import.meta.url)),
});
const config = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 5_000,
};
assert.ok(process.env.DB_DATABASE, "Configure apps/api/.env first");
const sources = [
  [process.env.LEGACY_AUTH_DATABASE ?? "dating_auth", ["users"]],
  [process.env.LEGACY_USERS_DATABASE ?? "dating_users", ["profiles"]],
  [
    process.env.LEGACY_COMPATIBILITY_DATABASE ?? "dating_compatibility",
    ["decisions", "matches"],
  ],
  [process.env.LEGACY_CHAT_DATABASE ?? "dating_chat", ["messages"]],
];
assert.ok(
  sources.every(([name]) => name !== process.env.DB_DATABASE),
  "Source and target databases must differ",
);
const target = new Client({ ...config, database: process.env.DB_DATABASE });
await target.connect();
let activeSource;
const merge = process.argv.includes("--merge");
try {
  await target.query("BEGIN");
  await target.query("SET LOCAL lock_timeout = '5s'");
  // Prevent registrations/messages from racing with the one-time import.
  await target.query(
    "LOCK TABLE users, profiles, decisions, matches, messages IN ACCESS EXCLUSIVE MODE",
  );
  for (const [, tables] of merge ? [] : sources) {
    for (const table of tables) {
      const { rows } = await target.query(
        `SELECT count(*)::int AS count FROM "${table}"`,
      );
      assert.equal(
        rows[0].count,
        0,
        `Target ${table} is not empty; refusing to overwrite data`,
      );
    }
  }
  const counts = {};
  for (const [database, tables] of sources) {
    activeSource = new Client({ ...config, database });
    await activeSource.connect();
    await activeSource.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    for (const table of tables) {
      const { rows } = await activeSource.query(`SELECT * FROM "${table}"`);
      for (const row of rows) {
        const columns = Object.keys(row);
        const quoted = columns.map(
          (column) => '"' + column.replaceAll('"', '""') + '"',
        );
        const params = columns.map((_, index) => "$" + (index + 1));
        const values = columns.map((column) =>
          column === "interests" ? JSON.stringify(row[column]) : row[column],
        );
        await target.query(
          `INSERT INTO "${table}" (${quoted.join(",")}) VALUES (${params.join(",")})`,
          values,
        );
      }
      counts[table] = rows.length;
    }
    await activeSource.query("COMMIT");
    await activeSource.end();
    activeSource = undefined;
  }
  await target.query("COMMIT");
  console.log(
    "Imported legacy data without changing source databases:",
    counts,
  );
} catch (error) {
  await target.query("ROLLBACK");
  // Do not print database errors containing row values/password hashes.
  console.error(
    error instanceof assert.AssertionError
      ? error.message
      : "Import failed and rolled back. Check connectivity, source schema, and target migrations.",
  );
  process.exitCode = 1;
} finally {
  if (activeSource) await activeSource.end();
  await target.end();
}
