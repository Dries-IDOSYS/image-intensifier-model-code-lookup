/*
 * Writes the "Code explanation" table.
 * In this version, the values come from data/tubes.csv only.
 * The table shows only the rows with a value. The section stays hidden when no row has a value.
 */

import { createElement, createScrollableTable } from "./dom-helpers.js";
import { CODE_EXPLANATION_CSV_FIELDS } from "./fields.js";
import { createValueRow, createVersionHeader } from "./specification-table.js";
import {
  buildSpecificationRows,
  getRecordLabels,
  orderByManufacturer,
} from "./specification-rows.js";

const TITLE_ID = "code-explanation-title";

/**
 * Write the table for the matching records, or hide the section.
 * More than one record shows as more than one value column.
 * @param {HTMLElement} section The "Code explanation" section.
 * @param {HTMLElement} container The element that gets the table.
 * @param {Record<string, string>[]} matchingRecords
 */
export function renderCodeExplanation(section, container, matchingRecords) {
  const orderedRecords = orderByManufacturer(matchingRecords);
  const { filledRows } = buildSpecificationRows(orderedRecords, CODE_EXPLANATION_CSV_FIELDS);

  if (filledRows.length === 0) {
    container.replaceChildren();
    section.hidden = true;
    return;
  }

  const table = createElement("table", "data-table__table");
  if (orderedRecords.length > 1) {
    table.classList.add("data-table__table--versions");
    table.append(createVersionHeader(getRecordLabels(orderedRecords)));
  }
  const body = createElement("tbody");
  body.append(...filledRows.map(createValueRow));
  table.append(body);

  container.replaceChildren(createScrollableTable(table, TITLE_ID));
  section.hidden = false;
}

/**
 * Hide the section and remove its table.
 * @param {HTMLElement} section
 * @param {HTMLElement} container
 */
export function clearCodeExplanation(section, container) {
  container.replaceChildren();
  section.hidden = true;
}
