/*
 * Prepares the "Specification" and "Code" data for one or more tube records.
 * This module has no DOM code, so the tests can use it directly.
 */

import { SPECIFICATION_TABLE_FIELDS } from "./fields.js";
import { formatConvertedValue, formatFieldValue } from "./numeric-value.js";

/**
 * Find out if no record has a test sheet value.
 * This is a tube that is known to exist, but its test sheet is not in the data yet.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {boolean}
 */
export function hasNoTestSheetValues(tubeRecords) {
  return tubeRecords.every((tubeRecord) =>
    SPECIFICATION_TABLE_FIELDS.every((field) => (tubeRecord[field.key] ?? "").trim() === ""),
  );
}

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
 * Get the column names when the records can come from more than one manufacturer.
 * With more than one manufacturer, each name starts with the manufacturer.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {string[]}
 */
export function getRecordLabels(tubeRecords) {
  const groups = groupByManufacturer(tubeRecords);
  if (groups.length === 1) {
    return getVersionLabels(tubeRecords);
  }
  return groups.flatMap((group) => {
    if (group.tubeRecords.length === 1) {
      return [group.manufacturer];
    }
    return getVersionLabels(group.tubeRecords).map(
      (versionLabel) => `${group.manufacturer} · ${versionLabel}`,
    );
  });
}

/**
 * Put the records in the same order as getRecordLabels: grouped by manufacturer.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {Record<string, string>[]}
 */
export function orderByManufacturer(tubeRecords) {
  return groupByManufacturer(tubeRecords).flatMap((group) => group.tubeRecords);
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
