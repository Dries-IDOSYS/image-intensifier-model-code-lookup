import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeModelCode } from "../js/normalize-code.js";
import { createTubeIndex, findExactMatches } from "../js/lookup.js";
import { validateTubeData } from "../js/data-loader.js";
import { CSV_COLUMNS } from "../js/fields.js";

test("normalizes spaces, dashes and letter case", () => {
  assert.equal(normalizeModelCode(" ab-12 c\u2013d "), "AB12CD");
});

test("finds all records for one code, in any typed form", () => {
  const records = [
    { manufacturer: "Test", modelCode: "AB-12", specificationVersion: "Older" },
    { manufacturer: "Test", modelCode: "AB12", specificationVersion: "Newer" },
    { manufacturer: "Test", modelCode: "CD34", specificationVersion: "" },
  ];
  const tubeIndex = createTubeIndex(records);
  assert.equal(findExactMatches(tubeIndex, "ab 12").length, 2);
  assert.equal(findExactMatches(tubeIndex, "CD-34").length, 1);
  assert.equal(findExactMatches(tubeIndex, "AB1").length, 0);
  assert.equal(findExactMatches(tubeIndex, " - ").length, 0);
});

test("reports missing and unknown columns and empty required values", () => {
  const columns = [...CSV_COLUMNS.filter((column) => column !== "halo"), "extra"];
  const records = [{ manufacturer: "", modelCode: "AB12" }];
  assert.deepEqual(validateTubeData(columns, records), [
    'Column "halo" is missing.',
    'Column "extra" is not known.',
    'Row 2: "manufacturer" is empty.',
  ]);
});

test("accepts the complete column set", () => {
  assert.deepEqual(validateTubeData([...CSV_COLUMNS], []), []);
});
