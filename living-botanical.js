(function initializeLivingBotanical(globalScope) {
  "use strict";

  function clamp(value, minimum = 0, maximum = 1) {
    return Math.min(maximum, Math.max(minimum, Number(value) || 0));
  }

  function scrollProgress(scrollTop, scrollHeight, viewportHeight) {
    const available = Math.max(1, Number(scrollHeight) - Number(viewportHeight));
    return clamp(Number(scrollTop) / available);
  }

  function createStageLatch(initial = 0) {
    let furthest = Math.max(0, Number(initial) || 0);
    return Object.freeze({
      reach(stage) { furthest = Math.max(furthest, Number(stage) || 0); return furthest; },
      get: () => furthest,
      reset() { furthest = 0; return furthest; },
    });
  }

  const api = Object.freeze({ clamp, scrollProgress, createStageLatch });
  globalScope.MGLiving = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);

if (typeof document !== "undefined") {
  const plant = document.querySelector("[data-page-botanical]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (plant) {
    const branch = plant.querySelector("[data-scroll-branch]");
    const milestones = [...document.querySelectorAll("[data-growth-milestone]")];
    let framePending = false;

    function drawBranch() {
      framePending = false;
      const progress = reducedMotion ? 1 : MGLiving.scrollProgress(window.scrollY,
        document.documentElement.scrollHeight, window.innerHeight);
      branch.style.strokeDashoffset = String(1 - progress);
      plant.style.setProperty("--scroll-progress", progress.toFixed(3));
    }

    function requestDraw() {
      if (framePending) return;
      framePending = true;
      requestAnimationFrame(drawBranch);
    }

    if (reducedMotion) {
      plant.classList.add("is-static", "has-guide", "has-services", "has-about", "has-values", "has-steps", "has-request");
      drawBranch();
    } else {
      const milestoneObserver = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        plant.classList.add(`has-${entry.target.dataset.growthMilestone}`);
        milestoneObserver.unobserve(entry.target);
      }), { threshold: .18, rootMargin: "0px 0px -12%" });
      milestones.forEach(section => milestoneObserver.observe(section));
      window.addEventListener("scroll", requestDraw, { passive: true });
      window.addEventListener("resize", requestDraw);
      requestDraw();

      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        let pointerFrame = false;
        document.addEventListener("pointermove", event => {
          if (pointerFrame) return;
          pointerFrame = true;
          requestAnimationFrame(() => {
            const proximity = MGLiving.clamp((event.clientX - (window.innerWidth - 190)) / 190);
            const vertical = MGLiving.clamp(event.clientY / window.innerHeight);
            plant.style.setProperty("--leaf-shift", `${(proximity * 2.4).toFixed(2)}px`);
            plant.style.setProperty("--leaf-tilt", `${((vertical - .5) * proximity * 3).toFixed(2)}deg`);
            pointerFrame = false;
          });
        }, { passive: true });
      }
    }

    if (!document.querySelector("[data-intro]")) document.documentElement.classList.add("botanical-active");
  }

  document.querySelectorAll("[data-root-value]").forEach(button => button.addEventListener("click", () => {
    const value = button.dataset.rootValue;
    document.querySelectorAll("[data-root-value]").forEach(control => {
      const selected = control.dataset.rootValue === value;
      control.setAttribute("aria-pressed", String(selected));
      control.closest("[data-root-card]")?.classList.toggle("is-selected", selected);
    });
    document.querySelectorAll("[data-root-path]").forEach(root => root.classList.toggle("is-selected", root.dataset.rootPath === value));
  }));
}
