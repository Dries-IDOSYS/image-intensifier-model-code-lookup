/*
 * Loads and checks data/tubes.csv.
 */

import { parseCsv } from "./csv-parser.js";
import { CSV_COLUMNS, REQUIRED_COLUMNS } from "./fields.js";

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
  });

  return problems;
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
  return { records, problems };
}
