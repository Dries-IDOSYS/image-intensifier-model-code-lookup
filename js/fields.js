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
 * Values that the decoder gets from the model code.
 * The decoder is not part of this version. The table stays hidden.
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
  { key: "inputWindow", label: "Input window" },
  { key: "interface", label: "Interface" },
]);

/** Values from the manufacturer test sheet. These come from data/tubes.csv. */
export const SHEETED_SPECIFICATION_FIELDS = Object.freeze([
  { key: "phosphorType", label: "Phosphor type" },
  { key: "signalToNoiseRatio", label: "Signal-to-noise ratio" },
  { key: "resolution", label: "Resolution" },
  { key: "figureOfMerit", label: "FOM" },
  { key: "gain", label: "Gain" },
  { key: "equivalentBackgroundIllumination", label: "EBI" },
  { key: "halo", label: "Halo" },
  { key: "usefulCathodeDiameter", label: "Useful cathode diameter" },
  { key: "egacType", label: "EGAC type" },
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
 * Family, colour and format come from the decoder in a later version. Until then they are empty.
 */
export const TUBE_LIST_FIELDS = Object.freeze([
  { key: "manufacturer", label: "Brand" },
  { key: "modelCode", label: "Model code" },
  { key: "family", label: "Family" },
  { key: "colour", label: "Colour" },
  { key: "format", label: "Format" },
]);

/** All columns in data/tubes.csv, in order. */
export const CSV_COLUMNS = Object.freeze(
  [...IDENTITY_FIELDS, ...SHEETED_SPECIFICATION_FIELDS].map((field) => field.key),
);

/** Columns that must have a value in each row. */
export const REQUIRED_COLUMNS = Object.freeze(["manufacturer", "modelCode"]);
