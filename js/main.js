/*
 * Entry point.
 * Starts the background, loads the data, and connects the search, the results and the footer.
 */

import { startBackgroundScintillation } from "./background-scintillation.js";
import { clearCodeExplanation, renderCodeExplanation } from "./code-explanation-table.js";
import { formatDataUpdated, loadMetadata, loadTubeData } from "./data-loader.js";
import { initializeFooterPanels } from "./footer-panels.js";
import { createTubeIndex, findExactMatches, findSuggestions } from "./lookup.js";
import { normalizeModelCode } from "./normalize-code.js";
import { initializeSearchCombobox } from "./search-combobox.js";
import { renderSpecificationSections } from "./specification-table.js";
import { watchTableOverflow } from "./table-overflow.js";
import { renderTubeList } from "./tube-list.js";

const TUBE_DATA_URL = "data/tubes.csv";
const TEST_TUBE_DATA_URL = "data/test-tubes.csv";

// Add "?test" to the page address to load the test tubes in place of the real data.
const isTestMode = new URLSearchParams(window.location.search).has("test");
const activeTubeDataUrl = isTestMode ? TEST_TUBE_DATA_URL : TUBE_DATA_URL;
const METADATA_URL = "data/metadata.json";
const LIVE_MESSAGE_DELAY_MILLISECONDS = 600;

const pageElement = document.querySelector(".page");
const resultElement = document.querySelector('[data-role="result"]');
const resultStatusElement = document.querySelector('[data-role="result-status"]');
const codeExplanationElement = document.querySelector('[data-role="code-explanation"]');
const codeExplanationTableElement = document.querySelector('[data-role="code-explanation-table"]');
const specificationsElement = document.querySelector('[data-role="sheeted-specifications"]');
const liveMessageElement = document.querySelector('[data-role="live-message"]');
const searchInput = document.querySelector("#model-code-input");

const TUBE_LIST_PANEL_ID = "tube-list-panel";

let liveMessageTimer = 0;
let hasTypedCode = false;
let isTubeListOpen = false;

/**
 * Keep the search near the centre only when there is no code and the tube list is closed.
 * Otherwise move it up, so the suggestions, the result or the list have more space.
 */
function updatePageLayout() {
  pageElement.classList.toggle("page--idle", !hasTypedCode && !isTubeListOpen);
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
 * Write the result status text.
 * @param {string} title
 * @param {string} detail
 * @param {boolean} isFound
 */
function showResultStatus(title, detail, isFound) {
  resultStatusElement.classList.toggle("result-status--not-found", !isFound);
  resultStatusElement.replaceChildren(document.createTextNode(title));
  if (detail) {
    const detailElement = document.createElement("small");
    detailElement.className = "result-status__detail";
    detailElement.textContent = detail;
    resultStatusElement.append(detailElement);
  }
}

/**
 * Show the result for the typed code.
 * @param {Map<string, Record<string, string>[]>} tubeIndex
 * @param {string} typedCode
 * @param {{ modelCode: string }[]} suggestions
 */
function showSearchResult(tubeIndex, typedCode, suggestions) {
  hasTypedCode = normalizeModelCode(typedCode) !== "";
  updatePageLayout();

  if (!hasTypedCode) {
    resultElement.hidden = true;
    announce("");
    return;
  }

  const matchingRecords = findExactMatches(tubeIndex, typedCode);

  if (matchingRecords.length > 0) {
    const manufacturers = [...new Set(matchingRecords.map((record) => record.manufacturer))];
    showResultStatus(matchingRecords[0].modelCode, manufacturers.join(", "), true);
    renderCodeExplanation(codeExplanationElement, codeExplanationTableElement, matchingRecords);
    renderSpecificationSections(specificationsElement, matchingRecords);
    watchTableOverflow(resultElement);
    resultElement.hidden = false;
    announce(`Code found: ${matchingRecords[0].modelCode}, ${manufacturers.join(", ")}.`);
  } else if (suggestions.length > 0) {
    resultElement.hidden = true;
    const count = suggestions.length;
    announce(`${count} ${count === 1 ? "code starts" : "codes start"} with these characters.`);
  } else {
    showResultStatus(
      "Code not found",
      "This code is not in the list. Examine the code and type it again.",
      false,
    );
    clearCodeExplanation(codeExplanationElement, codeExplanationTableElement);
    specificationsElement.replaceChildren();
    resultElement.hidden = false;
    announce("Code not found.");
  }
}

/**
 * Put a code from the tube list in the search field and show its result.
 * @param {{ setCode: (modelCode: string) => void }} searchCombobox
 * @param {string} modelCode
 */
function selectCodeFromList(searchCombobox, modelCode) {
  searchCombobox.setCode(modelCode);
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

    const tubeIndex = createTubeIndex(records);
    const searchCombobox = initializeSearchCombobox({
      input: searchInput,
      listbox: document.querySelector("#model-code-suggestions"),
      clearButton: document.querySelector(".search__clear-button"),
      getSuggestions: (typedCode) => findSuggestions(tubeIndex, typedCode),
      onCodeChange: (typedCode, suggestions) => showSearchResult(tubeIndex, typedCode, suggestions),
    });

    renderTubeList(
      document.querySelector('[data-role="tube-list-head"]'),
      document.querySelector('[data-role="tube-list-rows"]'),
      records,
      (modelCode) => selectCodeFromList(searchCombobox, modelCode),
    );
    watchTableOverflow(document.querySelector(".footer"));

    // A code typed before the data loaded gets its result now.
    if (searchInput.value !== "") {
      searchCombobox.setCode(searchInput.value);
    }
  } catch (error) {
    console.error(error);
    showResultStatus("The data did not load", "Reload the page to try again.", false);
    resultElement.hidden = false;
  }
}

function initializePage() {
  document.querySelector('[data-role="test-mode-notice"]').hidden = !isTestMode;
  const backgroundCanvas = document.querySelector(".background-scintillation");
  if (backgroundCanvas) {
    startBackgroundScintillation(backgroundCanvas);
  }
  initializeFooterPanels(document.querySelector(".footer"), (panelId, isOpen) => {
    if (panelId === TUBE_LIST_PANEL_ID) {
      isTubeListOpen = isOpen;
      updatePageLayout();
    }
  });
  showDataUpdated();
  initializeSearch();
}

initializePage();
