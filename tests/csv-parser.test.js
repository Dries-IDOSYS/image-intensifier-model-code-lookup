import { test } from "node:test";
import assert from "node:assert/strict";
import { detectDelimiter, parseCsv } from "../js/csv-parser.js";

test("detects a comma delimiter", () => {
  assert.equal(detectDelimiter("a,b,c\n1,2,3"), ",");
});

test("detects a semicolon delimiter", () => {
  assert.equal(detectDelimiter("a;b;c\n1;2;3"), ";");
});

test("ignores delimiters inside quotes in the header", () => {
  assert.equal(detectDelimiter('"a,b";c;d\n1;2;3'), ";");
});

test("parses quoted values with delimiters, quotes and line breaks", () => {
  const text = 'name,note\n"Tube, one","He said ""yes""\nand left"\n';
  const { columns, records } = parseCsv(text);
  assert.deepEqual(columns, ["name", "note"]);
  assert.deepEqual(records, [{ name: "Tube, one", note: 'He said "yes"\nand left' }]);
});

test("removes the byte order mark and accepts CRLF line ends", () => {
  const text = "\uFEFFa;b\r\n1;µlx\r\n";
  const { columns, records } = parseCsv(text);
  assert.deepEqual(columns, ["a", "b"]);
  assert.deepEqual(records, [{ a: "1", b: "µlx" }]);
});

test("ignores empty rows and fills missing cells with empty text", () => {
  const { records } = parseCsv("a,b,c\n\n1\n,,\n");
  assert.deepEqual(records, [{ a: "1", b: "", c: "" }]);
});

test("returns no records for empty text", () => {
  assert.deepEqual(parseCsv(""), { columns: [], records: [] });
});
