import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDataUpdated } from "../js/data-loader.js";
import { sortTubeRecords } from "../js/tube-list.js";

test("formats a valid ISO date", () => {
  assert.equal(formatDataUpdated("2026-12-16"), "Data updated 16 Dec 2026.");
});

test("returns empty text for an empty or invalid date", () => {
  assert.equal(formatDataUpdated(""), "");
  assert.equal(formatDataUpdated(undefined), "");
  assert.equal(formatDataUpdated("16-12-2026"), "");
  assert.equal(formatDataUpdated("2026-02-30"), "");
});

test("sorts by manufacturer, then model code in numeric order, then version", () => {
  const records = [
    { manufacturer: "Beta", modelCode: "A10", specificationVersion: "" },
    { manufacturer: "alpha", modelCode: "A9", specificationVersion: "Newer" },
    { manufacturer: "Alpha", modelCode: "A10", specificationVersion: "" },
    { manufacturer: "Alpha", modelCode: "A9", specificationVersion: "Older" },
  ];
  const sortedCodes = sortTubeRecords(records).map((record) =>
    `${record.manufacturer} ${record.modelCode} ${record.specificationVersion}`.trim(),
  );
  assert.deepEqual(sortedCodes, ["alpha A9 Newer", "Alpha A9 Older", "Alpha A10", "Beta A10"]);
  assert.equal(records[0].manufacturer, "Beta");
});
