/*
 * Background scintillation: random photon events, like the view through an image intensifier.
 * The algorithm comes from the previous site (Photonis Tube Code Database).
 * Each frame adds faint single-pixel events. A few events are bright and get a small cross.
 * Old events fade out over some frames, like phosphor decay.
 * This effect is decorative only.
 * It does not run when the user prefers reduced motion, or when the page is not visible.
 */

const FRAME_INTERVAL_MILLISECONDS = 62;
const CSS_PIXELS_PER_EVENT = 3200;
const MAXIMUM_PIXEL_RATIO = 3;
const DECAY_OPACITY = 0.45;
const MINIMUM_EVENT_OPACITY = 0.05;
const EVENT_OPACITY_RANGE = 0.3;
const BRIGHT_EVENT_THRESHOLD = 0.97;
const BRIGHT_EVENT_HALO_FACTOR = 0.35;

/**
 * Start the effect on a canvas.
 * @param {HTMLCanvasElement} canvas
 */
export function startBackgroundScintillation(canvas) {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  const eventColourChannels = getComputedStyle(document.documentElement)
    .getPropertyValue("--color-scintillation-channels")
    .trim();

  let pixelRatio = 1;
  let animationFrameId = 0;
  let previousFrameTime = 0;

  function resizeCanvas() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, MAXIMUM_PIXEL_RATIO);
    canvas.width = Math.ceil(window.innerWidth * pixelRatio);
    canvas.height = Math.ceil(window.innerHeight * pixelRatio);
  }

  function fadeOldEvents() {
    context.globalCompositeOperation = "destination-out";
    context.fillStyle = `rgba(0, 0, 0, ${DECAY_OPACITY})`;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  function drawEvent(positionX, positionY, opacity) {
    context.fillStyle = `rgba(${eventColourChannels}, ${opacity})`;
    context.fillRect(positionX, positionY, 1, 1);
  }

  function drawBrightEventHalo(positionX, positionY, opacity) {
    context.fillStyle = `rgba(${eventColourChannels}, ${opacity * BRIGHT_EVENT_HALO_FACTOR})`;
    context.fillRect(positionX - 1, positionY, 3, 1);
    context.fillRect(positionX, positionY - 1, 1, 3);
  }

  function drawNewEvents() {
    context.globalCompositeOperation = "lighter";
    const cssPixelArea = (canvas.width * canvas.height) / (pixelRatio * pixelRatio);
    const eventCount = Math.round(cssPixelArea / CSS_PIXELS_PER_EVENT);
    for (let eventIndex = 0; eventIndex < eventCount; eventIndex += 1) {
      const positionX = Math.random() * canvas.width;
      const positionY = Math.random() * canvas.height;
      const brightness = Math.random();
      // Most events are faint. A few events are bright.
      const opacity = MINIMUM_EVENT_OPACITY + EVENT_OPACITY_RANGE * brightness ** 3;
      drawEvent(positionX, positionY, opacity);
      if (brightness > BRIGHT_EVENT_THRESHOLD) {
        drawBrightEventHalo(positionX, positionY, opacity);
      }
    }
  }

  function drawFrame(currentTime) {
    animationFrameId = requestAnimationFrame(drawFrame);
    if (currentTime - previousFrameTime < FRAME_INTERVAL_MILLISECONDS) {
      return;
    }
    previousFrameTime = currentTime;
    fadeOldEvents();
    drawNewEvents();
  }

  function stopAnimation() {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
    previousFrameTime = 0;
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  function updateAnimationState() {
    const shouldRun = !reducedMotionQuery.matches && !document.hidden;
    if (shouldRun && animationFrameId === 0) {
      animationFrameId = requestAnimationFrame(drawFrame);
    } else if (!shouldRun && animationFrameId !== 0) {
      stopAnimation();
    }
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  document.addEventListener("visibilitychange", updateAnimationState);
  reducedMotionQuery.addEventListener("change", updateAnimationState);
  updateAnimationState();
}
