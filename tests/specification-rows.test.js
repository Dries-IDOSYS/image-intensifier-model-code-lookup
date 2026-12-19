import assert from "node:assert/strict";
import { test } from "node:test";

import { hasNoTestSheetValues } from "../js/specification-rows.js";

const emptyRecord = { manufacturer: "Photonis", modelCode: "XX0001A", family: "16", gain: "" };
const sheetRecord = { manufacturer: "Photonis", modelCode: "XX0001A", gain: "30000" };

test("a record without specification values has no test sheet values", () => {
  assert.equal(hasNoTestSheetValues([emptyRecord]), true);
});

test("a value with only spaces counts as empty", () => {
  assert.equal(hasNoTestSheetValues([{ ...emptyRecord, resolution: "  " }]), true);
});

test("one specification value gives test sheet values", () => {
  assert.equal(hasNoTestSheetValues([sheetRecord]), false);
});

test("Code values such as family do not count as test sheet values", () => {
  assert.equal(hasNoTestSheetValues([{ ...emptyRecord, format: "MX-10160" }]), true);
});

test("one version with values gives test sheet values for all versions", () => {
  assert.equal(hasNoTestSheetValues([emptyRecord, sheetRecord]), false);
});

test("a source value counts as a test sheet value", () => {
  assert.equal(hasNoTestSheetValues([{ ...emptyRecord, source: "Data sheet 2004" }]), false);
});
