/*
 * Prepares the "Sheeted specification" data for one or more tube records.
 * This module has no DOM code, so the tests can use it directly.
 */

import { SPECIFICATION_TABLE_FIELDS } from "./fields.js";
import { formatConvertedValue, formatFieldValue } from "./numeric-value.js";

/**
 * Put records into groups by manufacturer. The order of the first record of each group stays.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {{ manufacturer: string, tubeRecords: Record<string, string>[] }[]}
 */
export function groupByManufacturer(tubeRecords) {
  const groups = new Map();
  for (const tubeRecord of tubeRecords) {
    const group = groups.get(tubeRecord.manufacturer) ?? [];
    group.push(tubeRecord);
    groups.set(tubeRecord.manufacturer, group);
  }
  return [...groups].map(([manufacturer, groupRecords]) => ({
    manufacturer,
    tubeRecords: groupRecords,
  }));
}

/**
 * Get the column names for the specification versions.
 * A record without a version name gets "Version" and its number.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {string[]}
 */
export function getVersionLabels(tubeRecords) {
  return tubeRecords.map(
    (tubeRecord, index) => tubeRecord.specificationVersion || `Version ${index + 1}`,
  );
}

/**
 * Split the specification fields into filled rows and empty fields.
 * A field is empty when no record has a value for it.
 * A filled row is "different" when the records have different values.
 * Values are page text: numeric values get their unit.
 * A field with a conversion gets a second row with the converted values.
 * @param {Record<string, string>[]} tubeRecords Records of one manufacturer and one code.
 * @param {readonly { key: string, label: string }[]} [fields] The fields. Default: the sheet fields.
 * @returns {{
 *   filledRows: { field: { key: string, label: string }, values: string[], isDifferent: boolean }[],
 *   emptyFields: { key: string, label: string }[],
 * }}
 */
export function buildSpecificationRows(tubeRecords, fields = SPECIFICATION_TABLE_FIELDS) {
  const filledRows = [];
  const emptyFields = [];
  const isDifferentFrom = (values) => tubeRecords.length > 1 && new Set(values).size > 1;

  for (const field of fields) {
    const values = tubeRecords.map((tubeRecord) => formatFieldValue(field, tubeRecord[field.key]));
    if (values.every((value) => value === "")) {
      emptyFields.push(field);
      continue;
    }
    filledRows.push({ field, values, isDifferent: isDifferentFrom(values) });

    if (field.conversion) {
      const convertedValues = tubeRecords.map((tubeRecord) =>
        formatConvertedValue(field, tubeRecord[field.key]),
      );
      if (convertedValues.some((value) => value !== "")) {
        filledRows.push({
          field: { key: `${field.key}Converted`, label: field.conversion.label },
          values: convertedValues,
          isDifferent: isDifferentFrom(convertedValues),
        });
      }
    }
  }

  return { filledRows, emptyFields };
}
