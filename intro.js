(function initializeIntro(globalScope) {
  "use strict";

  const TIMING = Object.freeze({ fullDuration: 15000, reducedDuration: 1200, exitDuration: 750, skipExitDuration: 180 });

  function createController({ overlay, eventTarget, reducedMotion = false, schedule = setTimeout,
    cancel = clearTimeout, nextFrame = callback => requestAnimationFrame(callback), onExit = () => {}, onRemove = () => {} }) {
    let completionTimer = null;
    let removalTimer = null;
    let finished = false;

    function removeListeners() {
      overlay.removeEventListener("pointerdown", skip);
      overlay.removeEventListener("click", skip);
      eventTarget.removeEventListener("keydown", onKeydown);
    }

    function finish(exitDuration = TIMING.exitDuration) {
      if (finished) return;
      finished = true;
      cancel(completionTimer);
      onExit();
      overlay.classList.add("is-exiting");
      overlay.style.pointerEvents = "none";
      removeListeners();
      removalTimer = schedule(() => { overlay.remove(); onRemove(); }, exitDuration);
    }

    function skip() { finish(TIMING.skipExitDuration); }
    function onKeydown(event) { if (event.key === "Escape") skip(); }

    function start() {
      if (!overlay || finished || completionTimer) return;
      overlay.classList.add(reducedMotion ? "is-reduced" : "is-cinematic");
      overlay.addEventListener("pointerdown", skip);
      overlay.addEventListener("click", skip);
      eventTarget.addEventListener("keydown", onKeydown);
      nextFrame(() => overlay.classList.add("is-running"));
      completionTimer = schedule(() => finish(), reducedMotion ? TIMING.reducedDuration : TIMING.fullDuration);
    }

    return Object.freeze({ start, skip, isFinished: () => finished, timers: () => ({ completionTimer, removalTimer }) });
  }

  const api = Object.freeze({ TIMING, createController });
  globalScope.MGIntro = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);

if (typeof document !== "undefined") {
  const overlay = document.querySelector("[data-intro]");
  if (overlay) {
    document.documentElement.classList.add("intro-open");
    const controller = MGIntro.createController({ overlay, eventTarget: document,
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onExit: () => document.documentElement.classList.add("botanical-handoff"),
      onRemove: () => {
        document.documentElement.classList.remove("intro-open", "botanical-handoff");
        document.documentElement.classList.add("botanical-active");
      } });
    controller.start();
  }
}
