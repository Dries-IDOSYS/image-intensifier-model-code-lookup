import { test } from "node:test";
import assert from "node:assert/strict";
import { validateTubeData } from "../js/data-loader.js";
import { buildCodeRows } from "../js/code-rows.js";
import { CODE_FIELDS, CSV_COLUMNS, SPECIFICATION_TABLE_FIELDS } from "../js/fields.js";
import {
  buildSpecificationRows,
  getRecordLabels,
  orderByManufacturer,
} from "../js/specification-rows.js";

test("puts the code columns after the identity columns", () => {
  assert.deepEqual(CSV_COLUMNS.slice(0, 8), [
    "manufacturer",
    "modelCode",
    "specificationVersion",
    "family",
    "color",
    "format",
    "autoGating",
    "outputWindow",
  ]);
});

test("accepts Yes, No and an empty value for auto-gating", () => {
  const records = ["Yes", "No", ""].map((autoGating) => ({
    manufacturer: "Test",
    modelCode: "TST1",
    autoGating,
  }));
  assert.deepEqual(validateTubeData([...CSV_COLUMNS], records), []);
});

test("reports an auto-gating value that is not Yes or No", () => {
  const records = [{ manufacturer: "Test", modelCode: "TST1", autoGating: "yes" }];
  assert.deepEqual(validateTubeData([...CSV_COLUMNS], records), [
    'Row 2: "autoGating" value "yes" is not permitted. Use "Yes" or "No".',
  ]);
});

test("puts the code rows in the owner's order", () => {
  assert.deepEqual(
    CODE_FIELDS.map((field) => field.label),
    [
      "Brand",
      "Family",
      "Color",
      "Auto-gating",
      "Image",
      "Flag",
      "Series number",
      "Suffix",
      "Format",
      "Output window",
    ],
  );
});

test("puts empty code fields in the unknown list and leaves out sheet values", () => {
  const { filledRows, emptyFields } = buildCodeRows([
    { manufacturer: "Test", family: "Test family", format: "Test format", gain: "Test 1" },
  ]);
  assert.deepEqual(
    filledRows.map((row) => [row.field.label, row.cells[0].text]),
    [
      ["Brand", "Test"],
      ["Family", "Test family"],
      ["Format", "Test format"],
    ],
  );
  assert.equal(filledRows.length + emptyFields.length, CODE_FIELDS.length);
});

test("accepts Green, White and an empty value for color", () => {
  const records = ["Green", "White", ""].map((color) => ({
    manufacturer: "Test",
    modelCode: "TST1",
    color,
  }));
  assert.deepEqual(validateTubeData([...CSV_COLUMNS], records), []);
});

test("reports a color value that is not Green or White", () => {
  const records = [{ manufacturer: "Test", modelCode: "TST1", color: "P43 green" }];
  assert.deepEqual(validateTubeData([...CSV_COLUMNS], records), [
    'Row 2: "color" value "P43 green" is not permitted. Use "Green" or "White".',
  ]);
});

test("shows a sheet output window only in the sheeted specification", () => {
  assert.ok(SPECIFICATION_TABLE_FIELDS.some((field) => field.key === "outputWindow"));
  assert.ok(!SPECIFICATION_TABLE_FIELDS.some((field) => field.key === "manufacturer"));
  const { filledRows, emptyFields } = buildCodeRows([
    { manufacturer: "Test", modelCode: "TST1", outputWindow: "18" },
  ]);
  const codeKeys = [...filledRows, ...emptyFields].map((row) => row.field.key);
  assert.ok(!codeKeys.includes("outputWindow"));
});

test("names record columns with the version, or with the manufacturer when there are more", () => {
  assert.deepEqual(
    getRecordLabels([
      { manufacturer: "Alpha", specificationVersion: "Older" },
      { manufacturer: "Alpha" },
    ]),
    ["Older", "Version 2"],
  );
  assert.deepEqual(
    getRecordLabels([
      { manufacturer: "Alpha", specificationVersion: "Older" },
      { manufacturer: "Beta" },
      { manufacturer: "Alpha", specificationVersion: "Newer" },
    ]),
    ["Alpha · Older", "Alpha · Newer", "Beta"],
  );
});

test("orders records by manufacturer in the same order as the labels", () => {
  const ordered = orderByManufacturer([
    { manufacturer: "Alpha", modelCode: "1" },
    { manufacturer: "Beta", modelCode: "2" },
    { manufacturer: "Alpha", modelCode: "3" },
  ]);
  assert.deepEqual(
    ordered.map((record) => record.modelCode),
    ["1", "3", "2"],
  );
});

test("shows the output window in mm and reports an unknown form", () => {
  const { filledRows } = buildSpecificationRows([{ outputWindow: "18" }]);
  assert.equal(filledRows[0].values[0], "18\u00A0mm");
  const records = [{ manufacturer: "Test", modelCode: "TST1", outputWindow: "18 mm" }];
  assert.equal(validateTubeData([...CSV_COLUMNS], records).length, 1);
});
