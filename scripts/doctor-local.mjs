import { connect } from "node:net";

const services = [
  ["web", 3000],
  ["api", 3001],
  ["postgres", 5432],
];

function checkPort(port, timeout = 1_000) {
  return new Promise((resolve) => {
    const socket = connect({ host: "localhost", port });
    const finish = (available) => {
      socket.destroy();
      resolve(available);
    };
    socket.setTimeout(timeout);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

async function checkHttp(name, url, timeout = 2_000) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
    const ok = response.ok;
    console.log(`${ok ? "✓" : "✗"} ${name}: HTTP ${response.status} ${url}`);
    return ok;
  } catch (error) {
    console.log(
      `✗ ${name}: ${error instanceof Error ? error.message : "unreachable"}`,
    );
    return false;
  }
}

let healthy = true;
for (const [name, port] of services) {
  const available = await checkPort(port);
  healthy &&= available;
  console.log(`${available ? "✓" : "✗"} ${name.padEnd(13)} localhost:${port}`);
}

const apiHealthy = await checkHttp(
  "API health",
  "http://localhost:3001/api/v1/health",
);
const webHealthy = await checkHttp("web", "http://localhost:3000", 15_000);
healthy = healthy && apiHealthy && webHealthy;

if (!healthy) {
  console.error(
    "\nLocal stack is incomplete. Stop the current terminal with Ctrl+C, then run: pnpm dev:full",
  );
  process.exitCode = 1;
} else {
  console.log("\nAstroDate local stack is healthy.");
}
