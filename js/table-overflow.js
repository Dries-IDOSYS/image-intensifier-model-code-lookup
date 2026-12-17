/*
 * Shows a fade at the right edge of a table that continues outside the visible area.
 * When a table can scroll, its scroller gets tabindex="0", so keyboard users can scroll it.
 */

const OVERFLOW_CLASS = "data-table--more-content";
const observedScrollers = new WeakSet();

/**
 * Update the fade and the keyboard access for one scroller.
 * @param {HTMLElement} scroller
 */
function updateOverflowState(scroller) {
  const wrapper = scroller.parentElement;
  const canScroll = scroller.scrollWidth > scroller.clientWidth + 1;
  const hasMoreContent = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1;

  wrapper.classList.toggle(OVERFLOW_CLASS, canScroll && hasMoreContent);
  if (canScroll) {
    scroller.tabIndex = 0;
  } else {
    scroller.removeAttribute("tabindex");
  }
}

const resizeObserver = new ResizeObserver((entries) => {
  for (const entry of entries) {
    // The observer watches the scroller and its table. Both update the scroller.
    const scroller = entry.target.closest(".data-table__scroller");
    if (scroller) {
      updateOverflowState(scroller);
    }
  }
});

/**
 * Watch all table scrollers inside an element. Each scroller is watched one time only.
 * @param {ParentNode} rootElement
 */
export function watchTableOverflow(rootElement) {
  for (const scroller of rootElement.querySelectorAll(".data-table__scroller")) {
    if (observedScrollers.has(scroller)) {
      continue;
    }
    observedScrollers.add(scroller);
    scroller.addEventListener("scroll", () => updateOverflowState(scroller), { passive: true });
    resizeObserver.observe(scroller);
    resizeObserver.observe(scroller.firstElementChild);
  }
}
