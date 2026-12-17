/*
 * Footer toggle buttons. Each button shows or hides the panel in its aria-controls attribute.
 */

/**
 * Connect each toggle button to its panel.
 * @param {ParentNode} footerElement
 */
export function initializeFooterPanels(footerElement) {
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
    });
  }
}
