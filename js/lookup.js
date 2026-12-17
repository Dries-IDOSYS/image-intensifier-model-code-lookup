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

const DEFAULT_SUGGESTION_LIMIT = 8;

/**
 * Find known codes that start with the typed code.
 * Returns nothing when the only known code is the typed code itself.
 * @param {Map<string, Record<string, string>[]>} tubeIndex
 * @param {string} typedCode
 * @param {number} [limit]
 * @returns {{ kind: "code", normalizedCode: string, modelCode: string, manufacturers: string[] }[]}
 */
export function findSuggestions(tubeIndex, typedCode, limit = DEFAULT_SUGGESTION_LIMIT) {
  const normalizedTypedCode = normalizeModelCode(typedCode);
  if (normalizedTypedCode === "") {
    return [];
  }

  const suggestions = [];
  for (const [normalizedCode, tubeRecords] of tubeIndex) {
    if (normalizedCode.startsWith(normalizedTypedCode)) {
      suggestions.push({
        kind: "code",
        normalizedCode,
        modelCode: tubeRecords[0].modelCode,
        manufacturers: [...new Set(tubeRecords.map((tubeRecord) => tubeRecord.manufacturer))],
      });
    }
  }

  if (suggestions.length === 1 && suggestions[0].normalizedCode === normalizedTypedCode) {
    return [];
  }

  return suggestions
    .sort((first, second) =>
      first.normalizedCode.localeCompare(second.normalizedCode, "en", { numeric: true }),
    )
    .slice(0, limit);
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
