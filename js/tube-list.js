/*
 * "All known tubes" list.
 * Sorted by manufacturer, then by model code.
 * An empty family, color or format shows the decoded value, if the decoder has one.
 * The caller can give the columns. Default: the columns of a category list.
 */

import { createElement, createEmptyValue, createFieldValueContent } from "./dom-helpers.js";
import { TUBE_LIST_FIELDS } from "./fields.js";

const NOT_KNOWN_TEXT = "Not known";

/**
 * Sort tube records by manufacturer, model code and specification version.
 * Numbers inside codes sort in numeric order. The input list does not change.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {Record<string, string>[]}
 */
export function sortTubeRecords(tubeRecords) {
  const compareText = (first = "", second = "") =>
    first.localeCompare(second, "en", { numeric: true, sensitivity: "base" });

  return [...tubeRecords].sort(
    (first, second) =>
      compareText(first.manufacturer, second.manufacturer) ||
      compareText(first.modelCode, second.modelCode) ||
      compareText(first.specificationVersion, second.specificationVersion),
  );
}

/**
 * Make a cell that shows a dash for an empty value.
 * Screen readers read "Not known" in place of the dash.
 * @returns {HTMLTableCellElement}
 */
function createEmptyCell() {
  const cell = createElement("td", "tube-list__cell tube-list__cell--empty");
  cell.append(createEmptyValue(NOT_KNOWN_TEXT));
  return cell;
}

/**
 * Make the model code cell with a button that selects the code.
 * The specification version follows the code, if the record has one.
 * @param {Record<string, string>} tubeRecord
 * @param {(modelCode: string) => void} onSelectCode
 * @returns {HTMLTableCellElement}
 */
function createCodeCell(tubeRecord, onSelectCode) {
  const cell = createElement("th", "tube-list__cell");
  cell.scope = "row";

  const button = createElement("button", "tube-list__code-button", tubeRecord.modelCode);
  button.type = "button";
  button.addEventListener("click", () => onSelectCode(tubeRecord.modelCode));
  cell.append(button);

  if (tubeRecord.specificationVersion) {
    cell.append(
      createElement("span", "tube-list__version", ` (${tubeRecord.specificationVersion})`),
    );
  }
  return cell;
}

/**
 * Get the sheet value of a field, without a decoded value.
 * @param {Record<string, string>} tubeRecord
 * @param {string} key
 * @returns {import("./decoder.js").FieldValue}
 */
function readSheetValue(tubeRecord, key) {
  return { text: String(tubeRecord[key] ?? "").trim(), source: "sheet" };
}

/**
 * Write the header row and one row for each tube.
 * @param {HTMLTableSectionElement} headElement
 * @param {HTMLTableSectionElement} rowsElement
 * @param {Record<string, string>[]} tubeRecords
 * @param {(modelCode: string) => void} onSelectCode Called when the user selects a code.
 * @param {(tubeRecord: Record<string, string>, key: string) => import("./decoder.js").FieldValue}
 *   [readFieldValue] Gets the value of a field. Default: the sheet value only.
 * @param {readonly { key: string, label: string }[]} [columnFields] The columns. Default: TUBE_LIST_FIELDS.
 */
export function renderTubeList(
  headElement,
  rowsElement,
  tubeRecords,
  onSelectCode,
  readFieldValue = readSheetValue,
  columnFields = TUBE_LIST_FIELDS,
) {
  const headerRow = document.createElement("tr");
  for (const field of columnFields) {
    const header = document.createElement("th");
    header.scope = "col";
    header.className = "tube-list__header";
    header.textContent = field.label;
    headerRow.append(header);
  }
  headElement.replaceChildren(headerRow);

  const rows = sortTubeRecords(tubeRecords).map((tubeRecord) => {
    const row = document.createElement("tr");
    for (const field of columnFields) {
      if (field.key === "modelCode") {
        row.append(createCodeCell(tubeRecord, onSelectCode));
        continue;
      }
      const fieldValue = readFieldValue(tubeRecord, field.key);
      if (fieldValue.text === "") {
        row.append(createEmptyCell());
      } else {
        const cell = createElement("td", "tube-list__cell");
        cell.append(createFieldValueContent(fieldValue));
        row.append(cell);
      }
    }
    return row;
  });
  rowsElement.replaceChildren(...rows);
}
