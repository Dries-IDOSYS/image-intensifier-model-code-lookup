/*
 * Writes one "Sheeted specification" section for each manufacturer.
 * More than one specification version shows as more than one value column.
 */

import { createElement, createEmptyValue, createScrollableTable } from "./dom-helpers.js";
import {
  buildSpecificationRows,
  getVersionLabels,
  groupByManufacturer,
} from "./specification-rows.js";

const NOT_ON_SHEET_TEXT = "Not on the sheet";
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
 * Make one row: a label and one value for each version.
 * @param {{ field: { label: string }, values: string[], isDifferent: boolean }} specificationRow
 * @returns {HTMLTableRowElement}
 */
export function createValueRow({ field, values, isDifferent }) {
  const row = createElement("tr", "data-table__row");
  const label = createElement("th", "data-table__label", field.label);
  label.scope = "row";

  if (isDifferent) {
    row.classList.add("data-table__row--different");
    const marker = createElement("span", "data-table__different-marker", "≠");
    marker.setAttribute("aria-hidden", "true");
    label.append(" ", marker, createElement("span", "visually-hidden", `(${DIFFERENT_TEXT})`));
  }
  row.append(label);

  for (const value of values) {
    const cell = createElement("td", "data-table__value");
    if (value === "") {
      cell.classList.add("data-table__value--empty");
      cell.append(createEmptyValue(NOT_ON_SHEET_TEXT));
    } else {
      cell.textContent = value;
    }
    row.append(cell);
  }
  return row;
}

/**
 * Make the closed list with the fields that have no value.
 * @param {{ label: string }[]} emptyFields
 * @param {string} idPrefix
 * @returns {HTMLDetailsElement}
 */
function createEmptyFieldsDisclosure(emptyFields, idPrefix) {
  const disclosure = createElement("details", "disclosure");
  const summaryId = `${idPrefix}-empty-summary`;
  const summary = createElement(
    "summary",
    "disclosure__summary",
    `Values not on the sheet (${emptyFields.length})`,
  );
  summary.id = summaryId;

  const table = createElement("table", "data-table__table");
  const body = createElement("tbody");
  for (const field of emptyFields) {
    const row = createElement("tr", "data-table__row");
    const label = createElement("th", "data-table__label", field.label);
    label.scope = "row";
    const value = createElement("td", "data-table__value data-table__value--empty");
    value.append(createEmptyValue(NOT_ON_SHEET_TEXT));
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

  const heading = createElement("h2", "", "Sheeted specification");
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
    body.append(...filledRows.map(createValueRow));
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
