/*
 * Entry point.
 * Phase 1: starts the background and loads the data.
 * The search and the result tables are connected in phase 4.
 */

import { startBackgroundScintillation } from "./background-scintillation.js";
import { loadTubeData } from "./data-loader.js";

const TUBE_DATA_URL = "data/tubes.csv";

async function initializePage() {
  const backgroundCanvas = document.querySelector(".background-scintillation");
  if (backgroundCanvas) {
    startBackgroundScintillation(backgroundCanvas);
  }

  try {
    const { records, problems } = await loadTubeData(TUBE_DATA_URL);
    for (const problem of problems) {
      console.warn(`data/tubes.csv: ${problem}`);
    }
    console.info(`data/tubes.csv: ${records.length} rows loaded.`);
  } catch (error) {
    console.error(error);
  }
}

initializePage();
