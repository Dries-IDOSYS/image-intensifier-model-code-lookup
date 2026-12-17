import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_VIEW, createAddressSearch, readViewFromAddress } from "../js/page-address.js";

// Test data only. These codes and values are not real tubes.

test("reads a code or a category from the address", () => {
  assert.deepEqual(readViewFromAddress("?code=TA-1"), { kind: "code", modelCode: "TA-1" });
  assert.deepEqual(readViewFromAddress("?test&family=NOVA%2B"), {
    kind: "category",
    fieldKey: "family",
    value: "NOVA+",
  });
  assert.deepEqual(readViewFromAddress("?phosphor=P20"), {
    kind: "category",
    fieldKey: "phosphorType",
    value: "P20",
  });
});

test("a code has priority over a category", () => {
  assert.equal(readViewFromAddress("?family=NOVA&code=TA1").kind, "code");
});

test("gives no view for an empty or unknown address", () => {
  assert.deepEqual(readViewFromAddress(""), EMPTY_VIEW);
  assert.deepEqual(readViewFromAddress("?code=%20&series=NOVA"), EMPTY_VIEW);
});

test("makes the address for a view and keeps the test parameter", () => {
  assert.equal(createAddressSearch({ kind: "code", modelCode: "TA1/Q2" }, false), "?code=TA1%2FQ2");
  assert.equal(
    createAddressSearch({ kind: "category", fieldKey: "family", value: "NOVA+" }, true),
    "?test&family=NOVA%2B",
  );
  assert.equal(
    createAddressSearch({ kind: "category", fieldKey: "manufacturer", value: "Alpha Beta" }, false),
    "?brand=Alpha%20Beta",
  );
  assert.equal(createAddressSearch(EMPTY_VIEW, false), "");
  assert.equal(createAddressSearch(EMPTY_VIEW, true), "?test");
});

test("an address that the page makes gives the same view", () => {
  const view = { kind: "category", fieldKey: "format", value: "16 mm compact" };
  assert.deepEqual(readViewFromAddress(createAddressSearch(view, true)), view);
});
