import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const source = await readFile(
  new URL("../apps/web/src/features/matching/lib/swipe.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});
const { swipeDecision } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);
assert.equal(swipeDecision(110, 10, 400), "like");
assert.equal(swipeDecision(-110, 10, 400), "pass");
assert.equal(swipeDecision(99, 0, 400), null);
assert.equal(swipeDecision(100, 0, 400), "like");
assert.equal(swipeDecision(110, 160, 400), null);
assert.equal(swipeDecision(-110, -110, 400), null);
assert.equal(swipeDecision(0, 200, 400), null);
assert.equal(swipeDecision(0, 0, 400), null);
assert.equal(swipeDecision(72, 0, 240), "like");
assert.equal(swipeDecision(120, 0, 900), "like");
console.log(
  "Swipe checks passed: left/right, threshold, vertical scroll, cancelled/short gestures, responsive widths",
);
