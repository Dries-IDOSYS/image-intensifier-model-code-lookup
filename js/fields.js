/*
 * Field definitions.
 * The key is the column name in data/tubes.csv.
 * The label is the text on the page.
 */

/** Columns that identify one tube record. */
export const IDENTITY_FIELDS = Object.freeze([
  { key: "manufacturer", label: "Manufacturer" },
  { key: "modelCode", label: "Model code" },
  { key: "specificationVersion", label: "Specification version" },
]);

/**
 * Rows in the "Code" table, in page order.
 * Brand comes from data/tubes.csv. The decoder (js/decoder.js) supplies image, flag,
 * series number and suffix. Family, color, auto-gating and format come from data/tubes.csv,
 * and the decoder fills an empty value. A value from the sheet always has priority.
 * The output window row shows the decoded value only when the sheet has no output window.
 */
export const CODE_FIELDS = Object.freeze([
  { key: "manufacturer", label: "Brand" },
  { key: "family", label: "Family" },
  { key: "color", label: "Color" },
  { key: "autoGating", label: "Auto-gating" },
  { key: "image", label: "Image" },
  { key: "flag", label: "Flag" },
  { key: "seriesNumber", label: "Series number" },
  { key: "suffix", label: "Suffix" },
  { key: "format", label: "Format" },
  { key: "outputWindow", label: "Output window", isNumeric: true, unit: "mm" },
]);

/**
 * Labels of the code parts in the code breakdown below the search field, in code order.
 * The labels agree with the "Code" table. The prefix is the letters before the digits.
 */
export const CODE_PART_FIELDS = Object.freeze([
  { key: "prefix", label: "Prefix" },
  { key: "family", label: "Family" },
  { key: "image", label: "Image" },
  { key: "flag", label: "Flag" },
  { key: "seriesNumber", label: "Series number" },
  { key: "suffix", label: "Suffix" },
]);

/**
 * Columns after the identity columns in data/tubes.csv, in CSV column order.
 * The sheet value of outputWindow shows in "Specification", but its CSV column stays here.
 */
const CODE_CSV_KEYS = Object.freeze(["family", "color", "format", "autoGating", "outputWindow"]);

/**
 * Columns that permit only some values. Other values give a console warning.
 * Only green and white phosphor screens are in modern tubes.
 */
export const PERMITTED_VALUES = Object.freeze({
  color: Object.freeze(["Green", "White"]),
  autoGating: Object.freeze(["Yes", "No"]),
});

/**
 * Values from the manufacturer test sheet. These come from data/tubes.csv.
 *
 * isNumeric: the CSV cell has a number value, see js/numeric-value.js.
 * unit: the metric unit that the page shows after the value.
 * conversion: an extra row with the value in a different unit.
 */
export const SHEETED_SPECIFICATION_FIELDS = Object.freeze([
  { key: "phosphorType", label: "Phosphor type" },
  { key: "signalToNoiseRatio", label: "Signal-to-noise ratio", isNumeric: true },
  { key: "resolution", label: "Resolution", isNumeric: true, unit: "lp/mm" },
  { key: "figureOfMerit", label: "FOM", isNumeric: true },
  {
    key: "gain",
    label: "Gain",
    isNumeric: true,
    unit: "cd/m²/lx",
    // 1 fL = 1/π cd/ft² and 1 fc = 1 lm/ft². Thus 1 cd/m²/lx = π fL/fc.
    conversion: { label: "Gain (imperial)", unit: "fL/fc", factor: Math.PI },
  },
  { key: "equivalentBackgroundIllumination", label: "EBI", isNumeric: true, unit: "µlx" },
  { key: "halo", label: "Halo", isNumeric: true, unit: "mm" },
  { key: "usefulCathodeDiameter", label: "Useful cathode diameter", isNumeric: true, unit: "mm" },
  { key: "outputWindow", label: "Output window", isNumeric: true, unit: "mm" },
  { key: "egacType", label: "EGAC type" },
  // Text with its unit in the value: the unit can be V or Ω.
  { key: "egacRange", label: "EGAC range" },
  { key: "introductionDate", label: "Introduction date" },
  { key: "source", label: "Source" },
]);

/** Rows in the "Specification" table: only the values from the test sheet. */
export const SPECIFICATION_TABLE_FIELDS = SHEETED_SPECIFICATION_FIELDS;

/**
 * Columns in the tube list of a category.
 * Family, color and format come from data/tubes.csv. The decoder fills an empty value.
 */
export const TUBE_LIST_FIELDS = Object.freeze([
  { key: "manufacturer", label: "Brand" },
  { key: "modelCode", label: "Model code" },
  { key: "family", label: "Family" },
  { key: "color", label: "Color" },
  { key: "format", label: "Format" },
]);

/** Columns in the "All known tubes" list (v0.7.15). */
export const ALL_TUBES_LIST_FIELDS = Object.freeze([
  { key: "manufacturer", label: "Brand" },
  { key: "modelCode", label: "Model code" },
  { key: "family", label: "Family" },
]);

/**
 * Categories that the search field finds, in the order of the suggestions.
 * urlParameter is the name in the page address, for example "?family=ECHO".
 * splitsValueList: each part of a value with a slash is a separate value, for example "Photonis/DEP".
 * To make a new category searchable, add one line here.
 */
export const SEARCHABLE_CATEGORY_FIELDS = Object.freeze([
  { key: "manufacturer", label: "Brand", urlParameter: "brand", splitsValueList: true },
  { key: "family", label: "Family", urlParameter: "family" },
  { key: "color", label: "Color", urlParameter: "color" },
  { key: "format", label: "Format", urlParameter: "format" },
  { key: "phosphorType", label: "Phosphor type", urlParameter: "phosphor" },
]);

/** All columns in data/tubes.csv, in order. */
export const CSV_COLUMNS = Object.freeze([
  ...IDENTITY_FIELDS.map((field) => field.key),
  ...CODE_CSV_KEYS,
  ...SHEETED_SPECIFICATION_FIELDS.map((field) => field.key).filter(
    (key) => !CODE_CSV_KEYS.includes(key),
  ),
]);

/** Columns that must have a value in each row. */
export const REQUIRED_COLUMNS = Object.freeze(["manufacturer", "modelCode"]);
