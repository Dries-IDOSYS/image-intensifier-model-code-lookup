/*
 * Page address for each result, so that users can share a link to a tube or a category.
 *
 *   ?code=RG1499B      The result for one model code.
 *   ?family=ECHO       The list of tubes in a category. Parameter names are in js/fields.js.
 *   ?test              Loads the test tubes. The page keeps this parameter.
 */

import { SEARCHABLE_CATEGORY_FIELDS } from "./fields.js";

const CODE_PARAMETER = "code";
const TEST_PARAMETER = "test";

/**
 * @typedef {{ kind: "empty" }} EmptyView
 * @typedef {{ kind: "code", modelCode: string }} CodeView
 * @typedef {{ kind: "category", fieldKey: string, value: string }} CategoryView
 * @typedef {EmptyView | CodeView | CategoryView} PageView
 */

/** @type {EmptyView} */
export const EMPTY_VIEW = Object.freeze({ kind: "empty" });

/**
 * Read the result to show from the query part of the page address.
 * A code has priority over a category. The first category in js/fields.js has priority.
 * @param {string} search The query part of the address, for example "?code=RG1499B".
 * @param {readonly { key: string, urlParameter: string }[]} [fields]
 * @returns {PageView}
 */
export function readViewFromAddress(search, fields = SEARCHABLE_CATEGORY_FIELDS) {
  const parameters = new URLSearchParams(search);

  const modelCode = (parameters.get(CODE_PARAMETER) ?? "").trim();
  if (modelCode !== "") {
    return { kind: "code", modelCode };
  }

  for (const field of fields) {
    const value = (parameters.get(field.urlParameter) ?? "").trim();
    if (value !== "") {
      return { kind: "category", fieldKey: field.key, value };
    }
  }

  return EMPTY_VIEW;
}

/**
 * Make the query part of the page address for a result.
 * @param {PageView} view
 * @param {boolean} isTestMode
 * @param {readonly { key: string, urlParameter: string }[]} [fields]
 * @returns {string} For example "?code=RG1499B", or "" for no result.
 */
export function createAddressSearch(view, isTestMode, fields = SEARCHABLE_CATEGORY_FIELDS) {
  const parts = isTestMode ? [TEST_PARAMETER] : [];

  if (view.kind === "code") {
    parts.push(`${CODE_PARAMETER}=${encodeURIComponent(view.modelCode)}`);
  } else if (view.kind === "category") {
    const field = fields.find((candidate) => candidate.key === view.fieldKey);
    if (field) {
      parts.push(`${field.urlParameter}=${encodeURIComponent(view.value)}`);
    }
  }

  return parts.length > 0 ? `?${parts.join("&")}` : "";
}
