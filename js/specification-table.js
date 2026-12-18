/*
 * Writes one "Specification" section for each manufacturer.
 * More than one specification version shows as more than one value column.
 */

import { createElement, createEmptyValue, createScrollableTable } from "./dom-helpers.js";
import {
  buildSpecificationRows,
  getVersionLabels,
  groupByManufacturer,
} from "./specification-rows.js";

const NOT_ON_SHEET_TEXT = "Not on the sheet";
const NOT_ON_SHEET_SUMMARY_TEXT = "Not on the test sheet";
const DIFFERENT_TEXT = "Versions are different";

/**
 * Make the header row with the version names.
 * @param {string[]} versionLabels
 * @returns {HTMLTableSectionElement}
 */
export function createVersionHeader(versionLabels) {
  const head = createElement("thead");
  const row = createElement("tr", "data-table__row");
  const corner = createElement("td", "data-table__label");
  row.append(corner);
  for (const versionLabel of versionLabels) {
    const header = createElement("th", "data-table__column-header", versionLabel);
    header.scope = "col";
    row.append(header);
  }
  head.append(row);
  return head;
}

/**
 * Mark a row where the versions have different values: a "≠" sign after the label.
 * Screen readers read a text in place of the sign.
 * @param {HTMLTableRowElement} row
 * @param {HTMLTableCellElement} label
 */
export function markDifferentRow(row, label) {
  row.classList.add("data-table__row--different");
  const marker = createElement("span", "data-table__different-marker", "≠");
  marker.setAttribute("aria-hidden", "true");
  label.append(" ", marker, createElement("span", "visually-hidden", `(${DIFFERENT_TEXT})`));
}

/**
 * Make one row: a label and one value for each version.
 * @param {{ field: { label: string }, values: string[], isDifferent: boolean }} specificationRow
 * @param {string} [emptyText] Screen reader text for an empty value.
 * @returns {HTMLTableRowElement}
 */
export function createValueRow({ field, values, isDifferent }, emptyText = NOT_ON_SHEET_TEXT) {
  const row = createElement("tr", "data-table__row");
  const label = createElement("th", "data-table__label", field.label);
  label.scope = "row";

  if (isDifferent) {
    markDifferentRow(row, label);
  }
  row.append(label);

  for (const value of values) {
    const cell = createElement("td", "data-table__value");
    if (value === "") {
      cell.classList.add("data-table__value--empty");
      cell.append(createEmptyValue(emptyText));
    } else {
      cell.textContent = value;
    }
    row.append(cell);
  }
  return row;
}

/**
 * Make the closed list with the fields that have no value.
 * A field with visibleText shows that text in place of the dash.
 * @param {{ label: string, visibleText?: string }[]} emptyFields
 * @param {string} idPrefix
 * @param {string} [summaryText] The visible name of the list. The count follows it.
 * @param {string} [emptyText] Screen reader text for an empty value.
 * @returns {HTMLDetailsElement}
 */
export function createEmptyFieldsDisclosure(
  emptyFields,
  idPrefix,
  summaryText = NOT_ON_SHEET_SUMMARY_TEXT,
  emptyText = NOT_ON_SHEET_TEXT,
) {
  const disclosure = createElement("details", "disclosure");
  const summaryId = `${idPrefix}-empty-summary`;
  const summary = createElement(
    "summary",
    "disclosure__summary",
    `${summaryText} (${emptyFields.length})`,
  );
  summary.id = summaryId;

  const table = createElement("table", "data-table__table");
  const body = createElement("tbody");
  for (const field of emptyFields) {
    const row = createElement("tr", "data-table__row");
    const label = createElement("th", "data-table__label", field.label);
    label.scope = "row";
    const value = createElement("td", "data-table__value data-table__value--empty");
    if (field.visibleText) {
      value.textContent = field.visibleText;
    } else {
      value.append(createEmptyValue(emptyText));
    }
    row.append(label, value);
    body.append(row);
  }
  table.append(body);

  disclosure.append(summary, createScrollableTable(table, summaryId));
  return disclosure;
}

/**
 * Make the section for the records of one manufacturer.
 * @param {{ manufacturer: string, tubeRecords: Record<string, string>[] }} group
 * @param {number} groupIndex
 * @param {boolean} showManufacturer
 * @returns {HTMLElement}
 */
function createSpecificationSection(group, groupIndex, showManufacturer) {
  const idPrefix = `specification-${groupIndex}`;
  const headingId = `${idPrefix}-title`;
  const section = createElement("section", "specification");
  section.setAttribute("aria-labelledby", headingId);

  const heading = createElement("h2", "", "Specification");
  heading.id = headingId;
  if (showManufacturer) {
    heading.append(
      createElement("span", "specification__manufacturer", ` · ${group.manufacturer}`),
    );
  }
  section.append(heading);

  const { filledRows, emptyFields } = buildSpecificationRows(group.tubeRecords);
  const hasVersions = group.tubeRecords.length > 1;

  if (filledRows.length > 0) {
    const table = createElement("table", "data-table__table");
    if (hasVersions) {
      table.classList.add("data-table__table--versions");
      table.append(createVersionHeader(getVersionLabels(group.tubeRecords)));
    }
    const body = createElement("tbody");
    body.append(...filledRows.map((filledRow) => createValueRow(filledRow)));
    table.append(body);
    section.append(createScrollableTable(table, headingId));
  }

  if (emptyFields.length > 0) {
    section.append(createEmptyFieldsDisclosure(emptyFields, idPrefix));
  }
  return section;
}

/**
 * Replace the content of the container with the sections for the matching records.
 * @param {HTMLElement} container
 * @param {Record<string, string>[]} matchingRecords
 */
export function renderSpecificationSections(container, matchingRecords) {
  const groups = groupByManufacturer(matchingRecords);
  const showManufacturer = groups.length > 1;
  container.replaceChildren(
    ...groups.map((group, index) => createSpecificationSection(group, index, showManufacturer)),
  );
}
