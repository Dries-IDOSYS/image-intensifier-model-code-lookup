import { test } from "node:test";
import assert from "node:assert/strict";
import { createTubeIndex, findSuggestions } from "../js/lookup.js";
import {
  buildSpecificationRows,
  getVersionLabels,
  groupByManufacturer,
} from "../js/specification-rows.js";

// Test data only. These codes and values are not real tubes.
const testRecords = [
  { manufacturer: "Alpha", modelCode: "TA-10", specificationVersion: "" },
  { manufacturer: "Alpha", modelCode: "TA9", specificationVersion: "" },
  { manufacturer: "Beta", modelCode: "TA100", specificationVersion: "" },
  { manufacturer: "Alpha", modelCode: "TB1", specificationVersion: "" },
  { manufacturer: "Beta", modelCode: "TA 10", specificationVersion: "" },
];

test("suggests codes that start with the typed code, in numeric order", () => {
  const suggestions = findSuggestions(createTubeIndex(testRecords), "ta");
  assert.deepEqual(
    suggestions.map((suggestion) => suggestion.normalizedCode),
    ["TA9", "TA10", "TA100"],
  );
  assert.deepEqual(suggestions[1].manufacturers, ["Alpha", "Beta"]);
});

test("limits the number of suggestions", () => {
  assert.equal(findSuggestions(createTubeIndex(testRecords), "T", 2).length, 2);
});

test("gives no suggestions for an empty code or for one exact match only", () => {
  const tubeIndex = createTubeIndex(testRecords);
  assert.deepEqual(findSuggestions(tubeIndex, " "), []);
  assert.deepEqual(findSuggestions(tubeIndex, "TB-1"), []);
  assert.deepEqual(findSuggestions(tubeIndex, "TX"), []);
});

test("groups records by manufacturer", () => {
  const groups = groupByManufacturer(testRecords);
  assert.deepEqual(
    groups.map((group) => [group.manufacturer, group.tubeRecords.length]),
    [
      ["Alpha", 3],
      ["Beta", 2],
    ],
  );
});

test("names versions, with a number when the name is empty", () => {
  const labels = getVersionLabels([
    { specificationVersion: "Older" },
    { specificationVersion: "" },
  ]);
  assert.deepEqual(labels, ["Older", "Version 2"]);
});

test("splits fields into filled rows and empty fields, and marks differences", () => {
  const { filledRows, emptyFields } = buildSpecificationRows([
    { gain: "Test 1", resolution: "Test 2", halo: "" },
    { gain: "Test 3", resolution: "Test 2", halo: "" },
  ]);
  assert.deepEqual(
    filledRows.map((row) => [row.field.key, row.isDifferent]),
    [
      ["resolution", false],
      ["gain", true],
    ],
  );
  assert.ok(emptyFields.some((field) => field.key === "halo"));
  assert.equal(filledRows.length + emptyFields.length, 12);
});

test("marks a value that is empty in one version as different", () => {
  const { filledRows } = buildSpecificationRows([{ gain: "Test 1" }, { gain: "" }]);
  assert.equal(filledRows[0].isDifferent, true);
});

test("never marks a single record as different", () => {
  const { filledRows } = buildSpecificationRows([{ gain: "Test 1" }]);
  assert.equal(filledRows[0].isDifferent, false);
});

test("shows only sheet values, without the brand and the code explanation values", () => {
  const { filledRows, emptyFields } = buildSpecificationRows([
    { manufacturer: "Test Alpha", family: "Test family", gain: "Test 1" },
  ]);
  assert.deepEqual(
    filledRows.map((row) => [row.field.label, row.values[0]]),
    [["Gain", "Test 1"]],
  );
  assert.ok(!emptyFields.some((field) => ["manufacturer", "family"].includes(field.key)));
});
