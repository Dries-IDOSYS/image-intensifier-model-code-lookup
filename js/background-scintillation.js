/*
 * Background scintillation: small random light points, like the view through an image intensifier.
 * This effect is decorative only.
 * It does not run when the user prefers reduced motion, or when the page is not visible.
 */

const PHOTONS_PER_SECOND_PER_MEGAPIXEL = 60;
const PHOTON_LIFETIME_MILLISECONDS = 450;
const PHOTON_MINIMUM_RADIUS = 0.5;
const PHOTON_MAXIMUM_RADIUS = 1.3;
const PHOTON_MAXIMUM_OPACITY = 0.55;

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
  const photonColour = getComputedStyle(document.documentElement)
    .getPropertyValue("--color-accent")
    .trim();

  let photons = [];
  let animationFrameId = 0;
  let previousTime = 0;

  function resizeCanvas() {
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * pixelRatio);
    canvas.height = Math.round(window.innerHeight * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function addPhotons(elapsedMilliseconds, currentTime) {
    const megapixels = (window.innerWidth * window.innerHeight) / 1_000_000;
    const expectedCount =
      (PHOTONS_PER_SECOND_PER_MEGAPIXEL * megapixels * elapsedMilliseconds) / 1000;
    let newCount = Math.floor(expectedCount);
    if (Math.random() < expectedCount - newCount) {
      newCount += 1;
    }
    for (let count = 0; count < newCount; count += 1) {
      photons.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        radius:
          PHOTON_MINIMUM_RADIUS + Math.random() * (PHOTON_MAXIMUM_RADIUS - PHOTON_MINIMUM_RADIUS),
        startTime: currentTime,
      });
    }
  }

  function drawFrame(currentTime) {
    const elapsedMilliseconds = previousTime === 0 ? 0 : Math.min(currentTime - previousTime, 100);
    previousTime = currentTime;

    addPhotons(elapsedMilliseconds, currentTime);
    photons = photons.filter(
      (photon) => currentTime - photon.startTime < PHOTON_LIFETIME_MILLISECONDS,
    );

    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    context.fillStyle = photonColour;
    for (const photon of photons) {
      const age = (currentTime - photon.startTime) / PHOTON_LIFETIME_MILLISECONDS;
      context.globalAlpha = PHOTON_MAXIMUM_OPACITY * (1 - age);
      context.beginPath();
      context.arc(photon.x, photon.y, photon.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;

    animationFrameId = requestAnimationFrame(drawFrame);
  }

  function stopAnimation() {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
    previousTime = 0;
    photons = [];
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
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
