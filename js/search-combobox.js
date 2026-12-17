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
 * @typedef {{ kind: "code", normalizedCode: string, modelCode: string, manufacturers: string[] }}
 *   CodeSuggestion
 * @typedef {{ kind: "category", field: { label: string }, value: string, tubeCount: number }}
 *   CategorySuggestion
 * @typedef {CodeSuggestion | CategorySuggestion} Suggestion
 */

/**
 * Make the text after a category value, for example "Family · 9 tubes".
 * @param {CategorySuggestion} suggestion
 * @returns {string}
 */
function describeCategorySuggestion(suggestion) {
  const tubeWord = suggestion.tubeCount === 1 ? "tube" : "tubes";
  return `${suggestion.field.label} · ${suggestion.tubeCount} ${tubeWord}`;
}

/**
 * Connect the search field, the suggestion list and the clear button.
 * @param {{
 *   input: HTMLInputElement,
 *   listbox: HTMLUListElement,
 *   clearButton: HTMLButtonElement,
 *   getSuggestions: (typedText: string) => Suggestion[],
 *   onInput: (typedText: string, suggestions: Suggestion[]) => void,
 *   onSelect: (suggestion: Suggestion) => void,
 * }} options
 * @returns {{ setText: (text: string) => Suggestion[] }}
 */
export function initializeSearchCombobox({
  input,
  listbox,
  clearButton,
  getSuggestions,
  onInput,
  onSelect,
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

  function createOption(suggestion, index) {
    const option = createElement(
      "li",
      `suggestions__option suggestions__option--${suggestion.kind}`,
    );
    option.id = getOptionId(index);
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    if (suggestion.kind === "category") {
      option.append(
        createElement("span", "suggestions__code", suggestion.value),
        createElement("span", "suggestions__detail", describeCategorySuggestion(suggestion)),
      );
    } else {
      option.append(
        createElement("span", "suggestions__code", suggestion.modelCode),
        createElement("span", "suggestions__detail", suggestion.manufacturers.join(", ")),
      );
    }
    return option;
  }

  function renderList() {
    listbox.replaceChildren(...suggestions.map(createOption));
    activeIndex = -1;
    input.removeAttribute("aria-activedescendant");

    const hasSuggestions = suggestions.length > 0;
    listbox.hidden = !hasSuggestions;
    input.setAttribute("aria-expanded", String(hasSuggestions));
  }

  function updateSuggestions() {
    clearButton.hidden = input.value === "";
    suggestions = getSuggestions(input.value);
    renderList();
  }

  function updateFromInput() {
    updateSuggestions();
    onInput(input.value, suggestions);
  }

  /**
   * Put a text in the search field and close the list.
   * This does not call onInput. The caller shows the result.
   * @param {string} text
   * @returns {Suggestion[]} The suggestions for the text.
   */
  function setText(text) {
    input.value = text;
    updateSuggestions();
    closeList();
    return suggestions;
  }

  function clearText() {
    input.value = "";
    updateFromInput();
  }

  function selectSuggestion(index) {
    const suggestion = suggestions[index];
    if (suggestion) {
      closeList();
      onSelect(suggestion);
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
        clearText();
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
    clearText();
    input.focus();
  });

  input.form?.addEventListener("submit", (event) => event.preventDefault());

  return { setText };
}
