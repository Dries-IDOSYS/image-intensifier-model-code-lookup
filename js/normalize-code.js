/*
 * Model code normalization.
 * Users type codes in different forms. Spaces and dashes are not important.
 */

// Whitespace, hyphen-minus, hyphen, non-breaking hyphen, figure dash, en dash, em dash.
const IGNORED_CHARACTERS = /[\s\u002D\u2010\u2011\u2012\u2013\u2014]/g;

/**
 * Remove spaces and dashes and change letters to uppercase.
 * @param {string} modelCode
 * @returns {string}
 */
export function normalizeModelCode(modelCode) {
  return String(modelCode).replace(IGNORED_CHARACTERS, "").toUpperCase();
}
