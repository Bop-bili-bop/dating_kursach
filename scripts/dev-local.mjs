import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { connect } from "node:net";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const requiredEnvFiles = ["apps/api/.env", "apps/web/.env.local"];
const children = new Set();
let shuttingDown = false;

function portIsOpen(port, timeout = 500) {
  return new Promise((resolvePort) => {
    const socket = connect({ host: "localhost", port });
    const finish = (open) => {
      socket.destroy();
      resolvePort(open);
    };
    socket.setTimeout(timeout);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

async function waitForPort(name, port, timeout = 60_000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (shuttingDown) throw new Error("Startup cancelled");
    if (await portIsOpen(port)) {
      console.log(`✓ ${name} ready on localhost:${port}`);
      return;
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 350));
  }
  throw new Error(`${name} did not become ready on localhost:${port}`);
}

function run(command, args, options = {}) {
  if (shuttingDown) throw new Error("Startup cancelled");
  const child = spawn(command, args, {
    cwd: options.cwd ?? root,
    env: process.env,
    stdio: "inherit",
    detached: process.platform !== "win32",
  });
  children.add(child);
  child.once("exit", (code, signal) => {
    if (!shuttingDown && options.persistent) {
      console.error(
        `${options.name} stopped unexpectedly (${signal ?? `exit ${code}`}).`,
      );
      void shutdown(1);
    }
    children.delete(child);
  });
  return new Promise((resolveRun, reject) => {
    child.once("error", (error) => {
      children.delete(child);
      reject(error);
      if (options.persistent) shutdown(1);
    });
    child.once("exit", (code) => {
      if (code === 0) resolveRun();
      else reject(new Error(`${command} exited with code ${code}`));
    });
    if (options.persistent) child.once("spawn", () => resolveRun(child));
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log("\nStopping AstroDate services…");
  for (const child of children) {
    try {
      if (process.platform === "win32") child.kill("SIGTERM");
      else process.kill(-child.pid, "SIGTERM");
    } catch {
      // The child may already have exited.
    }
  }
  setTimeout(() => {
    for (const child of children) {
      try {
        if (process.platform === "win32") child.kill("SIGKILL");
        else process.kill(-child.pid, "SIGKILL");
      } catch {
        // Already stopped.
      }
    }
    process.exit(exitCode);
  }, 5_000);
}

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());

const missingEnv = requiredEnvFiles.filter(
  (file) => !existsSync(resolve(root, file)),
);
if (missingEnv.length) {
  console.error(
    `Missing local configuration: ${missingEnv.join(", ")}\nRun pnpm setup:local once, then pnpm dev:full.`,
  );
  process.exit(1);
}

const occupied = [];
for (const port of [3000, 3001]) {
  if (await portIsOpen(port)) occupied.push(port);
}
if (occupied.length) {
  console.error(
    `Ports already in use: ${occupied.join(", ")}. Stop the previous dev stack with Ctrl+C, then retry.`,
  );
  process.exit(1);
}

try {
  console.log("Starting PostgreSQL…");
  await run("docker", ["compose", "up", "-d", "--wait", "postgres"]);
  await run("docker", ["compose", "run", "--rm", "postgres-init"]);
  await waitForPort("postgres", 5432, 30_000);

  const backends = [["api", 3001]];
  for (const [name] of backends) {
    await run(
      resolve(root, `apps/${name}/node_modules/.bin/nest`),
      ["start", "--watch"],
      {
        cwd: resolve(root, `apps/${name}`),
        name,
        persistent: true,
      },
    );
  }
  await Promise.all(backends.map(([name, port]) => waitForPort(name, port)));

  await run(
    resolve(root, "apps/web/node_modules/.bin/next"),
    ["dev", "--webpack", "--port", "3000"],
    {
      cwd: resolve(root, "apps/web"),
      name: "web",
      persistent: true,
    },
  );
  await waitForPort("web", 3000);
  console.log(
    "\nAstroDate is ready: http://localhost:3000\nPress Ctrl+C to stop the app services.",
  );
  await new Promise(() => {});
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  shutdown(1);
}
