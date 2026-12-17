import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatConvertedValue,
  formatFieldValue,
  formatNumberText,
  parseNumericValue,
} from "../js/numeric-value.js";
import { validateTubeData } from "../js/data-loader.js";
import { buildSpecificationRows } from "../js/specification-rows.js";
import { CSV_COLUMNS } from "../js/fields.js";

const NBSP = "\u00A0";
const gainField = {
  isNumeric: true,
  unit: "cd/m²/lx",
  conversion: { unit: "fL/fc", factor: Math.PI },
};

test("reads the four value forms", () => {
  assert.deepEqual(parseNumericValue("30"), { kind: "exact", numberTexts: ["30"] });
  assert.deepEqual(parseNumericValue("Over 17,5"), { kind: "minimum", numberTexts: ["17.5"] });
  assert.deepEqual(parseNumericValue("less than 0.20"), { kind: "maximum", numberTexts: ["0.20"] });
  assert.deepEqual(parseNumericValue(" 16000 to 22000 "), {
    kind: "range",
    numberTexts: ["16000", "22000"],
  });
});

test("rejects unknown forms", () => {
  for (const text of [
    "Min. 30",
    "30-35",
    "16,000 to 22,000",
    "0,200",
    "Over 1,500",
    "Over 72 lp/mm",
    "Typical 32",
    "",
  ]) {
    assert.equal(parseNumericValue(text), null, text);
  }
});

test("accepts a decimal comma before 1, 2 or 4 digits", () => {
  assert.deepEqual(parseNumericValue("0,2").numberTexts, ["0.2"]);
  assert.deepEqual(parseNumericValue("0,20").numberTexts, ["0.20"]);
  assert.deepEqual(parseNumericValue("0,2000").numberTexts, ["0.2000"]);
});

test("adds thousands separators and keeps decimals", () => {
  assert.equal(formatNumberText("16000"), "16,000");
  assert.equal(formatNumberText("1234567.50"), "1,234,567.50");
  assert.equal(formatNumberText("0.20"), "0.20");
  assert.equal(formatNumberText("999"), "999");
});

test("writes values with words and unit", () => {
  assert.equal(formatFieldValue(gainField, "16000 to 22000"), `16,000 to 22,000${NBSP}cd/m²/lx`);
  assert.equal(
    formatFieldValue({ isNumeric: true, unit: "µlx" }, "Less than 0,20"),
    `Less than 0.20${NBSP}µlx`,
  );
  assert.equal(formatFieldValue({ isNumeric: true }, "Over 30"), "Over 30");
  assert.equal(formatFieldValue({ isNumeric: true, unit: "mm" }, "About 17"), "About 17");
  assert.equal(formatFieldValue({}, " P43 "), "P43");
  assert.equal(formatFieldValue(gainField, ""), "");
});

test("converts gain to fL/fc with 3 significant digits", () => {
  // 16000 × π = 50265.48…, 22000 × π = 69115.03…
  assert.equal(formatConvertedValue(gainField, "16000 to 22000"), `50,300 to 69,100${NBSP}fL/fc`);
  // 1 × π = 3.14159…
  assert.equal(formatConvertedValue(gainField, "Over 1"), `Over 3.14${NBSP}fL/fc`);
  assert.equal(formatConvertedValue(gainField, ""), "");
  assert.equal(formatConvertedValue(gainField, "Unknown"), "");
});

test("adds a converted gain row after the gain row", () => {
  const { filledRows, emptyFields } = buildSpecificationRows([
    { manufacturer: "Test", gain: "16000 to 22000" },
    { manufacturer: "Test", gain: "19100 to 25464" },
  ]);
  const labels = filledRows.map((row) => row.field.label);
  assert.deepEqual(labels, ["Brand", "Gain", "Gain (imperial)"]);
  assert.equal(filledRows[2].isDifferent, true);
  assert.ok(!emptyFields.some((field) => field.label === "Gain (imperial)"));
});

test("leaves out the converted row when gain is empty", () => {
  const { filledRows } = buildSpecificationRows([{ manufacturer: "Test", gain: "" }]);
  assert.deepEqual(
    filledRows.map((row) => row.field.label),
    ["Brand"],
  );
});

test("reports numeric values with an unknown form", () => {
  const problems = validateTubeData(
    [...CSV_COLUMNS],
    [{ manufacturer: "Test", modelCode: "T1", resolution: "Over 72 lp/mm", gain: "Over 5" }],
  );
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^Row 2: "resolution" value "Over 72 lp\/mm" has an unknown form\./);
});
