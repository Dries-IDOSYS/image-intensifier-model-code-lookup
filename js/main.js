/*
 * Entry point.
 * Starts the background, loads the data and fills the footer.
 * The search and the result tables are connected in phase 4.
 */

import { startBackgroundScintillation } from "./background-scintillation.js";
import { formatDataUpdated, loadMetadata, loadTubeData } from "./data-loader.js";
import { initializeFooterPanels } from "./footer-panels.js";
import { renderTubeList } from "./tube-list.js";

const TUBE_DATA_URL = "data/tubes.csv";
const METADATA_URL = "data/metadata.json";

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

async function showTubeData() {
  try {
    const { records, problems } = await loadTubeData(TUBE_DATA_URL);
    for (const problem of problems) {
      console.warn(`data/tubes.csv: ${problem}`);
    }
    renderTubeList(
      document.querySelector('[data-role="tube-list-head"]'),
      document.querySelector('[data-role="tube-list-rows"]'),
      records,
    );
  } catch (error) {
    console.error(error);
  }
}

function initializePage() {
  const backgroundCanvas = document.querySelector(".background-scintillation");
  if (backgroundCanvas) {
    startBackgroundScintillation(backgroundCanvas);
  }
  initializeFooterPanels(document.querySelector(".footer"));
  showDataUpdated();
  showTubeData();
}

initializePage();
