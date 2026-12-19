/*
 * The result box below the search field.
 * It shows the code or the category, the brand or the tube count, the code breakdown
 * and the "Copy link" button.
 */

import { createElement } from "./dom-helpers.js";
import { splitModelCode } from "./decoder.js";
import { CODE_PART_FIELDS } from "./fields.js";

const COPY_TEXT = "Copy link";
const COPIED_TEXT = "Link copied";
const NOT_COPIED_TEXT = "Link not copied";
const COPY_FEEDBACK_MILLISECONDS = 2000;

/**
 * Find the label of a code part.
 * @param {string} key
 * @returns {string}
 */
function findCodePartLabel(key) {
  return CODE_PART_FIELDS.find((field) => field.key === key)?.label ?? key;
}

/**
 * Write the code breakdown: one item for each code part, with the characters above the label.
 * The list hides when the code has no known format.
 * @param {HTMLElement} listElement
 * @param {string} modelCode Empty for no breakdown.
 */
export function renderCodeBreakdown(listElement, modelCode) {
  const parts = modelCode ? splitModelCode(modelCode) : [];
  listElement.replaceChildren(
    ...parts.map((part) => {
      const item = createElement("li", "code-breakdown__part");
      item.append(
        createElement("span", "code-breakdown__characters", part.text),
        createElement("span", "code-breakdown__label", findCodePartLabel(part.key)),
      );
      return item;
    }),
  );
  listElement.hidden = parts.length === 0;
}

/**
 * Show a short text on the button, then the normal text again.
 * @param {HTMLButtonElement} button
 * @param {string} text
 * @param {number} timer The last feedback timer.
 * @returns {number} The new feedback timer.
 */
function showCopyFeedback(button, text, timer) {
  clearTimeout(timer);
  button.textContent = text;
  return setTimeout(() => {
    button.textContent = COPY_TEXT;
  }, COPY_FEEDBACK_MILLISECONDS);
}

/**
 * Connect the "Copy link" button. It copies the current page address.
 * @param {HTMLButtonElement} button
 * @param {(message: string) => void} announce Tells screen readers the result.
 */
export function initializeCopyLinkButton(button, announce) {
  let feedbackTimer = 0;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      feedbackTimer = showCopyFeedback(button, COPIED_TEXT, feedbackTimer);
      announce(`${COPIED_TEXT}.`);
    } catch (error) {
      console.warn("The page cannot write to the clipboard.", error);
      feedbackTimer = showCopyFeedback(button, NOT_COPIED_TEXT, feedbackTimer);
      announce(`${NOT_COPIED_TEXT}. Copy the address from the address bar.`);
    }
  });
}
