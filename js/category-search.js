/*
 * Search by category, for example brand, family or color.
 * The searchable categories are in SEARCHABLE_CATEGORY_FIELDS in js/fields.js.
 *
 * Users write category values in different forms. These forms find the same value:
 *   "ECHO+", "echo +", "ECHO plus" and "Echo-Plus".
 *   "MX-868", "MX 868" and "mx868".
 *   "OPS.4" and "OPS4".
 *
 * A typed text finds all values that start with it. Thus "ECHO" finds ECHO, ECHO+, ECHO14 and
 * ECHO14+, but "ECHO14+" finds only ECHO14+.
 * In the suggestions, a word inside a value also matches when it has 2 or more characters.
 * Thus "compact" suggests "16 mm compact", and "P43" also suggests "P22/P43".
 * The tube list for a value uses only the start of the full value. Thus "DEP" does not list
 * the tubes of "Photonis-DEP".
 * A slash in a value means "both". Thus the tube lists for "P22" and "P43" both include "P22/P43".
 * In a category with splitsValueList, each part of a value with a slash is a separate value.
 * Thus the brand "Photonis/DEP" gives the suggestions "Photonis" and "DEP", but no "Photonis/DEP".
 */

import { SEARCHABLE_CATEGORY_FIELDS } from "./fields.js";
import { normalizeModelCode } from "./normalize-code.js";

// Whitespace, dashes, dots, underscores, slashes and parentheses.
const IGNORED_CHARACTERS = /[\s\u002D\u2010-\u2015._/\\()]/g;
// The character between two values that both apply, for example "P22/P43".
const VALUE_LIST_SEPARATOR = "/";
// Characters between the words of a value.
const WORD_SEPARATORS = /[\s\u002D\u2010-\u2015_/\\]+/;
const COMBINING_MARKS = /[\u0300-\u036f]/g;
// The start of "PLUS" at the end of a typed text, for example "ECHO PL".
const PARTIAL_PLUS_AT_END = /(.)(?:PLU|PL|P)$/;
const MINIMUM_WORD_LENGTH = 2;
const DEFAULT_CATEGORY_SUGGESTION_LIMIT = 6;

/**
 * @typedef {{ key: string, label: string, urlParameter: string, splitsValueList?: boolean }} CategoryField
 * @typedef {{
 *   field: CategoryField,
 *   value: string,
 *   normalizedValue: string,
 *   valueKeys: string[],
 *   searchKeys: string[],
 *   tubeRecords: Record<string, string>[],
 * }} CategoryEntry
 * @typedef {{
 *   kind: "category",
 *   field: CategoryField,
 *   value: string,
 *   tubeCount: number,
 * }} CategorySuggestion
 */

/**
 * Change a text to the form that the search compares.
 * Removes accents, spaces, dashes, dots, underscores, slashes and parentheses.
 * Changes "plus" to "+".
 * @param {string} text
 * @returns {string}
 */
export function normalizeSearchText(text) {
  return String(text)
    .normalize("NFKD")
    .replace(COMBINING_MARKS, "")
    .toUpperCase()
    .replaceAll("PLUS", "+")
    .replace(IGNORED_CHARACTERS, "");
}

/**
 * Make the texts that a typed text can start with to find this value:
 * the full value, and the value from each word of 2 or more characters.
 * @param {string} value
 * @returns {string[]}
 */
export function createSearchKeys(value) {
  const words = String(value).split(WORD_SEPARATORS).filter(Boolean);
  const searchKeys = new Set([normalizeSearchText(value)]);
  for (let index = 1; index < words.length; index += 1) {
    if (normalizeSearchText(words[index]).length >= MINIMUM_WORD_LENGTH) {
      searchKeys.add(normalizeSearchText(words.slice(index).join(" ")));
    }
  }
  searchKeys.delete("");
  return [...searchKeys];
}

/**
 * Make the texts that a typed value can start with to list the tubes of this value:
 * the full value, and each part of a value with a slash.
 * @param {string} value
 * @returns {string[]}
 */
export function createValueKeys(value) {
  const parts = String(value).split(VALUE_LIST_SEPARATOR);
  const valueKeys = new Set([value, ...parts].map(normalizeSearchText));
  valueKeys.delete("");
  return [...valueKeys];
}

/**
 * Make the forms of a typed text to compare.
 * The second form is for a "plus" that the user did not type fully yet, for example "ECHO PL".
 * @param {string} typedText
 * @returns {string[]}
 */
function createTypedForms(typedText) {
  const normalizedText = normalizeSearchText(typedText);
  if (normalizedText === "") {
    return [];
  }
  const typedForms = [normalizedText];
  if (PARTIAL_PLUS_AT_END.test(normalizedText)) {
    typedForms.push(normalizedText.replace(PARTIAL_PLUS_AT_END, "$1+"));
  }
  return typedForms;
}

/**
 * Find out if one of the search keys starts with one of the typed forms.
 * @param {string[]} searchKeys
 * @param {string[]} typedForms
 * @returns {boolean}
 */
function startsWithTypedText(searchKeys, typedForms) {
  return searchKeys.some((searchKey) =>
    typedForms.some((typedForm) => searchKey.startsWith(typedForm)),
  );
}

/**
 * Get the value of a field from the record.
 * @param {Record<string, string>} tubeRecord
 * @param {string} key
 * @returns {string}
 */
function readRecordValue(tubeRecord, key) {
  return tubeRecord[key] ?? "";
}

/**
 * Get the values that one record gives to a category.
 * @param {CategoryField} field
 * @param {string} value
 * @returns {string[]}
 */
function splitCategoryValue(field, value) {
  if (!field.splitsValueList) {
    return [value];
  }
  return value
    .split(VALUE_LIST_SEPARATOR)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Make one entry for each different value in each searchable category.
 * Values that are different only in their form, for example "Green" and "green", become one entry.
 * The entry shows the first form in the data.
 * @param {Record<string, string>[]} tubeRecords
 * @param {readonly CategoryField[]} [fields]
 * @param {(tubeRecord: Record<string, string>, key: string) => string} [readValue]
 *   Gets the value of a field, for example with the decoded value. Default: the record value.
 * @returns {CategoryEntry[]}
 */
export function createCategoryIndex(
  tubeRecords,
  fields = SEARCHABLE_CATEGORY_FIELDS,
  readValue = readRecordValue,
) {
  const categoryIndex = [];

  for (const field of fields) {
    const entriesByValue = new Map();
    for (const tubeRecord of tubeRecords) {
      const recordValue = String(readValue(tubeRecord, field.key) ?? "").trim();
      for (const value of splitCategoryValue(field, recordValue)) {
        const normalizedValue = normalizeSearchText(value);
        if (normalizedValue === "") {
          continue;
        }
        if (!entriesByValue.has(normalizedValue)) {
          entriesByValue.set(normalizedValue, {
            field,
            value,
            normalizedValue,
            valueKeys: createValueKeys(value),
            searchKeys: createSearchKeys(value),
            tubeRecords: [],
          });
        }
        entriesByValue.get(normalizedValue).tubeRecords.push(tubeRecord);
      }
    }
    categoryIndex.push(...entriesByValue.values());
  }

  return categoryIndex;
}

/**
 * Find a searchable category from its key or from its address parameter.
 * @param {string} keyOrUrlParameter
 * @param {readonly CategoryField[]} [fields]
 * @returns {CategoryField | undefined}
 */
export function findCategoryField(keyOrUrlParameter, fields = SEARCHABLE_CATEGORY_FIELDS) {
  return fields.find(
    (field) => field.key === keyOrUrlParameter || field.urlParameter === keyOrUrlParameter,
  );
}

/**
 * Find the tube records in one category that match a typed value.
 * A value, or a part of a value with a slash, must start with the typed value.
 * Thus "DEP" does not find "Photonis-DEP", but "P43" finds "P22/P43".
 * When no value starts with it, a word inside a value can match. Thus "compact" finds
 * "16 mm compact".
 * The order of the records is not defined. Sort them before you show them.
 * @param {CategoryEntry[]} categoryIndex
 * @param {string} fieldKey
 * @param {string} typedValue
 * @returns {Record<string, string>[]}
 */
export function findCategoryMatches(categoryIndex, fieldKey, typedValue) {
  const typedForms = createTypedForms(typedValue);
  const fieldEntries = categoryIndex.filter((entry) => entry.field.key === fieldKey);
  const fullValueEntries = fieldEntries.filter((entry) =>
    startsWithTypedText(entry.valueKeys, typedForms),
  );
  const matchingEntries =
    fullValueEntries.length > 0
      ? fullValueEntries
      : fieldEntries.filter((entry) => startsWithTypedText(entry.searchKeys, typedForms));
  // A record with two values in one category, for example "Photonis/DEP", is in two entries.
  return [...new Set(matchingEntries.flatMap((entry) => entry.tubeRecords))];
}

/**
 * Count the different model codes in a list of tube records.
 * Two specification versions of one code count as one tube.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {number}
 */
export function countModelCodes(tubeRecords) {
  return new Set(tubeRecords.map((tubeRecord) => normalizeModelCode(tubeRecord.modelCode))).size;
}

/**
 * Find the value in the data that has the same normalized form as a typed value.
 * Returns the typed value when no value in the data is the same.
 * @param {CategoryEntry[]} categoryIndex
 * @param {string} fieldKey
 * @param {string} typedValue
 * @returns {string}
 */
export function findDataValue(categoryIndex, fieldKey, typedValue) {
  const normalizedValue = normalizeSearchText(typedValue);
  const entry = categoryIndex.find(
    (candidate) =>
      candidate.field.key === fieldKey && candidate.normalizedValue === normalizedValue,
  );
  return entry ? entry.value : typedValue.trim();
}

/**
 * Find category values that start with the typed text.
 * Values that are the same as the typed text come first. Then the order is the category order.
 * @param {CategoryEntry[]} categoryIndex
 * @param {string} typedText
 * @param {number} [limit]
 * @returns {CategorySuggestion[]}
 */
export function findCategorySuggestions(
  categoryIndex,
  typedText,
  limit = DEFAULT_CATEGORY_SUGGESTION_LIMIT,
) {
  const typedForms = createTypedForms(typedText);
  if (typedForms.length === 0) {
    return [];
  }

  const isSameAsTyped = (entry) => typedForms.includes(entry.normalizedValue);
  const compareSuggestions = (first, second) => {
    const sameAsTypedDifference =
      Number(isSameAsTyped(second.entry)) - Number(isSameAsTyped(first.entry));
    if (sameAsTypedDifference !== 0) {
      return sameAsTypedDifference;
    }
    if (first.entry.field !== second.entry.field) {
      return first.index - second.index;
    }
    return first.entry.value.localeCompare(second.entry.value, "en", {
      numeric: true,
      sensitivity: "base",
    });
  };

  return categoryIndex
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => startsWithTypedText(entry.searchKeys, typedForms))
    .sort(compareSuggestions)
    .slice(0, limit)
    .map(({ entry }) => ({
      kind: "category",
      field: entry.field,
      value: entry.value,
      tubeCount: countModelCodes(findCategoryMatches(categoryIndex, entry.field.key, entry.value)),
    }));
}
