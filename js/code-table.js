/*
 * Writes the "Code" table.
 * In this version, the values come from data/tubes.csv only. The decoder fills the other values later.
 * Fields without a value go to the closed list "Unknown values" below the table.
 */

import { createElement, createScrollableTable } from "./dom-helpers.js";
import { CODE_FIELDS } from "./fields.js";
import {
  createEmptyFieldsDisclosure,
  createValueRow,
  createVersionHeader,
} from "./specification-table.js";
import {
  buildSpecificationRows,
  getRecordLabels,
  orderByManufacturer,
} from "./specification-rows.js";

const TITLE_ID = "code-title";
const ID_PREFIX = "code";
const UNKNOWN_SUMMARY_TEXT = "Unknown values";
const UNKNOWN_TEXT = "Unknown";

/**
 * Make the table with the filled rows.
 * More than one record shows as more than one value column.
 * @param {Record<string, string>[]} orderedRecords
 * @param {{ field: { label: string }, values: string[], isDifferent: boolean }[]} filledRows
 * @returns {HTMLTableElement}
 */
function createCodeTable(orderedRecords, filledRows) {
  const table = createElement("table", "data-table__table");
  if (orderedRecords.length > 1) {
    table.classList.add("data-table__table--versions");
    table.append(createVersionHeader(getRecordLabels(orderedRecords)));
  }
  const body = createElement("tbody");
  body.append(...filledRows.map((filledRow) => createValueRow(filledRow, UNKNOWN_TEXT)));
  table.append(body);
  return table;
}

/**
 * Write the table and the "Unknown values" list for the matching records.
 * @param {HTMLElement} section The "Code" section.
 * @param {HTMLElement} container The element that gets the table and the list.
 * @param {Record<string, string>[]} matchingRecords
 */
export function renderCodeTable(section, container, matchingRecords) {
  const orderedRecords = orderByManufacturer(matchingRecords);
  const { filledRows, emptyFields } = buildSpecificationRows(orderedRecords, CODE_FIELDS);

  const content = [];
  if (filledRows.length > 0) {
    content.push(createScrollableTable(createCodeTable(orderedRecords, filledRows), TITLE_ID));
  }
  if (emptyFields.length > 0) {
    content.push(
      createEmptyFieldsDisclosure(emptyFields, ID_PREFIX, UNKNOWN_SUMMARY_TEXT, UNKNOWN_TEXT),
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
