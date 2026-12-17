/*
 * CSV parser (RFC 4180).
 * Accepts a comma or a semicolon as the delimiter. The header row sets the delimiter.
 * Accepts quoted values, quotes inside quotes ("") and line breaks inside quotes.
 */

const QUOTE = '"';
const SUPPORTED_DELIMITERS = [",", ";"];
const BYTE_ORDER_MARK = "\uFEFF";

/**
 * Find the delimiter from the first line.
 * The delimiter that occurs most often outside quotes wins.
 * @param {string} text
 * @returns {string}
 */
export function detectDelimiter(text) {
  const counts = new Map(SUPPORTED_DELIMITERS.map((delimiter) => [delimiter, 0]));
  let isInsideQuotes = false;

  for (const character of text) {
    if (character === QUOTE) {
      isInsideQuotes = !isInsideQuotes;
    } else if (!isInsideQuotes && (character === "\n" || character === "\r")) {
      break;
    } else if (!isInsideQuotes && counts.has(character)) {
      counts.set(character, counts.get(character) + 1);
    }
  }

  const [semicolonCount, commaCount] = [counts.get(";"), counts.get(",")];
  return semicolonCount > commaCount ? ";" : ",";
}

/**
 * Split CSV text into rows of cells.
 * @param {string} text
 * @param {string} delimiter
 * @returns {string[][]}
 */
export function parseRows(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = "";
  let isInsideQuotes = false;
  let position = 0;

  while (position < text.length) {
    const character = text[position];

    if (isInsideQuotes) {
      if (character === QUOTE && text[position + 1] === QUOTE) {
        cell += QUOTE;
        position += 1;
      } else if (character === QUOTE) {
        isInsideQuotes = false;
      } else {
        cell += character;
      }
    } else if (character === QUOTE) {
      isInsideQuotes = true;
    } else if (character === delimiter) {
      row.push(cell);
      cell = "";
    } else if (character === "\r" || character === "\n") {
      if (character === "\r" && text[position + 1] === "\n") {
        position += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }

    position += 1;
  }

  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

/**
 * Convert CSV text into a list of objects. The header row gives the keys.
 * Empty rows are ignored. Values are trimmed.
 * @param {string} text
 * @returns {{ columns: string[], records: Record<string, string>[] }}
 */
export function parseCsv(text) {
  const cleanText = text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text;
  const delimiter = detectDelimiter(cleanText);
  const rows = parseRows(cleanText, delimiter).filter((row) =>
    row.some((cell) => cell.trim() !== ""),
  );

  if (rows.length === 0) {
    return { columns: [], records: [] };
  }

  const columns = rows[0].map((name) => name.trim());
  const records = rows.slice(1).map((row) => {
    const record = {};
    columns.forEach((column, index) => {
      record[column] = (row[index] ?? "").trim();
    });
    return record;
  });

  return { columns, records };
}
