/*
 * Search field with a suggestion list (WAI-ARIA combobox pattern, list autocomplete).
 *
 * Keys in the search field:
 *   Arrow down / Arrow up   Move through the suggestions.
 *   Enter                   Select the active suggestion.
 *   Escape                  Close the suggestions. Press again to clear the field.
 */

import { createElement } from "./dom-helpers.js";

/**
 * @typedef {{ normalizedCode: string, modelCode: string, manufacturers: string[] }} Suggestion
 */

/**
 * Connect the search field, the suggestion list and the clear button.
 * @param {{
 *   input: HTMLInputElement,
 *   listbox: HTMLUListElement,
 *   clearButton: HTMLButtonElement,
 *   getSuggestions: (typedCode: string) => Suggestion[],
 *   onCodeChange: (typedCode: string, suggestions: Suggestion[]) => void,
 * }} options
 * @returns {{ setCode: (modelCode: string) => void }}
 */
export function initializeSearchCombobox({
  input,
  listbox,
  clearButton,
  getSuggestions,
  onCodeChange,
}) {
  let suggestions = [];
  let activeIndex = -1;

  function getOptionId(index) {
    return `${listbox.id}-option-${index}`;
  }

  function setActiveIndex(newIndex) {
    activeIndex = newIndex;
    const options = listbox.children;
    for (let index = 0; index < options.length; index += 1) {
      options[index].setAttribute("aria-selected", String(index === activeIndex));
    }
    if (activeIndex >= 0) {
      input.setAttribute("aria-activedescendant", getOptionId(activeIndex));
      options[activeIndex].scrollIntoView({ block: "nearest" });
    } else {
      input.removeAttribute("aria-activedescendant");
    }
  }

  function closeList() {
    listbox.hidden = true;
    input.setAttribute("aria-expanded", "false");
    setActiveIndex(-1);
  }

  function renderList() {
    const options = suggestions.map((suggestion, index) => {
      const option = createElement("li", "suggestions__option");
      option.id = getOptionId(index);
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      option.append(
        createElement("span", "suggestions__code", suggestion.modelCode),
        createElement("span", "suggestions__manufacturer", suggestion.manufacturers.join(", ")),
      );
      return option;
    });
    listbox.replaceChildren(...options);
    activeIndex = -1;
    input.removeAttribute("aria-activedescendant");

    const hasSuggestions = suggestions.length > 0;
    listbox.hidden = !hasSuggestions;
    input.setAttribute("aria-expanded", String(hasSuggestions));
  }

  function updateFromInput() {
    const typedCode = input.value;
    clearButton.hidden = typedCode === "";
    suggestions = getSuggestions(typedCode);
    renderList();
    onCodeChange(typedCode, suggestions);
  }

  function setCode(modelCode) {
    input.value = modelCode;
    updateFromInput();
  }

  function selectSuggestion(index) {
    const suggestion = suggestions[index];
    if (suggestion) {
      setCode(suggestion.modelCode);
      closeList();
    }
  }

  input.addEventListener("input", updateFromInput);

  input.addEventListener("keydown", (event) => {
    const isListOpen = !listbox.hidden && suggestions.length > 0;

    if (event.key === "ArrowDown" && isListOpen) {
      event.preventDefault();
      setActiveIndex((activeIndex + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && isListOpen) {
      event.preventDefault();
      setActiveIndex(activeIndex <= 0 ? suggestions.length - 1 : activeIndex - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (isListOpen && activeIndex >= 0) {
        selectSuggestion(activeIndex);
      }
    } else if (event.key === "Escape") {
      if (isListOpen) {
        event.preventDefault();
        closeList();
      } else if (input.value !== "") {
        event.preventDefault();
        setCode("");
      }
    }
  });

  input.addEventListener("blur", closeList);
  input.addEventListener("focus", () => {
    if (suggestions.length > 0) {
      renderList();
    }
  });

  // Keep the focus in the search field when the user clicks a suggestion.
  listbox.addEventListener("pointerdown", (event) => event.preventDefault());
  listbox.addEventListener("click", (event) => {
    const option = event.target.closest('[role="option"]');
    if (option) {
      selectSuggestion([...listbox.children].indexOf(option));
    }
  });

  clearButton.addEventListener("click", () => {
    setCode("");
    input.focus();
  });

  input.form?.addEventListener("submit", (event) => event.preventDefault());

  return { setCode };
}
