"use strict";

const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".site-nav");
const menuLabel = menuButton.querySelector(".sr-only");

function closeMenu() {
  menuButton.setAttribute("aria-expanded", "false");
  menuLabel.textContent = "Open navigation";
  navigation.classList.remove("open");
  document.body.classList.remove("menu-open");
}

menuButton.addEventListener("click", () => {
  const opening = menuButton.getAttribute("aria-expanded") !== "true";
  menuButton.setAttribute("aria-expanded", String(opening));
  menuLabel.textContent = opening ? "Close navigation" : "Open navigation";
  navigation.classList.toggle("open", opening);
  document.body.classList.toggle("menu-open", opening);
});

navigation.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });

document.querySelectorAll(".accordion button").forEach(button => {
  button.addEventListener("click", () => {
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    const opening = button.getAttribute("aria-expanded") !== "true";
    button.setAttribute("aria-expanded", String(opening));
    panel.hidden = !opening;
    if (opening) {
      panel.classList.remove("is-opening");
      void panel.offsetWidth;
      panel.classList.add("is-opening");
    }
  });
});

const careForm = document.querySelector("[data-care-form]");
const formStatus = careForm.querySelector("[data-form-status]");

careForm.addEventListener("submit", event => {
  event.preventDefault();
  const required = [...careForm.querySelectorAll("[required]")];
  required.forEach(field => field.setAttribute("aria-invalid", String(!field.value.trim())));
  const firstInvalid = required.find(field => !field.value.trim());
  if (firstInvalid) {
    formStatus.className = "form-status is-error";
    formStatus.textContent = "Please complete each required field to preview the care inquiry.";
    firstInvalid.focus();
    return;
  }

  formStatus.className = "form-status";
  formStatus.textContent = "Concept form complete. Nothing was sent. Magnolia Grace is not yet accepting care requests through this website.";
});

careForm.addEventListener("input", event => {
  if (event.target.matches("[required]") && event.target.value.trim()) event.target.setAttribute("aria-invalid", "false");
});

const careGuideDialog = document.querySelector("[data-care-guide-dialog]");
const careGuideView = careGuideDialog.querySelector("[data-care-guide-view]");
const careGuideProgress = careGuideDialog.querySelector("[data-care-guide-progress]");
const careGuideBack = careGuideDialog.querySelector("[data-care-guide-back]");
const careGuideNext = careGuideDialog.querySelector("[data-care-guide-next]");
const careGuideFooter = careGuideDialog.querySelector(".care-guide-footer");
const careGuideSession = MGCareGuide.createSession();
const careGuideGrowth = careGuideDialog.querySelector("[data-guide-growth]");
const careGuideGrowthStages = MGLiving.createStageLatch();
let careGuideTrigger = null;
let careGuidePetalsShown = false;

function guideElement(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function guideChoices(values, selected, callback, multiple = false) {
  const grid = guideElement("div", "guide-options");
  values.forEach(value => {
    const button = guideElement("button", "guide-option", value);
    button.type = "button";
    const active = multiple ? selected.includes(value) : selected === value;
    button.classList.toggle("is-selected", active);
    button.setAttribute("aria-pressed", String(active));
    button.addEventListener("click", () => { callback(value); renderCareGuide(); });
    grid.append(button);
  });
  return grid;
}

function guideHeading(step, question) {
  careGuideView.append(guideElement("p", "guide-kicker", `Step ${step} of 5`));
  const heading = guideElement("h3", "guide-question", question);
  heading.tabIndex = -1;
  careGuideView.append(heading);
}

function renderGuidePerson(state) {
  guideHeading(1, "Who Needs Support?");
  careGuideView.append(guideChoices(MGCareGuide.people, state.person, value => careGuideSession.set({ person: value })));
}

function renderGuideSupport(state) {
  guideHeading(2, "What Would Help Most?");
  careGuideView.append(guideChoices(MGCareGuide.supportAreas, state.supportAreas, value => careGuideSession.toggleSupport(value), true));
}

function renderGuideFrequency(state) {
  guideHeading(3, "How Often Might Support Be Helpful?");
  careGuideView.append(guideChoices(MGCareGuide.frequencies, state.frequency, value => careGuideSession.set({ frequency: value })));
}

function renderGuidePriorities(state) {
  guideHeading(4, "What Matters Most to Your Family?");
  careGuideView.append(guideChoices(MGCareGuide.priorities, state.priorities, value => careGuideSession.togglePriority(value), true));
}

function renderGuideNotes(state) {
  guideHeading(5, "Is There Anything Else You'd Like Us to Know?");
  const field = guideElement("div", "guide-notes");
  const label = guideElement("label", "", "Optional details");
  label.htmlFor = "care-guide-notes";
  const textarea = document.createElement("textarea");
  textarea.id = "care-guide-notes";
  textarea.value = state.notes;
  textarea.placeholder = "Share any routines, preferences or questions you would want to discuss.";
  textarea.addEventListener("input", () => careGuideSession.set({ notes: textarea.value }));
  field.append(label, textarea);
  careGuideView.append(field);
}

function closeCareGuide() {
  if (!careGuideDialog.open) return;
  careGuideDialog.close();
  document.body.classList.remove("care-guide-open");
  careGuideTrigger?.focus();
}

function requestCareConversation() {
  const guideSummary = MGCareGuide.summary(careGuideSession.get());
  const detailsField = careForm.elements.details;
  detailsField.value = MGCareGuide.appendSummary(detailsField.value, guideSummary);
  closeCareGuide();
  document.querySelector("#request-care").scrollIntoView({ behavior: "smooth" });
  detailsField.focus({ preventScroll: true });
}

function renderGuideResult(state) {
  const heading = guideElement("h3", "guide-question", "Your Care-Needs Summary");
  heading.tabIndex = -1;
  careGuideView.append(heading, guideElement("pre", "care-guide-result", MGCareGuide.summary(state)),
    guideElement("p", "care-guide-note", "This guide is only a starting point. Every care situation is different, and a conversation can help determine what support may be appropriate."));
  const actions = guideElement("div", "care-guide-result-actions");
  const request = guideElement("button", "button", "Request a Care Conversation");
  request.type = "button"; request.addEventListener("click", requestCareConversation);
  const reset = guideElement("button", "guide-control", "Start Over");
  reset.type = "button"; reset.addEventListener("click", () => {
    careGuideGrowth.classList.add("is-resetting");
    careGuideGrowthStages.reset();
    careGuideGrowth.dataset.stage = "0";
    careGuideSession.reset();
    careGuidePetalsShown = false;
    window.setTimeout(() => {
      careGuideGrowth.classList.remove("is-resetting");
      renderCareGuide();
    }, 220);
  });
  const close = guideElement("button", "guide-control", "Close");
  close.type = "button"; close.addEventListener("click", closeCareGuide);
  actions.append(request, reset, close);
  careGuideView.append(actions);
}

function renderCareGuide() {
  const state = careGuideSession.get();
  careGuideGrowth.dataset.stage = String(careGuideGrowthStages.reach(state.step));
  careGuideView.replaceChildren();
  careGuideProgress.style.width = `${Math.min(100, (state.step + 1) * 20)}%`;
  careGuideBack.disabled = state.step === 0;
  careGuideFooter.hidden = state.step === 5;
  careGuideNext.textContent = state.step === 4 ? "View Summary" : "Next";
  [renderGuidePerson, renderGuideSupport, renderGuideFrequency, renderGuidePriorities, renderGuideNotes, renderGuideResult][state.step](state);
  if (state.step === 5 && !careGuidePetalsShown) {
    careGuidePetalsShown = true;
    const petals = guideElement("span", "guide-petal-drift");
    petals.setAttribute("aria-hidden", "true");
    petals.append(guideElement("i"), guideElement("i"));
    careGuideView.append(petals);
  }
  careGuideView.classList.remove("is-entering");
  void careGuideView.offsetWidth;
  careGuideView.classList.add("is-entering");
  careGuideView.querySelector(".guide-question")?.focus();
}

document.querySelectorAll("[data-care-guide-open]").forEach(button => button.addEventListener("click", event => {
  careGuideTrigger = event.currentTarget;
  careGuideDialog.showModal();
  document.body.classList.add("care-guide-open");
  renderCareGuide();
}));
careGuideDialog.querySelector("[data-care-guide-close]").addEventListener("click", closeCareGuide);
careGuideDialog.addEventListener("cancel", event => { event.preventDefault(); closeCareGuide(); });
careGuideDialog.addEventListener("click", event => { if (event.target === careGuideDialog) closeCareGuide(); });
careGuideBack.addEventListener("click", () => { careGuideSession.back(); renderCareGuide(); });
careGuideNext.addEventListener("click", () => {
  const error = careGuideSession.validation();
  if (error) {
    const message = guideElement("p", "guide-error", error);
    message.setAttribute("role", "alert");
    careGuideView.append(message);
    return;
  }
  careGuideSession.next();
  renderCareGuide();
});

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealTargets = [...document.querySelectorAll("main > section:not(.hero), .site-footer, .service-card")];
document.querySelectorAll(".service-card").forEach((card, index) => card.style.setProperty("--delay", `${(index % 4) * 55}ms`));

if (!reduceMotion && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: .08, rootMargin: "0px 0px -7%" });
  revealTargets.forEach(target => { target.classList.add("reveal-pending"); observer.observe(target); });
} else {
  revealTargets.forEach(target => target.classList.add("is-visible"));
}
