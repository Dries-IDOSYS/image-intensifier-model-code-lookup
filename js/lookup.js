/*
 * Exact lookup of model codes.
 * A decoder module can be added next to this module later.
 * The decoder will fill the code explanation table. This module does not change for that.
 */

import { normalizeModelCode } from "./normalize-code.js";

/**
 * Make an index from normalized model code to tube records.
 * One code can have more than one record, for example two specification versions.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {Map<string, Record<string, string>[]>}
 */
export function createTubeIndex(tubeRecords) {
  const tubeIndex = new Map();

  for (const tubeRecord of tubeRecords) {
    const normalizedCode = normalizeModelCode(tubeRecord.modelCode);
    const matchingRecords = tubeIndex.get(normalizedCode) ?? [];
    matchingRecords.push(tubeRecord);
    tubeIndex.set(normalizedCode, matchingRecords);
  }

  return tubeIndex;
}

/**
 * Find the tube records that match a typed model code exactly.
 * @param {Map<string, Record<string, string>[]>} tubeIndex
 * @param {string} typedCode
 * @returns {Record<string, string>[]}
 */
export function findExactMatches(tubeIndex, typedCode) {
  const normalizedCode = normalizeModelCode(typedCode);
  if (normalizedCode === "") {
    return [];
  }
  return tubeIndex.get(normalizedCode) ?? [];
}
