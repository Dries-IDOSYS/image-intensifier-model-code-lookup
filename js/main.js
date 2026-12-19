/*
 * Entry point.
 * Starts the background, loads the data, and connects the search, the results and the panels.
 */

import { startBackgroundScintillation } from "./background-scintillation.js";
import {
  countModelCodes,
  createCategoryIndex,
  findCategoryField,
  findCategoryMatches,
  findCategorySuggestions,
  findDataValue,
} from "./category-search.js";
import { clearCodeTable, renderCodeTable, renderTypedCodeTable } from "./code-table.js";
import { formatDataUpdated, loadMetadata, loadTubeData } from "./data-loader.js";
import {
  createFieldValueReader,
  decodeTypedCode,
  findDecoderConflicts,
  getSearchText,
  isDecodedManufacturer,
} from "./decoder.js";
import { ALL_TUBES_LIST_FIELDS, SEARCHABLE_CATEGORY_FIELDS } from "./fields.js";
import { closeInfoPanels, initializeInfoPanels } from "./info-panels.js";
import { createTubeIndex, findExactMatches, findSuggestions } from "./lookup.js";
import { normalizeModelCode } from "./normalize-code.js";
import { EMPTY_VIEW, createAddressSearch, readViewFromAddress } from "./page-address.js";
import { initializeSearchCombobox } from "./search-combobox.js";
import { initializeCopyLinkButton, renderCodeBreakdown } from "./result-box.js";
import { renderSpecificationSections } from "./specification-table.js";
import { hasNoTestSheetValues } from "./specification-rows.js";
import { watchTableOverflow } from "./table-overflow.js";
import { renderTubeList } from "./tube-list.js";

const TUBE_DATA_URL = "data/tubes.csv";
const TEST_TUBE_DATA_URL = "data/test-tubes.csv";

// Add "?test" to the page address to load the test tubes in place of the real data.
const isTestMode = new URLSearchParams(window.location.search).has("test");
const activeTubeDataUrl = isTestMode ? TEST_TUBE_DATA_URL : TUBE_DATA_URL;
const METADATA_URL = "data/metadata.json";
const LIVE_MESSAGE_DELAY_MILLISECONDS = 600;
const TYPED_CODE_DETAIL = "This code is not in the data. The values come from the model code only.";
const NO_TEST_SHEET_DETAIL = "This tube exists. Its test sheet is not in the data yet.";

const pageElement = document.querySelector(".page");
const resultElement = document.querySelector('[data-role="result"]');
const resultBoxElement = document.querySelector('[data-role="result-box"]');
const resultStatusElement = document.querySelector('[data-role="result-status"]');
const codeBreakdownElement = document.querySelector('[data-role="code-breakdown"]');
const copyLinkButton = document.querySelector('[data-role="copy-link-button"]');
const codeSectionElement = document.querySelector('[data-role="code"]');
const codeContentElement = document.querySelector('[data-role="code-content"]');
const specificationsElement = document.querySelector('[data-role="sheeted-specifications"]');
const liveMessageElement = document.querySelector('[data-role="live-message"]');
const searchInput = document.querySelector("#model-code-input");
const categoryResultElement = document.querySelector('[data-role="category-result"]');
const infoPanelsElement = document.querySelector('[data-role="info-panels"]');
const PAGE_TITLE = document.title;

let liveMessageTimer = 0;
let hasSearchText = false;
let isInfoPanelOpen = false;

/**
 * Keep the search near the centre only when there is no code and all information panels are closed.
 * Otherwise move it up, so the suggestions, the result or the list have more space.
 * The information panels show only while the search field is empty.
 */
function updatePageLayout() {
  if (hasSearchText && !infoPanelsElement.hidden) {
    closeInfoPanels(infoPanelsElement);
    isInfoPanelOpen = false;
  }
  infoPanelsElement.hidden = hasSearchText;
  pageElement.classList.toggle("page--idle", !hasSearchText && !isInfoPanelOpen);
}

/**
 * Show the number of known tubes after "All known tubes".
 * Two specification versions of one code count as one tube.
 * @param {number} tubeCount
 */
function showTubeCount(tubeCount) {
  document.querySelector('[data-role="tube-count"]').textContent = ` (${tubeCount})`;
}

/**
 * Tell screen reader users the search result, after a short delay.
 * The delay stops a message for each typed character.
 * @param {string} message
 */
function announce(message) {
  clearTimeout(liveMessageTimer);
  liveMessageTimer = setTimeout(() => {
    liveMessageElement.textContent = message;
  }, LIVE_MESSAGE_DELAY_MILLISECONDS);
}

/**
 * Write the result box: the title, the detail text and the code breakdown.
 * The "Copy link" button shows only for a result that has a page address.
 * @param {string} title
 * @param {string | string[]} detail One line of detail text, or more lines.
 * @param {"found" | "not-in-data" | "no-test-sheet" | "not-found"} resultState
 *   "not-in-data" is a typed code that is not in the data.
 *   "no-test-sheet" is a tube in the data that has no test sheet values.
 *   The box has a dashed border for these two states.
 * @param {string} [breakdownCode] The model code to split into code parts. Empty for no breakdown.
 */
function showResultStatus(title, detail, resultState, breakdownCode = "") {
  const isFound = resultState !== "not-found";
  resultBoxElement.classList.toggle("result-box--not-found", !isFound);
  const isPartial = resultState === "not-in-data" || resultState === "no-test-sheet";
  resultBoxElement.classList.toggle("result-box--partial", isPartial);
  resultStatusElement.replaceChildren(document.createTextNode(title));
  const detailLines = [detail].flat().filter((line) => line !== "");
  for (const detailLine of detailLines) {
    const detailElement = document.createElement("small");
    detailElement.className = "result-box__detail";
    detailElement.textContent = detailLine;
    resultStatusElement.append(detailElement);
  }
  copyLinkButton.hidden = !isFound;
  renderCodeBreakdown(codeBreakdownElement, breakdownCode);
}

/**
 * Change the page address and the page title to agree with the result.
 * "push" makes a new browser history entry, so that the Back button returns to the last result.
 * "replace" changes the current entry. This is for each typed character.
 * "none" keeps the address. This is for the address that the user opened.
 * @param {import("./page-address.js").PageView} view
 * @param {"push" | "replace" | "none"} historyMode
 */
function updateAddress(view, historyMode) {
  if (view.kind === "code") {
    document.title = `${view.modelCode} · ${PAGE_TITLE}`;
  } else if (view.kind === "category") {
    document.title = `${view.value} · ${PAGE_TITLE}`;
  } else {
    document.title = PAGE_TITLE;
  }

  const newSearch = createAddressSearch(view, isTestMode);
  if (historyMode === "none" || newSearch === window.location.search) {
    return;
  }
  const newAddress = `${window.location.pathname}${newSearch}${window.location.hash}`;
  if (historyMode === "push") {
    history.pushState(null, "", newAddress);
  } else {
    history.replaceState(null, "", newAddress);
  }
}

/** Remove the tables of the last result. */
function clearResultTables() {
  clearCodeTable(codeSectionElement, codeContentElement);
  specificationsElement.replaceChildren();
  categoryResultElement.hidden = true;
}

/**
 * Show the decoded values of a typed code that is not in the data.
 * There is no test sheet, so the page shows only the "Code" table.
 * @param {string} typedCode
 * @param {"push" | "replace" | "none"} historyMode
 */
function showTypedCodeResult(typedCode, historyMode) {
  const modelCode = typedCode.replace(/\s/g, "").toUpperCase();
  showResultStatus(modelCode, TYPED_CODE_DETAIL, "not-in-data", modelCode);
  clearResultTables();
  renderTypedCodeTable(codeSectionElement, codeContentElement, modelCode);
  watchTableOverflow(resultElement);
  resultElement.hidden = false;
  announce(`${modelCode} is not in the data. The values come from the model code.`);
  updateAddress({ kind: "code", modelCode }, historyMode);
}

/**
 * Show the result for the text in the search field.
 * @param {Map<string, Record<string, string>[]>} tubeIndex
 * @param {string} typedCode
 * @param {{ kind: string }[]} suggestions
 * @param {"push" | "replace" | "none"} historyMode
 */
function showSearchResult(tubeIndex, typedCode, suggestions, historyMode) {
  hasSearchText = normalizeModelCode(typedCode) !== "";
  updatePageLayout();

  if (!hasSearchText) {
    resultElement.hidden = true;
    announce("");
    updateAddress(EMPTY_VIEW, historyMode);
    return;
  }

  const matchingRecords = findExactMatches(tubeIndex, typedCode);

  if (matchingRecords.length > 0) {
    const manufacturers = [...new Set(matchingRecords.map((record) => record.manufacturer))];
    const modelCode = matchingRecords[0].modelCode;
    const breakdownCode = manufacturers.some(isDecodedManufacturer) ? modelCode : "";
    const brandText = manufacturers.join(", ");
    if (hasNoTestSheetValues(matchingRecords)) {
      showResultStatus(
        modelCode,
        [brandText, NO_TEST_SHEET_DETAIL],
        "no-test-sheet",
        breakdownCode,
      );
    } else {
      showResultStatus(modelCode, brandText, "found", breakdownCode);
    }
    categoryResultElement.hidden = true;
    renderCodeTable(codeSectionElement, codeContentElement, matchingRecords);
    renderSpecificationSections(specificationsElement, matchingRecords);
    watchTableOverflow(resultElement);
    resultElement.hidden = false;
    announce(`Code found: ${modelCode}, ${brandText}.`);
    updateAddress({ kind: "code", modelCode }, historyMode);
  } else if (decodeTypedCode(typedCode).codeFormat !== "unknown") {
    showTypedCodeResult(typedCode, historyMode);
  } else if (suggestions.length > 0) {
    resultElement.hidden = true;
    const count = suggestions.length;
    announce(`${count} ${count === 1 ? "suggestion" : "suggestions"} for these characters.`);
    updateAddress(EMPTY_VIEW, historyMode);
  } else {
    showResultStatus(
      "Not found",
      "No code or category starts with this text. Examine the text.",
      "not-found",
    );
    clearResultTables();
    resultElement.hidden = false;
    announce("Not found.");
    updateAddress(EMPTY_VIEW, historyMode);
  }
}

/**
 * Show all tubes in one category, for example all tubes in the ECHO family.
 * @param {import("./category-search.js").CategoryEntry[]} categoryIndex
 * @param {(modelCode: string) => void} onSelectCode
 * @param {(tubeRecord: Record<string, string>, key: string) => import("./decoder.js").FieldValue}
 *   readFieldValue Gets the sheet value or the decoded value of a field.
 * @param {string} fieldKey
 * @param {string} typedValue
 * @param {"push" | "replace" | "none"} historyMode
 */
function showCategoryResult(
  categoryIndex,
  onSelectCode,
  readFieldValue,
  fieldKey,
  typedValue,
  historyMode,
) {
  const field = findCategoryField(fieldKey);
  const value = findDataValue(categoryIndex, fieldKey, typedValue);
  const matchingRecords = findCategoryMatches(categoryIndex, fieldKey, value);
  const tubeCount = countModelCodes(matchingRecords);

  hasSearchText = true;
  updatePageLayout();
  clearResultTables();

  if (tubeCount > 0) {
    const tubeWord = tubeCount === 1 ? "tube" : "tubes";
    showResultStatus(value, `${field.label} · ${tubeCount} ${tubeWord}`, "found");
    renderTubeList(
      document.querySelector('[data-role="category-result-head"]'),
      document.querySelector('[data-role="category-result-rows"]'),
      matchingRecords,
      onSelectCode,
      readFieldValue,
    );
    categoryResultElement.hidden = false;
    watchTableOverflow(resultElement);
    announce(`${field.label} ${value}: ${tubeCount} ${tubeWord} found.`);
  } else {
    showResultStatus(
      "Not found",
      `No tube has a ${field.label.toLowerCase()} that starts with this text.`,
      "not-found",
    );
    announce("Not found.");
  }
  resultElement.hidden = false;
  updateAddress({ kind: "category", fieldKey, value }, historyMode);
}

/** Move to the top of the page and put the focus in the search field. */
function returnToSearch() {
  const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  searchInput.focus({ preventScroll: true });
}

async function showDataUpdated() {
  const dataUpdatedElement = document.querySelector('[data-role="data-updated"]');
  try {
    const metadata = await loadMetadata(METADATA_URL);
    const dataUpdatedText = formatDataUpdated(metadata.dataUpdated);
    if (metadata.dataUpdated && dataUpdatedText === "") {
      console.warn(`data/metadata.json: "dataUpdated" must have the format YYYY-MM-DD.`);
    }
    dataUpdatedElement.textContent = dataUpdatedText;
    dataUpdatedElement.hidden = dataUpdatedText === "";
  } catch (error) {
    console.error(error);
  }
}

async function initializeSearch() {
  try {
    const { records, problems } = await loadTubeData(activeTubeDataUrl);
    for (const problem of problems) {
      console.warn(`${activeTubeDataUrl}: ${problem}`);
    }
    for (const conflict of findDecoderConflicts(records)) {
      console.warn(`${activeTubeDataUrl}: ${conflict}`);
    }

    // The search and the lists use the sheet value, or else the decoded value.
    // The category search does not use uncertain decoded values.
    const readFieldValue = createFieldValueReader(records);
    const tubeIndex = createTubeIndex(records);
    const categoryIndex = createCategoryIndex(records, SEARCHABLE_CATEGORY_FIELDS, (record, key) =>
      getSearchText(readFieldValue(record, key)),
    );

    /**
     * Show the result for one page view, for example from the page address.
     * @param {import("./page-address.js").PageView} view
     * @param {"push" | "replace" | "none"} historyMode
     */
    const showView = (view, historyMode) => {
      if (view.kind === "category") {
        const value = findDataValue(categoryIndex, view.fieldKey, view.value);
        searchCombobox.setText(value);
        showCategoryResult(
          categoryIndex,
          selectCode,
          readFieldValue,
          view.fieldKey,
          value,
          historyMode,
        );
      } else {
        const modelCode = view.kind === "code" ? view.modelCode : "";
        const suggestions = searchCombobox.setText(modelCode);
        showSearchResult(tubeIndex, modelCode, suggestions, historyMode);
      }
    };

    /**
     * Show a code that the user selected in a list.
     * @param {string} modelCode
     */
    const selectCode = (modelCode) => {
      showView({ kind: "code", modelCode }, "push");
      returnToSearch();
    };

    const searchCombobox = initializeSearchCombobox({
      input: searchInput,
      listbox: document.querySelector("#model-code-suggestions"),
      clearButton: document.querySelector(".search__clear-button"),
      getSuggestions: (typedText) => [
        ...findCategorySuggestions(categoryIndex, typedText),
        ...findSuggestions(tubeIndex, typedText),
      ],
      onInput: (typedText, suggestions) =>
        showSearchResult(tubeIndex, typedText, suggestions, "replace"),
      onSelect: (suggestion) => {
        if (suggestion.kind === "category") {
          showView(
            { kind: "category", fieldKey: suggestion.field.key, value: suggestion.value },
            "push",
          );
        } else {
          showView({ kind: "code", modelCode: suggestion.modelCode }, "push");
        }
      },
    });

    renderTubeList(
      document.querySelector('[data-role="tube-list-head"]'),
      document.querySelector('[data-role="tube-list-rows"]'),
      records,
      selectCode,
      readFieldValue,
      ALL_TUBES_LIST_FIELDS,
    );
    showTubeCount(countModelCodes(records));
    watchTableOverflow(infoPanelsElement);

    window.addEventListener("popstate", () => {
      showView(readViewFromAddress(window.location.search), "none");
    });

    // The page address has priority. Else a code typed before the data loaded gets its result now.
    const addressView = readViewFromAddress(window.location.search);
    if (addressView.kind !== "empty") {
      showView(addressView, "none");
    } else if (searchInput.value !== "") {
      showView({ kind: "code", modelCode: searchInput.value }, "replace");
    }
  } catch (error) {
    console.error(error);
    showResultStatus("The data did not load", "Load the page again.", "not-found");
    resultElement.hidden = false;
  }
}

function initializePage() {
  document.querySelector('[data-role="test-mode-notice"]').hidden = !isTestMode;
  const backgroundCanvas = document.querySelector(".background-scintillation");
  if (backgroundCanvas) {
    startBackgroundScintillation(backgroundCanvas);
  }
  initializeCopyLinkButton(copyLinkButton, announce);
  initializeInfoPanels(infoPanelsElement, () => {
    isInfoPanelOpen = infoPanelsElement.querySelector(".info-panels__panel:not([hidden])") !== null;
    updatePageLayout();
  });
  showDataUpdated();
  initializeSearch();
}

initializePage();
