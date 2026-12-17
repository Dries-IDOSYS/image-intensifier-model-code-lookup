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
 * Rows in the "Code explanation" table.
 * Some values come from the CSV, see CODE_EXPLANATION_CSV_KEYS.
 * The decoder will supply the other values in a later version.
 * A value from the sheet always has priority over a value from the decoder.
 */
export const CODE_EXPLANATION_FIELDS = Object.freeze([
  { key: "brand", label: "Brand" },
  { key: "colour", label: "Colour" },
  { key: "family", label: "Family" },
  { key: "modelNumber", label: "Model number" },
  { key: "image", label: "Image" },
  { key: "flag", label: "Flag" },
  { key: "suffix", label: "Suffix" },
  { key: "variant", label: "Variant" },
  { key: "autoGating", label: "Auto-gating" },
  { key: "format", label: "Format" },
  { key: "outputWindow", label: "Output window", isNumeric: true, unit: "mm" },
  { key: "interface", label: "Interface" },
]);

/**
 * "Code explanation" values that the owner writes in data/tubes.csv, in CSV column order.
 * autoGating must be "Yes" or "No". outputWindow is a value in mm, see js/numeric-value.js.
 * The other columns are text as the sheet shows it.
 */
export const CODE_EXPLANATION_CSV_KEYS = Object.freeze([
  "family",
  "colour",
  "format",
  "autoGating",
  "outputWindow",
]);

/** Rows in the "Code explanation" table that come from data/tubes.csv. */
export const CODE_EXPLANATION_CSV_FIELDS = Object.freeze(
  CODE_EXPLANATION_FIELDS.filter((field) => CODE_EXPLANATION_CSV_KEYS.includes(field.key)),
);

/** Permitted values in the "autoGating" column. */
export const AUTO_GATING_VALUES = Object.freeze(["Yes", "No"]);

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
  { key: "egacType", label: "EGAC type" },
  // Text with its unit in the value: the unit can be V or Ω.
  { key: "egacRange", label: "EGAC range" },
  { key: "introductionDate", label: "Introduction date" },
  { key: "source", label: "Source" },
]);

/**
 * Rows in the "Sheeted specification" table: the brand first, then the sheet values.
 * The brand comes from the "manufacturer" column.
 */
export const SPECIFICATION_TABLE_FIELDS = Object.freeze([
  { key: "manufacturer", label: "Brand" },
  ...SHEETED_SPECIFICATION_FIELDS,
]);

/**
 * Columns in the "All known tubes" list.
 * Family, colour and format come from data/tubes.csv. The decoder will fill empty values later.
 */
export const TUBE_LIST_FIELDS = Object.freeze([
  { key: "manufacturer", label: "Brand" },
  { key: "modelCode", label: "Model code" },
  { key: "family", label: "Family" },
  { key: "colour", label: "Colour" },
  { key: "format", label: "Format" },
]);

/**
 * Categories that the search field finds, in the order of the suggestions.
 * urlParameter is the name in the page address, for example "?family=ECHO".
 * To make a new category searchable, add one line here.
 */
export const SEARCHABLE_CATEGORY_FIELDS = Object.freeze([
  { key: "manufacturer", label: "Brand", urlParameter: "brand" },
  { key: "family", label: "Family", urlParameter: "family" },
  { key: "colour", label: "Colour", urlParameter: "colour" },
  { key: "format", label: "Format", urlParameter: "format" },
  { key: "phosphorType", label: "Phosphor type", urlParameter: "phosphor" },
]);

/** All columns in data/tubes.csv, in order. */
export const CSV_COLUMNS = Object.freeze([
  ...IDENTITY_FIELDS.map((field) => field.key),
  ...CODE_EXPLANATION_CSV_KEYS,
  ...SHEETED_SPECIFICATION_FIELDS.map((field) => field.key),
]);

/** Columns that must have a value in each row. */
export const REQUIRED_COLUMNS = Object.freeze(["manufacturer", "modelCode"]);
