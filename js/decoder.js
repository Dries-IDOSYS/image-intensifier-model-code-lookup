/*
 * Model code decoder.
 * Reads a model code and gives values for the "Code" table.
 * The owner designs the rules. They are in the owner's document "Decoder rules", tab "Rules".
 * A value from the sheet always has priority. The decoder fills only empty values.
 * This module has no DOM code, so the tests can use it directly.
 *
 * Two code formats exist:
 *   Legacy format 12-34-5-6-7(8), for example XX2540BP = XX-25-4-0-BP.
 *     12 = letters, 34 = family, 5 = image, 6 = flag, 7(8) = suffix.
 *   Modern format prefix-series number-suffix, for example ZBG1577C = ZBG-1577-C.
 */

import { splitManufacturers } from "./manufacturer.js";
import { normalizeModelCode } from "./normalize-code.js";
import { parseNumericValue } from "./numeric-value.js";

/**
 * @typedef {"certain" | "uncertain"} Certainty
 * @typedef {{ value: string, codePart: string, certainty: Certainty }} DecodedValue
 * @typedef {{
 *   codeFormat: "legacy" | "old-legacy" | "modern" | "unknown",
 *   values: Record<string, DecodedValue>,
 *   absentKeys: string[],
 * }} DecodeResult
 * absentKeys: the "Code" table rows that this code format does not have.
 * @typedef {{
 *   text: string,
 *   source: "sheet" | "decoder" | "none",
 *   certainty?: Certainty,
 *   codePart?: string,
 * }} FieldValue
 */

/** Manufacturers whose codes follow these rules. DEDAL makes Photonis tubes under license. */
const DECODED_MANUFACTURERS = Object.freeze(["PHOTONIS", "PHOTONIS-DEP", "DEP", "DEDAL"]);

// Legacy format: "X", a letter, 2 family digits, the image digit, the flag digit and the suffix.
const LEGACY_PATTERN = /^X([A-Z])(\d{2})(\d)(\d)(.*)$/;
// Modern format: family letter, optional middle letter, color letter, series number and suffix.
const MODERN_PATTERN = /^([RZ])([A-Z]?)([A-Z])(\d{4})(.*)$/;
// A "/" in a legacy code marks an old coding. Positions 5 and 6 then do not follow the rules.
const OLD_CODING_MARK = "/";
const WHITESPACE = /\s/g;

/** Legacy position 2: the color or the format. The code then does not show the color. */
const LEGACY_LETTERS = Object.freeze({
  X: { key: "color", value: "Green" },
  W: { key: "color", value: "White" },
  S: { key: "format", value: "16mm compact" },
  // Pigtail tubes are MX-11769 tubes.
  L: { key: "format", value: "MX-11769", certainty: "uncertain" },
});

/** Legacy positions 3 and 4: the family. */
const LEGACY_FAMILIES = Object.freeze({
  "00": "Fallout",
  14: "Standard Gen II",
  16: "Super Generation (Supergen)",
  18: "Hypergen (XH72)",
  19: "Super High Definition-3 (SHD-3)",
  20: "XD-4",
  25: "XR5",
  30: "4G",
  31: "4G (higher specification than 30)",
  32: "4G+",
});

/** In an old coding, only these family values are certain. */
const OLD_CODING_CERTAIN_FAMILIES = Object.freeze(["16", "18"]);

/** Families with auto-gating. Some XD-4 tubes (20) have it and some do not, so 20 gets no value. */
const AUTO_GATING_FAMILIES = Object.freeze(["25", "30", "31", "32"]);

/** Legacy position 5: the image. */
const LEGACY_IMAGES = Object.freeze({ 4: "Inverting", 5: "Non-inverting" });

/** Legacy position 6: the flag. */
const LEGACY_FLAGS = Object.freeze({ 0: "Full specification series", 1: "Fallout" });

/** Legacy output window from position 2. Pigtail tubes always have an 18 mm output window. */
const LEGACY_LETTER_OUTPUT_WINDOWS = Object.freeze({
  S: { value: "16" },
  L: { value: "18", certainty: "uncertain" },
});

/** Legacy letters that give an 18 mm output window with flag 0. */
const STANDARD_LEGACY_LETTERS = Object.freeze(["X", "W"]);
const FULL_SPECIFICATION_FLAG = "0";
const STANDARD_OUTPUT_WINDOW = "18";

/**
 * Known suffix meanings. A suffix meaning depends on the base code, so the key is the full code.
 * The keys are normalized codes, see js/normalize-code.js.
 */
const SUFFIX_MEANINGS = Object.freeze({
  XX2540BP: "Golden Bullet high-gain contract",
  XX2540B: "Golden Bullet, aviator",
  XX2040CX: "Golden Bullet, aviator",
});

/**
 * Modern code types, from the family letter and the optional middle letter.
 * plusGrade: the "+" grade applies when the sheet values reach both minimum values.
 */
const MODERN_TYPES = Object.freeze({
  R: {
    family: "OPS.4",
    familyCodePart: "R",
    outputWindow: "18",
    plusGrade: { minimumSignalToNoiseRatio: 27, minimumFigureOfMerit: 2100 },
  },
  Z: {
    family: "ECHO",
    familyCodePart: "Z",
    outputWindow: "18",
    plusGrade: { minimumSignalToNoiseRatio: 25, minimumFigureOfMerit: 2200 },
  },
  ZB: {
    family: "ECHO14",
    familyCodePart: "ZB",
    outputWindow: "14",
    plusGrade: { minimumSignalToNoiseRatio: 23, minimumFigureOfMerit: 1800 },
  },
  // No "+" rule for the 16mm compact ECHO.
  ZS: { family: "ECHO", familyCodePart: "Z", outputWindow: "16", format: "16mm compact" },
});

/** Modern last prefix letter: the color. */
const MODERN_COLORS = Object.freeze({ G: "Green", W: "White" });

/** All modern codes have auto-gating. */
const MODERN_AUTO_GATING = "Yes";

/** A code with the legacy or the modern format is a Photonis code. */
const CODE_FORMAT_BRAND = "Photonis";

/** "Code" table rows that also have a CSV column. The console reports a difference. */
const COMPARED_KEYS = Object.freeze(["family", "color", "format", "autoGating", "outputWindow"]);

// A family name with a short name in parentheses, for example "Super Generation (Supergen)".
const SHORT_NAME_PATTERN = /^(.+?)\s*\(([^\s()]+)\)$/;
// A family name with a description in parentheses, for example "4G (higher specification than 30)".
const DESCRIPTION_PATTERN = /^(.+?)\s*\(.+\)$/;
const PLUS_GRADE_MARK = "+";

/**
 * Full family names, found by the short name or by the name before the parentheses.
 * For example "SHD-3" and "Super High Definition-3" give "Super High Definition-3 (SHD-3)".
 * Keys are in uppercase.
 */
const FULL_FAMILY_NAMES = new Map(
  Object.values(LEGACY_FAMILIES).flatMap((fullName) => {
    const shortNameMatch = fullName.match(SHORT_NAME_PATTERN);
    if (!shortNameMatch) {
      return [];
    }
    const [, nameBeforeParentheses, shortName] = shortNameMatch;
    return [
      [shortName.toUpperCase(), fullName],
      [nameBeforeParentheses.toUpperCase(), fullName],
    ];
  }),
);

/**
 * Make one decoded value.
 * @param {string} value
 * @param {string} codePart The part of the code that gives the value.
 * @param {Certainty} [certainty]
 * @returns {DecodedValue}
 */
function createDecodedValue(value, codePart, certainty = "certain") {
  return { value, codePart, certainty };
}

/**
 * Make the result for a code that the rules cannot read.
 * @returns {DecodeResult}
 */
function createUnknownResult() {
  return { codeFormat: "unknown", values: {}, absentKeys: [] };
}

/**
 * Find out if an object has its own property with this key.
 * @param {object} table
 * @param {string} key
 * @returns {boolean}
 */
function hasRule(table, key) {
  return Object.hasOwn(table, key);
}

/**
 * Find the output window of a legacy code.
 * @param {string} letter Position 2.
 * @param {string} flagDigit Position 6.
 * @param {boolean} isOldCoding
 * @returns {DecodedValue | null}
 */
function findLegacyOutputWindow(letter, flagDigit, isOldCoding) {
  if (hasRule(LEGACY_LETTER_OUTPUT_WINDOWS, letter)) {
    const { value, certainty } = LEGACY_LETTER_OUTPUT_WINDOWS[letter];
    return createDecodedValue(value, `X${letter}`, certainty);
  }
  const isStandardLetter = STANDARD_LEGACY_LETTERS.includes(letter);
  if (!isOldCoding && isStandardLetter && flagDigit === FULL_SPECIFICATION_FLAG) {
    return createDecodedValue(STANDARD_OUTPUT_WINDOW, flagDigit);
  }
  return null;
}

/**
 * Make the suffix value. A known suffix shows its meaning, and the suffix becomes the code part.
 * @param {string} modelCode
 * @param {string} suffix
 * @returns {DecodedValue}
 */
function createSuffixValue(modelCode, suffix) {
  const normalizedCode = normalizeModelCode(modelCode);
  const meaning = hasRule(SUFFIX_MEANINGS, normalizedCode) ? SUFFIX_MEANINGS[normalizedCode] : "";
  return createDecodedValue(meaning || suffix, suffix);
}

/**
 * Read a legacy code. Returns null when the code does not have the legacy format.
 * @param {string} modelCode Uppercase, without spaces.
 * @returns {DecodeResult | null}
 */
function decodeLegacyCode(modelCode) {
  const match = modelCode.match(LEGACY_PATTERN);
  if (!match) {
    return null;
  }
  const [, letter, familyDigits, imageDigit, flagDigit, suffix] = match;
  const isOldCoding = modelCode.includes(OLD_CODING_MARK);
  const values = {};

  if (hasRule(LEGACY_LETTERS, letter)) {
    const { key, value, certainty } = LEGACY_LETTERS[letter];
    values[key] = createDecodedValue(value, `X${letter}`, certainty);
  }
  if (hasRule(LEGACY_FAMILIES, familyDigits)) {
    const isCertain = !isOldCoding || OLD_CODING_CERTAIN_FAMILIES.includes(familyDigits);
    values.family = createDecodedValue(
      LEGACY_FAMILIES[familyDigits],
      familyDigits,
      isCertain ? "certain" : "uncertain",
    );
  }
  if (!isOldCoding) {
    if (AUTO_GATING_FAMILIES.includes(familyDigits)) {
      values.autoGating = createDecodedValue("Yes", familyDigits);
    }
    if (hasRule(LEGACY_IMAGES, imageDigit)) {
      values.image = createDecodedValue(LEGACY_IMAGES[imageDigit], imageDigit);
    }
    if (hasRule(LEGACY_FLAGS, flagDigit)) {
      values.flag = createDecodedValue(LEGACY_FLAGS[flagDigit], flagDigit);
    }
  }
  const outputWindow = findLegacyOutputWindow(letter, flagDigit, isOldCoding);
  if (outputWindow) {
    values.outputWindow = outputWindow;
  }
  if (suffix) {
    values.suffix = createSuffixValue(modelCode, suffix);
  }
  values.manufacturer = createDecodedValue(
    CODE_FORMAT_BRAND,
    `X${letter}${familyDigits}${imageDigit}${flagDigit}`,
  );

  return {
    codeFormat: isOldCoding ? "old-legacy" : "legacy",
    values,
    absentKeys: suffix ? ["seriesNumber"] : ["seriesNumber", "suffix"],
  };
}

/**
 * Read the lower limit of a numeric sheet value: "Over 25" and "25 to 30" give 25.
 * "Less than" values have no lower limit.
 * @param {string | undefined} cellText
 * @returns {number | null}
 */
function readLowerLimit(cellText) {
  const numericValue = parseNumericValue(cellText ?? "");
  if (!numericValue || numericValue.kind === "maximum") {
    return null;
  }
  return Number(numericValue.numberTexts[0]);
}

/**
 * Find out if the sheet values reach the "+" grade. Both values must reach their minimum.
 * @param {{ minimumSignalToNoiseRatio: number, minimumFigureOfMerit: number }} plusGrade
 * @param {Record<string, string>} sheetRecord
 * @returns {boolean}
 */
function hasPlusGrade(plusGrade, sheetRecord) {
  const signalToNoiseRatio = readLowerLimit(sheetRecord.signalToNoiseRatio);
  const figureOfMerit = readLowerLimit(sheetRecord.figureOfMerit);
  return (
    signalToNoiseRatio !== null &&
    figureOfMerit !== null &&
    signalToNoiseRatio >= plusGrade.minimumSignalToNoiseRatio &&
    figureOfMerit >= plusGrade.minimumFigureOfMerit
  );
}

/**
 * Read a modern code. Returns null when the code does not have the modern format.
 * @param {string} modelCode Uppercase, without spaces.
 * @param {Record<string, string>} sheetRecord The sheet values, for the "+" grade.
 * @returns {DecodeResult | null}
 */
function decodeModernCode(modelCode, sheetRecord) {
  const match = modelCode.match(MODERN_PATTERN);
  if (!match) {
    return null;
  }
  const [, familyLetter, middleLetter, colorLetter, seriesNumber, suffix] = match;
  const typeKey = familyLetter + middleLetter;
  const values = {};

  if (hasRule(MODERN_TYPES, typeKey)) {
    const modernType = MODERN_TYPES[typeKey];
    const isPlusGrade = modernType.plusGrade && hasPlusGrade(modernType.plusGrade, sheetRecord);
    const family = isPlusGrade ? modernType.family + PLUS_GRADE_MARK : modernType.family;
    values.family = createDecodedValue(family, modernType.familyCodePart);
    values.outputWindow = createDecodedValue(modernType.outputWindow, typeKey + colorLetter);
    if (modernType.format) {
      values.format = createDecodedValue(modernType.format, typeKey);
    }
  }
  if (hasRule(MODERN_COLORS, colorLetter)) {
    values.color = createDecodedValue(MODERN_COLORS[colorLetter], colorLetter);
  }
  values.autoGating = createDecodedValue(MODERN_AUTO_GATING, familyLetter);
  values.seriesNumber = createDecodedValue(seriesNumber, seriesNumber);
  if (suffix) {
    values.suffix = createDecodedValue(suffix, suffix);
  }
  values.manufacturer = createDecodedValue(
    CODE_FORMAT_BRAND,
    familyLetter + middleLetter + colorLetter + seriesNumber,
  );

  return {
    codeFormat: "modern",
    values,
    absentKeys: suffix ? ["image", "flag"] : ["image", "flag", "suffix"],
  };
}

/**
 * Read a model code with the rules.
 * A code with dashes, for example "XX-2540-BP", is read without the dashes when necessary.
 * @param {string} modelCode
 * @param {Record<string, string>} [sheetRecord] The sheet values, for the "+" grade.
 * @returns {DecodeResult}
 */
export function decodeModelCode(modelCode, sheetRecord = {}) {
  const writtenCode = String(modelCode ?? "")
    .replace(WHITESPACE, "")
    .toUpperCase();
  const normalizedCode = normalizeModelCode(writtenCode);
  for (const code of new Set([writtenCode, normalizedCode])) {
    const result = decodeLegacyCode(code) ?? decodeModernCode(code, sheetRecord);
    if (result) {
      return result;
    }
  }
  return createUnknownResult();
}

/**
 * @typedef {{ key: string, text: string }} CodePart
 */

/**
 * Split a code into its parts, with the same formats as decodeModelCode.
 * The keys are in CODE_PART_FIELDS in js/fields.js.
 * @param {string} code Uppercase, without spaces.
 * @returns {CodePart[] | null} Null when the code does not have a known format.
 */
function splitWrittenCode(code) {
  const legacyMatch = code.match(LEGACY_PATTERN);
  if (legacyMatch) {
    const [, letter, familyDigits, imageDigit, flagDigit, suffix] = legacyMatch;
    return [
      { key: "prefix", text: `X${letter}` },
      { key: "family", text: familyDigits },
      { key: "image", text: imageDigit },
      { key: "flag", text: flagDigit },
      { key: "suffix", text: suffix },
    ];
  }
  const modernMatch = code.match(MODERN_PATTERN);
  if (modernMatch) {
    const [, familyLetter, middleLetter, colorLetter, seriesNumber, suffix] = modernMatch;
    return [
      { key: "prefix", text: familyLetter + middleLetter + colorLetter },
      { key: "seriesNumber", text: seriesNumber },
      { key: "suffix", text: suffix },
    ];
  }
  return null;
}

/**
 * Split a model code into its code parts for the code breakdown.
 * An empty suffix is not a part. A code with an unknown format gives no parts.
 * @param {string} modelCode
 * @returns {CodePart[]}
 */
export function splitModelCode(modelCode) {
  const writtenCode = String(modelCode ?? "")
    .replace(WHITESPACE, "")
    .toUpperCase();
  for (const code of new Set([writtenCode, normalizeModelCode(writtenCode)])) {
    const parts = splitWrittenCode(code);
    if (parts) {
      return parts.filter((part) => part.text !== "");
    }
  }
  return [];
}

/**
 * Find out if the rules apply to the codes of a manufacturer.
 * For a tube of two manufacturers, for example "Photonis/DEP", one of them is sufficient.
 * @param {string | undefined} manufacturer
 * @returns {boolean}
 */
export function isDecodedManufacturer(manufacturer) {
  return splitManufacturers(manufacturer).some((part) =>
    DECODED_MANUFACTURERS.includes(part.toUpperCase()),
  );
}

/**
 * Read the model code of one tube record.
 * Codes of other manufacturers get no decoded values.
 * @param {Record<string, string>} tubeRecord
 * @returns {DecodeResult}
 */
export function decodeTubeRecord(tubeRecord) {
  if (!isDecodedManufacturer(tubeRecord.manufacturer)) {
    return createUnknownResult();
  }
  return decodeModelCode(tubeRecord.modelCode, tubeRecord);
}

/**
 * Read a typed code that is not in the data.
 * The code format tells the brand, so the manufacturer is not necessary.
 * There is no sheet, so a modern code never gets the "+" grade.
 * @param {string} typedCode
 * @returns {DecodeResult}
 */
export function decodeTypedCode(typedCode) {
  return decodeModelCode(typedCode);
}

/**
 * Get the full name of a sheet family, for example "Super Generation (Supergen)" for "Supergen".
 * A family without a known short name does not change.
 * @param {string} sheetFamily
 * @returns {string}
 */
export function getFullFamilyName(sheetFamily) {
  return FULL_FAMILY_NAMES.get(sheetFamily.toUpperCase()) ?? sheetFamily;
}

/**
 * Get the value of one field: the sheet value first, then the decoded value.
 * A sheet family with a known short name shows the full name.
 * @param {Record<string, string>} tubeRecord
 * @param {DecodeResult} decodeResult
 * @param {string} key
 * @returns {FieldValue}
 */
export function resolveFieldValue(tubeRecord, decodeResult, key) {
  const sheetText = String(tubeRecord[key] ?? "").trim();
  if (sheetText !== "") {
    const text = key === "family" ? getFullFamilyName(sheetText) : sheetText;
    return { text, source: "sheet" };
  }
  const decodedValue = decodeResult.values[key];
  if (decodedValue) {
    return {
      text: decodedValue.value,
      source: "decoder",
      certainty: decodedValue.certainty,
      codePart: decodedValue.codePart,
    };
  }
  return { text: "", source: "none" };
}

/**
 * Decode all records once. Returns a function that gets the value of one field of a record.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {(tubeRecord: Record<string, string>, key: string) => FieldValue}
 */
export function createFieldValueReader(tubeRecords) {
  const decodeResults = new Map(
    tubeRecords.map((tubeRecord) => [tubeRecord, decodeTubeRecord(tubeRecord)]),
  );
  return (tubeRecord, key) =>
    resolveFieldValue(
      tubeRecord,
      decodeResults.get(tubeRecord) ?? decodeTubeRecord(tubeRecord),
      key,
    );
}

/**
 * Get the text that the category search uses. Uncertain decoded values do not count.
 * @param {FieldValue} fieldValue
 * @returns {string}
 */
export function getSearchText(fieldValue) {
  const isUncertain = fieldValue.source === "decoder" && fieldValue.certainty === "uncertain";
  return isUncertain ? "" : fieldValue.text;
}

/**
 * Find out if a sheet family agrees with a decoded family.
 * These sheet values agree with "Super High Definition-3 (SHD-3)": the full name,
 * "Super High Definition-3" and "SHD-3". "4G" agrees with "4G (higher specification than 30)".
 * A modern code does not show the "+" grade. Thus the sheet value "ECHO+" agrees with "ECHO".
 * @param {string} decodedFamily
 * @param {string} sheetFamily
 * @param {boolean} canHavePlusGrade
 * @returns {boolean}
 */
function isSameFamily(decodedFamily, sheetFamily, canHavePlusGrade) {
  const fullName = decodedFamily.toUpperCase();
  const sheetName = sheetFamily.toUpperCase();
  const names = [fullName];
  const shortNameMatch = fullName.match(SHORT_NAME_PATTERN);
  if (shortNameMatch) {
    names.push(shortNameMatch[1], shortNameMatch[2]);
  } else {
    const descriptionMatch = fullName.match(DESCRIPTION_PATTERN);
    if (descriptionMatch) {
      names.push(descriptionMatch[1]);
    }
  }
  if (canHavePlusGrade) {
    names.push(fullName + PLUS_GRADE_MARK);
  }
  return names.includes(sheetName);
}

/**
 * Find out if a sheet value agrees with a decoded value.
 * @param {string} key
 * @param {string} decodedText
 * @param {string} sheetText
 * @param {DecodeResult} decodeResult
 * @returns {boolean}
 */
function isSameValue(key, decodedText, sheetText, decodeResult) {
  if (key === "family") {
    return isSameFamily(decodedText, sheetText, decodeResult.codeFormat === "modern");
  }
  if (key === "outputWindow" && Number.isFinite(Number(sheetText))) {
    return Number(sheetText) === Number(decodedText);
  }
  return decodedText.toUpperCase() === sheetText.toUpperCase();
}

/**
 * Find the sheet values that are different from the decoded values.
 * The sheet value still has priority. The messages are for the browser console.
 * @param {Record<string, string>[]} tubeRecords
 * @returns {string[]}
 */
export function findDecoderConflicts(tubeRecords) {
  const messages = [];
  for (const tubeRecord of tubeRecords) {
    const decodeResult = decodeTubeRecord(tubeRecord);
    for (const key of COMPARED_KEYS) {
      const sheetText = String(tubeRecord[key] ?? "").trim();
      const decodedValue = decodeResult.values[key];
      if (sheetText === "" || !decodedValue) {
        continue;
      }
      if (!isSameValue(key, decodedValue.value, sheetText, decodeResult)) {
        const version = tubeRecord.specificationVersion
          ? ` (${tubeRecord.specificationVersion})`
          : "";
        messages.push(
          `${tubeRecord.modelCode}${version}: the decoder gives ${key} "${decodedValue.value}", ` +
            `but the sheet has "${sheetText}". The page shows the sheet value.`,
        );
      }
    }
  }
  return messages;
}
