/*
 * Prepares the "Code" table rows: the sheet value first, then the decoded value.
 * This module has no DOM code, so the tests can use it directly.
 */

import { decodeTubeRecord, resolveFieldValue } from "./decoder.js";
import { CODE_FIELDS } from "./fields.js";
import { formatFieldValue } from "./numeric-value.js";

/**
 * @typedef {{ key: string, label: string, isNumeric?: boolean, unit?: string }} CodeField
 * @typedef {import("./decoder.js").FieldValue} FieldValue
 * @typedef {{ field: CodeField, cells: FieldValue[], isDifferent: boolean, codePart: string }} CodeRow
 * codePart: the part of the code that gives the decoded values. Empty when the value shows it.
 * @typedef {{ field: CodeField, isAbsent: boolean }} EmptyCodeField
 * isAbsent: the code format does not have this row, for example a series number in a legacy code.
 */

// The "Specification" table shows the output window from the sheet.
const SHEET_ONLY_IN_SPECIFICATION_KEY = "outputWindow";

/**
 * Make the cell value with the page text, for example "18 mm".
 * The code part stays only when it is not the same as the value.
 * @param {CodeField} field
 * @param {FieldValue} fieldValue
 * @returns {FieldValue}
 */
function createCell(field, fieldValue) {
  const codePart =
    fieldValue.source === "decoder" && fieldValue.codePart !== fieldValue.text
      ? fieldValue.codePart
      : "";
  return { ...fieldValue, text: formatFieldValue(field, fieldValue.text), codePart };
}

/**
 * Find out if all records have a sheet value for a field.
 * @param {Record<string, string>[]} tubeRecords
 * @param {string} key
 * @returns {boolean}
 */
function allHaveSheetValue(tubeRecords, key) {
  return tubeRecords.every((tubeRecord) => String(tubeRecord[key] ?? "").trim() !== "");
}

/**
 * Split the "Code" fields into filled rows and empty fields.
 * The output window row shows only when a sheet has no output window value.
 * @param {Record<string, string>[]} tubeRecords Records of one code, in column order.
 * @param {readonly CodeField[]} [fields]
 * @param {(tubeRecord: Record<string, string>) => import("./decoder.js").DecodeResult} [decodeRecord]
 * @returns {{ filledRows: CodeRow[], emptyFields: EmptyCodeField[] }}
 */
export function buildCodeRows(tubeRecords, fields = CODE_FIELDS, decodeRecord = decodeTubeRecord) {
  const decodeResults = tubeRecords.map((tubeRecord) => decodeRecord(tubeRecord));
  const filledRows = [];
  const emptyFields = [];

  for (const field of fields) {
    if (
      field.key === SHEET_ONLY_IN_SPECIFICATION_KEY &&
      allHaveSheetValue(tubeRecords, field.key)
    ) {
      continue;
    }
    const cells = tubeRecords.map((tubeRecord, index) =>
      createCell(field, resolveFieldValue(tubeRecord, decodeResults[index], field.key)),
    );
    if (cells.every((cell) => cell.text === "")) {
      const isAbsent = decodeResults.every((result) => result.absentKeys.includes(field.key));
      emptyFields.push({ field, isAbsent });
      continue;
    }
    filledRows.push({
      field,
      cells,
      isDifferent: tubeRecords.length > 1 && new Set(cells.map((cell) => cell.text)).size > 1,
      codePart: cells.find((cell) => cell.codePart)?.codePart ?? "",
    });
  }

  return { filledRows, emptyFields };
}
