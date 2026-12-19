/*
 * Loads and checks data/tubes/photonis.csv.
 */

import { parseCsv } from "./csv-parser.js";
import {
  CSV_COLUMNS,
  PERMITTED_VALUES,
  REQUIRED_COLUMNS,
  SHEETED_SPECIFICATION_FIELDS,
} from "./fields.js";
import { formatManufacturers } from "./manufacturer.js";
import { parseNumericValue } from "./numeric-value.js";

const NUMERIC_FIELDS = SHEETED_SPECIFICATION_FIELDS.filter((field) => field.isNumeric);

/**
 * Check the CSV columns and rows. Returns a list of problems.
 * @param {string[]} columns
 * @param {Record<string, string>[]} records
 * @returns {string[]}
 */
export function validateTubeData(columns, records) {
  const problems = [];

  for (const expectedColumn of CSV_COLUMNS) {
    if (!columns.includes(expectedColumn)) {
      problems.push(`Column "${expectedColumn}" is missing.`);
    }
  }

  for (const column of columns) {
    if (!CSV_COLUMNS.includes(column)) {
      problems.push(`Column "${column}" is not known.`);
    }
  }

  records.forEach((record, index) => {
    // Row 1 is the header row, so the first data row is row 2.
    const rowNumber = index + 2;
    for (const requiredColumn of REQUIRED_COLUMNS) {
      if (!record[requiredColumn]) {
        problems.push(`Row ${rowNumber}: "${requiredColumn}" is empty.`);
      }
    }
    for (const field of NUMERIC_FIELDS) {
      const cellText = record[field.key] ?? "";
      if (cellText !== "" && !parseNumericValue(cellText)) {
        problems.push(
          `Row ${rowNumber}: "${field.key}" value "${cellText}" has an unknown form. ` +
            `Use a number, "Over" number, "Less than" number or number "to" number.`,
        );
      }
    }
    for (const [key, permittedValues] of Object.entries(PERMITTED_VALUES)) {
      const cellText = record[key] ?? "";
      if (cellText !== "" && !permittedValues.includes(cellText)) {
        problems.push(
          `Row ${rowNumber}: "${key}" value "${cellText}" is not permitted. ` +
            `Use ${permittedValues.map((value) => `"${value}"`).join(" or ")}.`,
        );
      }
    }
  });

  return problems;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Make the "Data updated" text from an ISO date (YYYY-MM-DD).
 * Returns an empty text when the date is empty or not valid.
 * @param {string} isoDate
 * @returns {string}
 */
export function formatDataUpdated(isoDate) {
  if (typeof isoDate !== "string" || !ISO_DATE_PATTERN.test(isoDate)) {
    return "";
  }
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== isoDate) {
    return "";
  }
  const formattedDate = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  return `Data updated ${formattedDate}.`;
}

/**
 * Load the metadata file.
 * @param {string} url
 * @returns {Promise<{ dataUpdated?: string }>}
 */
export async function loadMetadata(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Cannot load ${url}. Status ${response.status}.`);
  }
  return response.json();
}

/**
 * Make the records for the page. A manufacturer value "Photonis/DEP" becomes "Photonis / DEP".
 * @param {Record<string, string>[]} records
 * @returns {Record<string, string>[]}
 */
export function prepareTubeRecords(records) {
  return records.map((record) => ({
    ...record,
    manufacturer: formatManufacturers(record.manufacturer),
  }));
}

/**
 * Load the tube data file.
 * @param {string} url
 * @returns {Promise<{ records: Record<string, string>[], problems: string[] }>}
 */
export async function loadTubeData(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Cannot load ${url}. Status ${response.status}.`);
  }
  const text = await response.text();
  const { columns, records } = parseCsv(text);
  const problems = validateTubeData(columns, records);
  return { records: prepareTubeRecords(records), problems };
}
