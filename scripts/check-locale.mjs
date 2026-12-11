import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const compile = (file) =>
  ts.transpileModule(readFileSync(new URL(file, import.meta.url), "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
const dictionary = { exports: {} };
runInNewContext(compile("../apps/web/src/shared/i18n/messages.ts"), {
  exports: dictionary.exports,
});
const storage = new Map();
let blocked = false;
const context = {
  exports: {},
  Event: class {
    constructor(type) {
      this.type = type;
    }
  },
  localStorage: {
    getItem: (key) => {
      if (blocked) throw Error("blocked");
      return storage.get(key) ?? null;
    },
    setItem: (key, value) => {
      if (blocked) throw Error("blocked");
      storage.set(key, value);
    },
  },
  window: {
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
  },
  require: (name) => {
    if (name === "./messages") return dictionary.exports;
    if (name === "react/jsx-runtime") return {};
    if (name === "react")
      return {
        useEffect() {},
        useSyncExternalStore: (_subscribe, snapshot) => snapshot(),
      };
    throw Error(`Unexpected import ${name}`);
  },
};
runInNewContext(compile("../apps/web/src/shared/i18n/locale.tsx"), context);
const { useLocale, translate } = context.exports;
assert.equal(useLocale().locale, "uk");
assert.equal(translate("Discover", "uk"), "Знайомства");
assert.equal(translate("Discover", "en"), "Discover");
assert.equal(translate("User-written bio", "uk"), "User-written bio");
useLocale().setLocale("en");
assert.equal(storage.get("astrodate-language"), "en");
assert.equal(useLocale().locale, "en");
storage.set("astrodate-language", "uk");
assert.equal(useLocale().locale, "uk");
blocked = true;
assert.doesNotThrow(() => useLocale().setLocale("en"));
assert.equal(useLocale().locale, "en");
console.log(
  "Locale: UK/EN, persistence, user content, cross-tab snapshot, and blocked storage passed.",
);
