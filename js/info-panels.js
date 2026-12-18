/*
 * Information panels below the search field: "About this data" and "All known tubes".
 * Each toggle button shows or hides the panel in its aria-controls attribute.
 */

/**
 * Find the toggle buttons that have a panel.
 * @param {ParentNode} containerElement
 * @returns {{ toggleButton: HTMLButtonElement, panel: HTMLElement }[]}
 */
function findTogglePairs(containerElement) {
  const toggleButtons = containerElement.querySelectorAll("[aria-controls][aria-expanded]");
  return [...toggleButtons]
    .map((toggleButton) => ({
      toggleButton,
      panel: document.getElementById(toggleButton.getAttribute("aria-controls")),
    }))
    .filter((pair) => pair.panel !== null);
}

/**
 * Connect each toggle button to its panel.
 * @param {ParentNode} containerElement
 * @param {(panelId: string, isOpen: boolean) => void} [onPanelToggle] Called after each change.
 */
export function initializeInfoPanels(containerElement, onPanelToggle = () => {}) {
  for (const { toggleButton, panel } of findTogglePairs(containerElement)) {
    toggleButton.addEventListener("click", () => {
      const isExpanded = toggleButton.getAttribute("aria-expanded") === "true";
      toggleButton.setAttribute("aria-expanded", String(!isExpanded));
      panel.hidden = isExpanded;
      onPanelToggle(panel.id, !isExpanded);
    });
  }
}

/**
 * Close all panels.
 * @param {ParentNode} containerElement
 */
export function closeInfoPanels(containerElement) {
  for (const { toggleButton, panel } of findTogglePairs(containerElement)) {
    toggleButton.setAttribute("aria-expanded", "false");
    panel.hidden = true;
  }
}
