import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

// Exercise the same validator used by both the picker and native file drops.
const source = await readFile(
  new URL(
    "../apps/web/src/features/profile/lib/photo-validation.ts",
    import.meta.url,
  ),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});
const { validateProfilePhoto, acceptedPhotoTypes, maxPhotoSize } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);
for (const type of acceptedPhotoTypes) {
  assert.equal(validateProfilePhoto([{ type, size: 1 }]), null);
  assert.equal(validateProfilePhoto([{ type, size: maxPhotoSize }]), null);
}
const photo = { type: "image/jpeg", size: 1024 };
assert.match(validateProfilePhoto([]), /one photo/);
assert.match(validateProfilePhoto([photo, photo]), /one photo/);
assert.match(
  validateProfilePhoto([{ ...photo, type: "image/svg+xml" }]),
  /JPG, PNG, or WebP/,
);
assert.match(
  validateProfilePhoto([{ ...photo, type: "text/plain" }]),
  /JPG, PNG, or WebP/,
);
assert.match(validateProfilePhoto([{ ...photo, size: 0 }]), /empty/);
assert.match(
  validateProfilePhoto([{ ...photo, size: maxPhotoSize + 1 }]),
  /5 MB/,
);
console.log(
  "Photo validation passed: supported formats, size boundaries, empty and multiple files",
);
