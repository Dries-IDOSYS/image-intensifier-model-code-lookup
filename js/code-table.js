/*
 * Writes the "Code" table.
 * The values come from data/tubes.csv and from the decoder. A sheet value has priority.
 * A decoded row shows the part of the code that gives the value.
 * Fields without a value go to the closed list "Not decoded" below the table.
 */

import { buildCodeRows } from "./code-rows.js";
import {
  createElement,
  createEmptyValue,
  createFieldValueContent,
  createScrollableTable,
} from "./dom-helpers.js";
import {
  createEmptyFieldsDisclosure,
  createVersionHeader,
  markDifferentRow,
} from "./specification-table.js";
import { getRecordLabels, orderByManufacturer } from "./specification-rows.js";

const TITLE_ID = "code-title";
const ID_PREFIX = "code";
const UNKNOWN_SUMMARY_TEXT = "Not decoded";
const UNKNOWN_TEXT = "Unknown";
const NOT_IN_CODE_TEXT = "Not in this code";
const CODE_PART_TITLE = "From this part of the code";
const CODE_PART_SCREEN_READER_TEXT = "code part ";

/**
 * Make the small tag with the part of the code that gives the value, for example "25".
 * @param {string} codePart
 * @returns {HTMLSpanElement}
 */
function createCodePartTag(codePart) {
  const tag = createElement("span", "code-part");
  tag.title = CODE_PART_TITLE;
  tag.append(createElement("span", "visually-hidden", CODE_PART_SCREEN_READER_TEXT), codePart);
  return tag;
}

/**
 * Make one row: a label with the code part, and one value for each record.
 * @param {import("./code-rows.js").CodeRow} codeRow
 * @returns {HTMLTableRowElement}
 */
function createCodeRow({ field, cells, isDifferent, codePart }) {
  const row = createElement("tr", "data-table__row");
  const label = createElement("th", "data-table__label", field.label);
  label.scope = "row";
  if (codePart) {
    label.append(" ", createCodePartTag(codePart));
  }
  if (isDifferent) {
    markDifferentRow(row, label);
  }
  row.append(label);

  for (const cell of cells) {
    const valueCell = createElement("td", "data-table__value");
    if (cell.text === "") {
      valueCell.classList.add("data-table__value--empty");
      valueCell.append(createEmptyValue(UNKNOWN_TEXT));
    } else {
      valueCell.append(createFieldValueContent(cell));
    }
    row.append(valueCell);
  }
  return row;
}

/**
 * Make the table with the filled rows.
 * More than one record shows as more than one value column.
 * @param {Record<string, string>[]} orderedRecords
 * @param {import("./code-rows.js").CodeRow[]} filledRows
 * @returns {HTMLTableElement}
 */
function createCodeTable(orderedRecords, filledRows) {
  const table = createElement("table", "data-table__table");
  if (orderedRecords.length > 1) {
    table.classList.add("data-table__table--versions");
    table.append(createVersionHeader(getRecordLabels(orderedRecords)));
  }
  const body = createElement("tbody");
  body.append(...filledRows.map(createCodeRow));
  table.append(body);
  return table;
}

/**
 * Make the text that explains the colors of the decoded values.
 * Returns null when the table has no decoded value.
 * @param {import("./code-rows.js").CodeRow[]} filledRows
 * @returns {HTMLParagraphElement | null}
 */
function createLegend(filledRows) {
  const decodedCells = filledRows
    .flatMap((codeRow) => codeRow.cells)
    .filter((cell) => cell.source === "decoder");
  if (decodedCells.length === 0) {
    return null;
  }
  const legend = createElement("p", "code-legend");
  if (decodedCells.some((cell) => cell.certainty !== "uncertain")) {
    legend.append(
      createElement("span", "field-value field-value--decoded", "Blue"),
      " values come from the model code. ",
    );
  }
  if (decodedCells.some((cell) => cell.certainty === "uncertain")) {
    legend.append(
      createElement("span", "field-value field-value--uncertain", "Orange"),
      " values come from the model code and are uncertain.",
    );
  }
  return legend;
}

/**
 * Write the table and the "Not decoded" list for the matching records.
 * @param {HTMLElement} section The "Code" section.
 * @param {HTMLElement} container The element that gets the table and the list.
 * @param {Record<string, string>[]} matchingRecords
 */
export function renderCodeTable(section, container, matchingRecords) {
  const orderedRecords = orderByManufacturer(matchingRecords);
  const { filledRows, emptyFields } = buildCodeRows(orderedRecords);

  const content = [];
  if (filledRows.length > 0) {
    content.push(createScrollableTable(createCodeTable(orderedRecords, filledRows), TITLE_ID));
    const legend = createLegend(filledRows);
    if (legend) {
      content.push(legend);
    }
  }
  if (emptyFields.length > 0) {
    const listFields = emptyFields.map(({ field, isAbsent }) => ({
      label: field.label,
      visibleText: isAbsent ? NOT_IN_CODE_TEXT : "",
    }));
    content.push(
      createEmptyFieldsDisclosure(listFields, ID_PREFIX, UNKNOWN_SUMMARY_TEXT, UNKNOWN_TEXT),
    );
  }
  container.replaceChildren(...content);
  section.hidden = content.length === 0;
}

/**
 * Hide the section and remove its content.
 * @param {HTMLElement} section
 * @param {HTMLElement} container
 */
export function clearCodeTable(section, container) {
  container.replaceChildren();
  section.hidden = true;
}
