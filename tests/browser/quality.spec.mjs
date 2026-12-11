import { test } from "@playwright/test";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const run = promisify(execFile);
async function command(info, directory, program, args, env = {}) {
  const log = ["$ " + [program, ...args].join(" ")];
  try {
    const result = await run(program, args, {
      cwd: resolve(root, directory),
      env: { ...process.env, ...env },
      timeout: 120_000,
    });
    log.push(result.stdout, result.stderr, "Exit code: 0");
  } catch (error) {
    log.push(error.stdout, error.stderr, "Exit code: " + error.code);
    throw error;
  } finally {
    const text = log.filter(Boolean).join("\n");
    console.log(text);
    await info.attach("Вивід команди", {
      body: text,
      contentType: "text/plain",
    });
  }
}
test.setTimeout(150_000);
for (const [pkg, commands] of Object.entries({
  api: [
    ["ESLint", "eslint", "src/**/*.ts"],
    ["TypeScript", "tsc", "--noEmit"],
    ["Збірка NestJS", "nest", "build"],
  ],
  web: [
    ["ESLint", "eslint", "--max-warnings", "0"],
    ["TypeScript", "tsc", "--noEmit"],
    ["Збірка Next.js", "next", "build", "--webpack"],
  ],
})) {
  for (const [label, bin, ...args] of commands) {
    test(pkg + " · " + label, async ({}, info) => {
      if (pkg === "web" && bin === "tsc")
        await command(info, "apps/web", "./node_modules/.bin/next", [
          "typegen",
        ]);
      await command(info, "apps/" + pkg, "./node_modules/.bin/" + bin, args);
    });
  }
}
for (const name of [
  "ui-forms",
  "locale",
  "auth-refresh",
  "astrology",
  "profile-photo",
  "swipe",
  "swagger",
  "legacy-import",
]) {
  test("Тест проєкту · " + name, async ({}, info) => {
    await command(info, ".", process.execPath, [
      "scripts/check-" + name + ".mjs",
    ]);
  });
}
test("API · реєстрація, матч і Socket.IO", async ({}, info) => {
  await command(info, ".", process.execPath, ["scripts/smoke-full-flow.mjs"]);
});
test("API · політика CORS та обмеження частоти входу", async ({}, info) => {
  await command(
    info,
    ".",
    process.execPath,
    ["scripts/check-api-security.mjs"],
    {
      API_URL:
        process.env.E2E_FRESH_API_URL ||
        process.env.API_URL ||
        "http://localhost:3001",
    },
  );
});
