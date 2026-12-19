import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCodeRows } from "../js/code-rows.js";
import { decodeTypedCode } from "../js/decoder.js";

// The codes come from the owner's document "Decoder rules". The records hold no tube data.

/**
 * Get the filled rows as [label, text, code part] lists.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {string[][]}
 */
function filledRowTexts(tubeRecords) {
  return buildCodeRows(tubeRecords).filledRows.map((row) => [
    row.field.label,
    row.cells.map((cell) => cell.text).join(" | "),
    row.codePart,
  ]);
}

test("shows each decoded value with the part of the code that gives it", () => {
  assert.deepEqual(filledRowTexts([{ manufacturer: "Photonis", modelCode: "XX2540BP" }]), [
    ["Brand", "Photonis", ""],
    ["Family", "XR5", "25"],
    ["Color", "Green", "XX"],
    ["Auto-gating", "Yes", "25"],
    ["Image", "Inverting", "4"],
    ["Flag", "Full specification series", "0"],
    ["Suffix", "Golden Bullet high-gain contract", "BP"],
    ["Output window", "18\u00A0mm", "0"],
  ]);
});

test("names the empty rows and marks the rows that the code format does not have", () => {
  const legacyRows = buildCodeRows([{ manufacturer: "Photonis", modelCode: "XX2540BP" }]);
  assert.deepEqual(
    legacyRows.emptyFields.map((emptyField) => [emptyField.field.label, emptyField.isAbsent]),
    [
      ["Series number", true],
      ["Format", false],
    ],
  );
  const modernRows = buildCodeRows([{ manufacturer: "Photonis", modelCode: "ZG1499H" }]);
  assert.deepEqual(
    modernRows.emptyFields.map((emptyField) => [emptyField.field.label, emptyField.isAbsent]),
    [
      ["Image", true],
      ["Flag", true],
      ["Format", false],
    ],
  );
});

test("shows a sheet value without a code part", () => {
  const rows = filledRowTexts([
    { manufacturer: "Photonis", modelCode: "ZG1499H", family: "ECHO", color: "Green" },
  ]);
  assert.deepEqual(rows.slice(0, 3), [
    ["Brand", "Photonis", ""],
    ["Family", "ECHO", ""],
    ["Color", "Green", ""],
  ]);
});

test("gives no code part when the value is the code part", () => {
  const rows = filledRowTexts([{ manufacturer: "Photonis", modelCode: "ZG1499H" }]);
  assert.deepEqual(
    rows.filter(([label]) => label === "Series number" || label === "Suffix"),
    [
      ["Series number", "1499", ""],
      ["Suffix", "H", ""],
    ],
  );
});

test("shows the decoded output window only when the sheet has no output window", () => {
  const withoutSheetValue = filledRowTexts([{ manufacturer: "Photonis", modelCode: "XX2540BV" }]);
  assert.deepEqual(
    withoutSheetValue.find(([label]) => label === "Output window"),
    ["Output window", "18\u00A0mm", "0"],
  );
  const withSheetValue = buildCodeRows([
    { manufacturer: "Photonis", modelCode: "XX2540BV", outputWindow: "18" },
  ]);
  const codeKeys = [...withSheetValue.filledRows, ...withSheetValue.emptyFields].map(
    (row) => row.field.key,
  );
  assert.ok(!codeKeys.includes("outputWindow"));
});

test("shows the decoded output window when one version has no sheet value", () => {
  const { filledRows } = buildCodeRows([
    { manufacturer: "Photonis", modelCode: "XX2540BV", outputWindow: "18" },
    { manufacturer: "Photonis", modelCode: "XX2540BV" },
  ]);
  const outputWindowRow = filledRows.find((row) => row.field.key === "outputWindow");
  assert.deepEqual(
    outputWindowRow.cells.map((cell) => [cell.text, cell.source]),
    [
      ["18\u00A0mm", "sheet"],
      ["18\u00A0mm", "decoder"],
    ],
  );
  assert.equal(outputWindowRow.isDifferent, false);
});

test("marks an uncertain decoded value", () => {
  const { filledRows } = buildCodeRows([{ manufacturer: "Photonis", modelCode: "XL1940GL" }]);
  const formatRow = filledRows.find((row) => row.field.key === "format");
  assert.equal(formatRow.cells[0].text, "MX-11769");
  assert.equal(formatRow.cells[0].certainty, "uncertain");
});

test("does not decode the codes of other manufacturers", () => {
  const { filledRows, emptyFields } = buildCodeRows([
    { manufacturer: "Test", modelCode: "XX2540BP" },
  ]);
  assert.deepEqual(
    filledRows.map((row) => row.field.label),
    ["Brand"],
  );
  assert.ok(emptyFields.every((emptyField) => !emptyField.isAbsent));
});

test("shows a typed code with only decoded values", () => {
  const { filledRows } = buildCodeRows([{ modelCode: "XW2550ZZ" }], undefined, (typedRecord) =>
    decodeTypedCode(typedRecord.modelCode),
  );
  assert.deepEqual(
    filledRows.slice(0, 3).map((row) => [row.field.label, row.cells[0].text, row.cells[0].source]),
    [
      ["Brand", "Photonis", "decoder"],
      ["Family", "XR5", "decoder"],
      ["Color", "White", "decoder"],
    ],
  );
  assert.equal(filledRows[0].codePart, "XW2550");
});
