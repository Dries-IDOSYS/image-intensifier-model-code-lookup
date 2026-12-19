/*
 * Numeric values in data/tubes/photonis.csv.
 *
 * A numeric cell has one of these forms:
 *   30               exact value
 *   Over 72          minimum value
 *   Less than 0.20   maximum value
 *   16000 to 22000   range
 *
 * Numbers have no thousands separator. A point or a comma is the decimal mark.
 * A comma before exactly 3 digits is not accepted: "16,000" can be 16000 or 16.
 */

const NUMBER = String.raw`(\d+(?:\.\d+|,(?!\d{3}\b)\d+)?)`;
const VALUE_PATTERNS = Object.freeze([
  { kind: "exact", pattern: new RegExp(`^${NUMBER}$`) },
  { kind: "minimum", pattern: new RegExp(`^over\\s+${NUMBER}$`, "i") },
  { kind: "maximum", pattern: new RegExp(`^less\\s+than\\s+${NUMBER}$`, "i") },
  { kind: "range", pattern: new RegExp(`^${NUMBER}\\s+to\\s+${NUMBER}$`, "i") },
]);

const NO_BREAK_SPACE = "\u00A0";
const significantNumberFormat = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 3 });

/**
 * @typedef {{ kind: "exact" | "minimum" | "maximum" | "range", numberTexts: string[] }} NumericValue
 * numberTexts keep the digits from the CSV, with a point as the decimal mark.
 */

/**
 * Read a numeric cell. Returns null when the text has an unknown form.
 * @param {string} text
 * @returns {NumericValue | null}
 */
export function parseNumericValue(text) {
  const trimmedText = String(text).trim();
  for (const { kind, pattern } of VALUE_PATTERNS) {
    const match = trimmedText.match(pattern);
    if (match) {
      const numberTexts = match.slice(1).map((numberText) => numberText.replace(",", "."));
      return { kind, numberTexts };
    }
  }
  return null;
}

/**
 * Add thousands separators and keep the decimals from the CSV: "16000" → "16,000", "0.20" → "0.20".
 * @param {string} numberText
 * @returns {string}
 */
export function formatNumberText(numberText) {
  const [integerPart, decimalPart] = numberText.split(".");
  const groupedIntegerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimalPart === undefined ? groupedIntegerPart : `${groupedIntegerPart}.${decimalPart}`;
}

/**
 * Write a numeric value with its words and its unit.
 * @param {NumericValue} numericValue
 * @param {string[]} formattedNumbers
 * @param {string} [unit]
 * @returns {string}
 */
function composeValueText(numericValue, formattedNumbers, unit) {
  const [firstNumber, secondNumber] = formattedNumbers;
  const valueTexts = {
    exact: firstNumber,
    minimum: `Over ${firstNumber}`,
    maximum: `Less than ${firstNumber}`,
    range: `${firstNumber} to ${secondNumber}`,
  };
  const valueText = valueTexts[numericValue.kind];
  return unit ? `${valueText}${NO_BREAK_SPACE}${unit}` : valueText;
}

/**
 * Make the text for a cell on the page.
 * A numeric field gets thousands separators and its unit.
 * A text field, or a numeric value with an unknown form, stays as it is.
 * @param {{ isNumeric?: boolean, unit?: string }} field
 * @param {string} cellText
 * @returns {string}
 */
export function formatFieldValue(field, cellText) {
  const trimmedText = String(cellText ?? "").trim();
  if (!field.isNumeric || trimmedText === "") {
    return trimmedText;
  }
  const numericValue = parseNumericValue(trimmedText);
  if (!numericValue) {
    return trimmedText;
  }
  return composeValueText(numericValue, numericValue.numberTexts.map(formatNumberText), field.unit);
}

/**
 * Make the text for the converted value, rounded to 3 significant digits.
 * Returns empty text when the cell is empty or has an unknown form.
 * @param {{ conversion: { unit: string, factor: number } }} field
 * @param {string} cellText
 * @returns {string}
 */
export function formatConvertedValue(field, cellText) {
  const numericValue = parseNumericValue(String(cellText ?? ""));
  if (!numericValue) {
    return "";
  }
  const convertedNumbers = numericValue.numberTexts.map((numberText) =>
    significantNumberFormat.format(Number(numberText) * field.conversion.factor),
  );
  return composeValueText(numericValue, convertedNumbers, field.conversion.unit);
}
