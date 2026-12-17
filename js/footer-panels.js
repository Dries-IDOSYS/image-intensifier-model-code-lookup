/*
 * Footer toggle buttons. Each button shows or hides the panel in its aria-controls attribute.
 */

/**
 * Connect each toggle button to its panel.
 * @param {ParentNode} footerElement
 * @param {(panelId: string, isOpen: boolean) => void} [onPanelToggle] Called after each change.
 */
export function initializeFooterPanels(footerElement, onPanelToggle = () => {}) {
  const toggleButtons = footerElement.querySelectorAll("[aria-controls][aria-expanded]");

  for (const toggleButton of toggleButtons) {
    const panel = document.getElementById(toggleButton.getAttribute("aria-controls"));
    if (!panel) {
      continue;
    }
    toggleButton.addEventListener("click", () => {
      const isExpanded = toggleButton.getAttribute("aria-expanded") === "true";
      toggleButton.setAttribute("aria-expanded", String(!isExpanded));
      panel.hidden = isExpanded;
      onPanelToggle(panel.id, !isExpanded);
    });
  }
}
