import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const webRequire = createRequire(
  new URL("../apps/web/package.json", import.meta.url),
);
function load(file) {
  const exports = {};
  const code = ts.transpileModule(
    readFileSync(new URL(file, import.meta.url), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  runInNewContext(code, { exports, require: webRequire });
  return exports;
}
const { isAdultBirthDate, parseInterests, profileInputSchema } = load(
  "../apps/web/src/features/profile/lib/profile-validation.ts",
);
const now = new Date("2026-12-09T12:00:00Z");
assert.equal(isAdultBirthDate("2008-12-09", now), true);
assert.equal(isAdultBirthDate("2008-12-10", now), false);
assert.equal(isAdultBirthDate("1926-12-09", now), true);
assert.equal(isAdultBirthDate("1926-12-08", now), false);
assert.equal(isAdultBirthDate("2001-02-29", now), false);
assert.equal(isAdultBirthDate("2000-02-29", now), true);
assert.equal(isAdultBirthDate("", now), false);
assert.equal(
  JSON.stringify(parseInterests("Board games, Coffee, , Board games")),
  JSON.stringify(["Board games", "Coffee"]),
);
const valid = {
  displayName: "  Alex  ",
  city: "Kyiv",
  bio: "",
  birthDate: "1998-08-15",
  birthTime: "",
  birthCity: "Kyiv",
  gender: "unspecified",
  interestedIn: "everyone",
  relationshipGoal: "friends",
  interests: ["Board games"],
  minCompatibility: 0,
};
assert.equal(profileInputSchema.parse(valid).displayName, "Alex");
for (const invalid of [
  { birthDate: "" },
  { displayName: " " },
  { city: "" },
  { birthCity: "" },
  { birthTime: "25:10" },
  { interests: Array(13).fill("Music") },
  { interests: ["x".repeat(51)] },
  { bio: "x".repeat(1201) },
  { minCompatibility: 101 },
  { minCompatibility: NaN },
  { gender: "invalid" },
]) {
  assert.equal(
    profileInputSchema.safeParse({ ...valid, ...invalid }).success,
    false,
    JSON.stringify(invalid),
  );
}
const { clearSentDraft } = load("../apps/web/src/features/chat/lib/drafts.ts");
const drafts = { alex: " Hello ", mira: "Private draft for Mira" };
const afterSend = clearSentDraft(drafts, "alex", "Hello");
assert.equal(afterSend.alex, "");
assert.equal(afterSend.mira, drafts.mira);
assert.equal(drafts.alex, " Hello ", "Draft state must not be mutated");
assert.equal(
  clearSentDraft({ alex: "New text" }, "alex", "Old text").alex,
  "New text",
);
console.log(
  "UI forms: age boundaries, invalid dates, field limits, multi-word interests, and recipient-safe drafts passed.",
);
