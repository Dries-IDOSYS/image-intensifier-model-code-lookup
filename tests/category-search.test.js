import { test } from "node:test";
import assert from "node:assert/strict";
import {
  countModelCodes,
  createCategoryIndex,
  createSearchKeys,
  findCategoryMatches,
  findCategorySuggestions,
  findDataValue,
  normalizeSearchText,
} from "../js/category-search.js";

// Test data only. These codes and values are not real tubes.
const testRecords = [
  { manufacturer: "Alpha", modelCode: "TA1", family: "NOVA", format: "MX-100", color: "Green" },
  { manufacturer: "Alpha", modelCode: "TA2", family: "NOVA+", format: "MX-100", color: "green" },
  { manufacturer: "Alpha", modelCode: "TA3", family: "NOVA14", format: "16 mm compact" },
  { manufacturer: "Alpha-Beta", modelCode: "TA4", family: "NOVA14+", phosphorType: "P10/P20" },
  { manufacturer: "Beta", modelCode: "TB1", family: "OPS.2", phosphorType: "P20" },
  { manufacturer: "Beta", modelCode: "TB2", specificationVersion: "Old", family: "XD-4" },
  { manufacturer: "Beta", modelCode: "TB2", specificationVersion: "New", family: "XD-4" },
];

const categoryIndex = createCategoryIndex(testRecords);

const suggestedValues = (typedText) =>
  findCategorySuggestions(categoryIndex, typedText, 20).map(
    (suggestion) => `${suggestion.field.label}: ${suggestion.value}`,
  );

const matchedCodes = (fieldKey, typedValue) =>
  findCategoryMatches(categoryIndex, fieldKey, typedValue)
    .map((record) => record.modelCode)
    .sort();

test("normalizes case, spaces, dashes, dots, slashes and the word plus", () => {
  for (const typedText of ["NOVA+", "nova +", "Nova plus", "NOVA-PLUS", "novaplus"]) {
    assert.equal(normalizeSearchText(typedText), "NOVA+");
  }
  assert.equal(normalizeSearchText("MX-868"), "MX868");
  assert.equal(normalizeSearchText("mx 868"), "MX868");
  assert.equal(normalizeSearchText("OPS.4"), "OPS4");
  assert.equal(normalizeSearchText("P22/P43"), "P22P43");
  assert.equal(normalizeSearchText("Vérde"), "VERDE");
});

test("makes search keys for the full value and for words of 2 or more characters", () => {
  assert.deepEqual(createSearchKeys("16 mm compact"), ["16MMCOMPACT", "MMCOMPACT", "COMPACT"]);
  assert.deepEqual(createSearchKeys("P10/P20"), ["P10P20", "P20"]);
  assert.deepEqual(createSearchKeys("XD-4"), ["XD4"]);
});

test("merges values that are different only in their form", () => {
  const colorEntries = categoryIndex.filter((entry) => entry.field.key === "color");
  assert.equal(colorEntries.length, 1);
  assert.equal(colorEntries[0].value, "Green");
  assert.equal(colorEntries[0].tubeRecords.length, 2);
});

test("a family name finds all families that start with it", () => {
  assert.deepEqual(matchedCodes("family", "nova"), ["TA1", "TA2", "TA3", "TA4"]);
  assert.deepEqual(matchedCodes("family", "Nova 14"), ["TA3", "TA4"]);
  assert.deepEqual(matchedCodes("family", "NOVA14 plus"), ["TA4"]);
  assert.deepEqual(matchedCodes("family", "nova+"), ["TA2"]);
});

test("finds values with other spellings", () => {
  assert.deepEqual(matchedCodes("format", "mx100"), ["TA1", "TA2"]);
  assert.deepEqual(matchedCodes("format", "16"), ["TA3"]);
  assert.deepEqual(matchedCodes("format", "compact"), ["TA3"]);
  assert.deepEqual(matchedCodes("family", "ops2"), ["TB1"]);
  assert.deepEqual(matchedCodes("family", "XD 4"), ["TB2", "TB2"]);
});

test("a tube list uses the start of the full value, and words only when nothing starts with it", () => {
  assert.deepEqual(matchedCodes("manufacturer", "beta"), ["TB1", "TB2", "TB2"]);
  assert.deepEqual(matchedCodes("manufacturer", "alpha"), ["TA1", "TA2", "TA3", "TA4"]);
});

test("a value with a slash is in the tube list of each part", () => {
  assert.deepEqual(matchedCodes("phosphorType", "P20"), ["TA4", "TB1"]);
  assert.deepEqual(matchedCodes("phosphorType", "P10"), ["TA4"]);
  assert.deepEqual(matchedCodes("phosphorType", "p10/p20"), ["TA4"]);
});

test("finds a plus that the user did not type fully yet", () => {
  assert.deepEqual(matchedCodes("family", "NOVA PL"), ["TA2"]);
  assert.deepEqual(suggestedValues("nova14 plu"), ["Family: NOVA14+"]);
});

test("suggests the same value first, then in category order", () => {
  assert.deepEqual(suggestedValues("nova14"), ["Family: NOVA14", "Family: NOVA14+"]);
  assert.deepEqual(suggestedValues("p20"), ["Phosphor type: P20", "Phosphor type: P10/P20"]);
  assert.deepEqual(suggestedValues("beta"), ["Brand: Beta", "Brand: Alpha-Beta"]);
  assert.deepEqual(suggestedValues("al"), ["Brand: Alpha", "Brand: Alpha-Beta"]);
});

test("counts each model code once in a suggestion", () => {
  const [suggestion] = findCategorySuggestions(categoryIndex, "XD4");
  assert.equal(suggestion.value, "XD-4");
  assert.equal(suggestion.tubeCount, 1);
  assert.equal(countModelCodes(testRecords), 6);
});

test("limits the suggestions and gives none for an empty text", () => {
  assert.equal(findCategorySuggestions(categoryIndex, "n", 2).length, 2);
  assert.deepEqual(findCategorySuggestions(categoryIndex, " - "), []);
  assert.deepEqual(findCategoryMatches(categoryIndex, "family", ""), []);
});

test("finds the value as the data writes it", () => {
  assert.equal(findDataValue(categoryIndex, "family", "nova plus"), "NOVA+");
  assert.equal(findDataValue(categoryIndex, "family", " nov "), "nov");
});

test("finds a short name in parentheses", () => {
  const records = [{ manufacturer: "Alpha", modelCode: "TA5", family: "Test Name-2 (TN-2)" }];
  const index = createCategoryIndex(records);
  assert.deepEqual(
    findCategorySuggestions(index, "TN-2").map((suggestion) => suggestion.value),
    ["Test Name-2 (TN-2)"],
  );
  assert.equal(normalizeSearchText("Test (TN-2)"), "TESTTN2");
});

test("reads the values with the given function", () => {
  const records = [{ manufacturer: "Alpha", modelCode: "TA6" }];
  const readValue = (record, key) => (key === "family" ? "NOVA" : record[key]);
  const index = createCategoryIndex(records, undefined, readValue);
  assert.deepEqual(
    findCategoryMatches(index, "family", "nova").map((record) => record.modelCode),
    ["TA6"],
  );
});

test("a brand with a slash is in the brand list and suggestions of each manufacturer", () => {
  const sharedRecords = [
    { manufacturer: "Alpha-Beta", modelCode: "TS1" },
    { manufacturer: "Alpha / Beta", modelCode: "TS2" },
    { manufacturer: "Beta", modelCode: "TS3" },
    { manufacturer: "Beta / Gamma", modelCode: "TS4" },
  ];
  const sharedIndex = createCategoryIndex(sharedRecords);
  const brandCodes = (typedValue) =>
    findCategoryMatches(sharedIndex, "manufacturer", typedValue)
      .map((record) => record.modelCode)
      .sort();
  assert.deepEqual(brandCodes("Alpha"), ["TS1", "TS2"]);
  assert.deepEqual(brandCodes("Beta"), ["TS2", "TS3", "TS4"]);
  assert.deepEqual(brandCodes("Gamma"), ["TS4"]);
  assert.deepEqual(brandCodes("Alpha-Beta"), ["TS1"]);
  assert.deepEqual(
    findCategorySuggestions(sharedIndex, "Beta").map((suggestion) => [
      suggestion.value,
      suggestion.tubeCount,
    ]),
    // "Alpha-Beta" is a suggestion because a word inside it matches.
    [
      ["Beta", 3],
      ["Alpha-Beta", 1],
    ],
  );
  assert.deepEqual(
    findCategorySuggestions(sharedIndex, "A").map((suggestion) => suggestion.value),
    ["Alpha", "Alpha-Beta"],
  );
});

test("lists a record once when two of its values match", () => {
  const sharedIndex = createCategoryIndex([{ manufacturer: "Delta / Delphi", modelCode: "TS5" }]);
  assert.equal(findCategoryMatches(sharedIndex, "manufacturer", "Del").length, 1);
});
