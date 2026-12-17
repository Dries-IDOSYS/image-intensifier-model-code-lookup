/*
 * "All known tubes" list.
 * Sorted by manufacturer, then by model code.
 */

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
  const cell = document.createElement("td");
  cell.className = "tube-list__cell tube-list__cell--empty";

  const dash = document.createElement("span");
  dash.setAttribute("aria-hidden", "true");
  dash.textContent = "–";

  const screenReaderText = document.createElement("span");
  screenReaderText.className = "visually-hidden";
  screenReaderText.textContent = NOT_KNOWN_TEXT;

  cell.append(dash, screenReaderText);
  return cell;
}

/**
 * Make the model code cell. The specification version follows the code, if the record has one.
 * @param {Record<string, string>} tubeRecord
 * @returns {HTMLTableCellElement}
 */
function createCodeCell(tubeRecord) {
  const cell = document.createElement("th");
  cell.scope = "row";
  cell.className = "tube-list__cell tube-list__cell--code";
  cell.textContent = tubeRecord.modelCode;

  if (tubeRecord.specificationVersion) {
    const version = document.createElement("span");
    version.className = "tube-list__version";
    version.textContent = ` (${tubeRecord.specificationVersion})`;
    cell.append(version);
  }
  return cell;
}

/**
 * Write the header row and one row for each tube.
 * @param {HTMLTableSectionElement} headElement
 * @param {HTMLTableSectionElement} rowsElement
 * @param {Record<string, string>[]} tubeRecords
 */
export function renderTubeList(headElement, rowsElement, tubeRecords) {
  const headerRow = document.createElement("tr");
  for (const field of TUBE_LIST_FIELDS) {
    const header = document.createElement("th");
    header.scope = "col";
    header.className = "tube-list__header";
    header.textContent = field.label;
    headerRow.append(header);
  }
  headElement.replaceChildren(headerRow);

  const rows = sortTubeRecords(tubeRecords).map((tubeRecord) => {
    const row = document.createElement("tr");
    for (const field of TUBE_LIST_FIELDS) {
      const value = tubeRecord[field.key] ?? "";
      if (field.key === "modelCode") {
        row.append(createCodeCell(tubeRecord));
      } else if (value === "") {
        row.append(createEmptyCell());
      } else {
        const cell = document.createElement("td");
        cell.className = "tube-list__cell";
        cell.textContent = value;
        row.append(cell);
      }
    }
    return row;
  });
  rowsElement.replaceChildren(...rows);
}
