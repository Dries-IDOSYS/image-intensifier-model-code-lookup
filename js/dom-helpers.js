/*
 * Small DOM helpers. All text goes in with textContent, never as HTML.
 */

const FROM_CODE_TEXT = "from the code";
const UNCERTAIN_TEXT = "uncertain";

/**
 * Make an element with a class and optional text.
 * @param {string} tagName
 * @param {string} [className]
 * @param {string} [text]
 * @returns {HTMLElement}
 */
export function createElement(tagName, className = "", text = "") {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text) {
    element.textContent = text;
  }
  return element;
}

/**
 * Make the content for an empty value: a visible dash, and a text for screen readers.
 * @param {string} screenReaderText
 * @returns {DocumentFragment}
 */
export function createEmptyValue(screenReaderText) {
  const fragment = document.createDocumentFragment();
  const dash = createElement("span", "", "–");
  dash.setAttribute("aria-hidden", "true");
  fragment.append(dash, createElement("span", "visually-hidden", screenReaderText));
  return fragment;
}

/**
 * Make a table wrapper that scrolls horizontally on narrow screens.
 * @param {HTMLTableElement} table
 * @param {string} labelledById The id of the heading that names the table.
 * @returns {HTMLDivElement}
 */
export function createScrollableTable(table, labelledById) {
  const wrapper = createElement("div", "data-table");
  const scroller = createElement("div", "data-table__scroller");
  scroller.setAttribute("role", "region");
  scroller.setAttribute("aria-labelledby", labelledById);
  scroller.append(table);
  wrapper.append(scroller);
  return wrapper;
}

/**
 * Make the content for a value. A sheet value is plain text.
 * A decoded value is blue and italic. An uncertain decoded value is orange and italic,
 * and shows the word "uncertain". Screen readers also read that the value comes from the code.
 * @param {import("./decoder.js").FieldValue} fieldValue
 * @returns {Node}
 */
export function createFieldValueContent({ text, source, certainty }) {
  if (source !== "decoder") {
    return document.createTextNode(text);
  }
  const isUncertain = certainty === "uncertain";
  const modifier = isUncertain ? "field-value--uncertain" : "field-value--decoded";
  const content = createElement("span", `field-value ${modifier}`, text);
  if (isUncertain) {
    content.append(" ", createElement("span", "field-value__status", UNCERTAIN_TEXT));
  }
  content.append(createElement("span", "visually-hidden", ` (${FROM_CODE_TEXT})`));
  return content;
}
