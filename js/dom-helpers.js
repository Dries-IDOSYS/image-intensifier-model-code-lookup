/*
 * Small DOM helpers. All text goes in with textContent, never as HTML.
 */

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
