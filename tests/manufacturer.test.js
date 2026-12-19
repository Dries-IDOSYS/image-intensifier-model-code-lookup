import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareTubeRecords } from "../js/data-loader.js";
import { formatManufacturers, splitManufacturers } from "../js/manufacturer.js";

// Test data only. These names and codes are not real tubes.

test("splits the manufacturers of one tube at the slash", () => {
  assert.deepEqual(splitManufacturers("Alpha/Beta"), ["Alpha", "Beta"]);
  assert.deepEqual(splitManufacturers(" Alpha / Beta "), ["Alpha", "Beta"]);
  assert.deepEqual(splitManufacturers("Alpha-Beta"), ["Alpha-Beta"]);
  assert.deepEqual(splitManufacturers(""), []);
  assert.deepEqual(splitManufacturers(undefined), []);
});

test("shows the manufacturers of one tube with spaces around the slash", () => {
  assert.equal(formatManufacturers("Alpha/Beta"), "Alpha / Beta");
  assert.equal(formatManufacturers("Alpha /Beta"), "Alpha / Beta");
  assert.equal(formatManufacturers("Alpha"), "Alpha");
});

test("prepares the manufacturer value of each record for the page", () => {
  const records = [
    { manufacturer: "Alpha/Beta", modelCode: "TA1" },
    { manufacturer: "Alpha", modelCode: "TA2" },
  ];
  assert.deepEqual(prepareTubeRecords(records), [
    { manufacturer: "Alpha / Beta", modelCode: "TA1" },
    { manufacturer: "Alpha", modelCode: "TA2" },
  ]);
  assert.equal(records[0].manufacturer, "Alpha/Beta");
});
