import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const {
  AstrologyService,
  angularDistance,
} = require("../apps/api/dist/modules/matching/astrology.service.js");
const astrology = new AstrologyService();
const profile = (birthDate) => ({ birthDate });
assert.equal(angularDistance(359, 1), 2);
assert.equal(angularDistance(1, 359), 2);
assert.equal(angularDistance(0, 180), 180);
assert.equal(angularDistance(360, 0), 0);
const j2000 = astrology.blueprint(profile("2000-01-01"));
assert.equal(j2000.sun, "Capricorn");
assert.ok(
  j2000.placements[0].longitude > 280 && j2000.placements[0].longitude < 281,
);
assert.equal(j2000.placements.length, 10);
assert.equal(
  j2000.elementBalance.reduce((sum, entry) => sum + entry.count, 0),
  10,
);
assert.match(j2000.precision, /12:00 UTC/);
assert.match(j2000.precision, /Ascendant and houses/);
assert.throws(
  () => astrology.blueprint(profile("2001-02-29")),
  /valid birth date/,
);
assert.throws(
  () => astrology.blueprint(profile("garbage")),
  /valid birth date/,
);
assert.doesNotThrow(() => astrology.blueprint(profile("2000-02-29")));
const sky = astrology.blueprint(profile("1985-08-19"));
assert.equal(sky.matrix.core, 10);
assert.equal(sky.matrix.lifePath, 5);
assert.equal(sky.matrix.nodes.length, 8);
assert.deepEqual(sky, astrology.blueprint(profile("1985-08-19")));
for (const node of [...sky.matrix.nodes, { value: sky.matrix.core }])
  assert.ok(node.value >= 1 && node.value <= 22);
for (const placement of sky.placements)
  assert.ok(placement.longitude >= 0 && placement.longitude < 360);
const target = profile("1996-08-19");
const result = astrology.calculate(profile("1985-08-19"), target);
assert.equal(
  result.overallScore,
  astrology.calculate(target, profile("1985-08-19")).overallScore,
);
assert.equal(
  result.dimensions.reduce((sum, entry) => sum + entry.weight, 0),
  100,
);
assert.equal(result.dimensions.length, 6);
assert.ok(result.overallScore >= 0 && result.overallScore <= 100);
assert.notDeepEqual(
  result.dimensions,
  astrology.calculate(profile("1985-08-19"), profile("2001-08-19")).dimensions,
);
assert.ok(result.aspects.every((aspect) => aspect.orb >= 0 && aspect.orb <= 8));
assert.ok(result.challenges.every((text) => /square|opposition/.test(text)));
const changed = structuredClone(sky);
changed.placements.find((placement) => placement.body === "Pluto").longitude =
  (sky.placements[0].longitude + 120) % 360;
assert.notEqual(
  astrology
    .compare(changed, sky)
    .dimensions.find((entry) => entry.name === "Growth").score,
  astrology
    .compare(sky, sky)
    .dimensions.find((entry) => entry.name === "Growth").score,
);
assert.equal(typeof sky.matrix.theme, "string");
assert.ok(result.pairing.reasons.length >= 1);
assert.equal(result.pairing.matrix.source.core, sky.matrix.core);
assert.equal(
  result.pairing.matrix.target.core,
  astrology.blueprint(target).matrix.core,
);
assert.equal(
  result.pairing.matrix.score,
  result.dimensions.find((entry) => entry.name === "Date numerology").score,
);
const aligned = structuredClone(sky);
aligned.placements.forEach((placement) => {
  placement.longitude = 0;
});
const tense = structuredClone(aligned);
tense.placements.forEach((placement) => {
  placement.longitude = 90;
});
const promising = astrology.compare(aligned, aligned);
const difficult = astrology.compare(aligned, tense);
assert.equal(promising.pairing.title, "You could make a great couple");
assert.equal(difficult.pairing.title, "Different rhythms to understand");
assert.equal(
  difficult.pairing.reasons.length,
  1,
  "No supportive planetary reasons should be invented for all-square geometry",
);
assert.match(difficult.pairing.watchFor, /square/);
assert.equal(promising.pairing.matrix.sharedNodes, 8);
const alteredMatrix = structuredClone(aligned);
alteredMatrix.matrix.core = aligned.matrix.core === 1 ? 2 : 1;
alteredMatrix.matrix.nodes.forEach((node) => {
  node.value = node.value === 1 ? 2 : 1;
});
assert.ok(
  astrology.compare(aligned, alteredMatrix).pairing.matrix.score <
    promising.pairing.matrix.score,
  "Core and node differences must affect the matrix comparison",
);
const start = performance.now();
for (let day = 1; day <= 20; day++)
  astrology.compare(
    sky,
    astrology.blueprint(profile(`1995-08-${String(day).padStart(2, "0")}`)),
  );
console.log(
  `Astrology checks passed: ephemeris, leap dates, matrix, aspects, weights, symmetry, outer planets; 20 profiles in ${Math.round(performance.now() - start)} ms`,
);
