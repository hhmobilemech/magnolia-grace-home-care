"use strict";

const intakeForm = document.querySelector("[data-intake-form]");
const steps = [...document.querySelectorAll("[data-step]")];
const nextButton = document.querySelector("[data-intake-next]");
const backButton = document.querySelector("[data-intake-back]");
const actions = document.querySelector(".intake-actions");
const errorBox = document.querySelector("[data-intake-error]");
const draftStatus = document.querySelector("[data-draft-status]");
const progressLabel = document.querySelector("[data-progress-label]");
const progressText = document.querySelector("[data-progress-text]");
const plant = document.querySelector("[data-intake-plant]");
const reviewGroups = document.querySelector("[data-review-groups]");
const completion = document.querySelector("[data-intake-complete]");
const stepNames = ["Introduction", "Client", "Primary Contact", "Care Needs", "Mobility", "Home", "Schedule", "Preferences", "Additional Information", "Emergency Contact", "Review"];
let draft = loadDraft();
let saveTimer = null;

const careNeeds = ["Companionship", "Meal preparation", "Light housekeeping", "Laundry / linen assistance", "Errands", "Grocery assistance", "Medication reminders", "Mobility assistance", "Dressing / grooming assistance", "Bathing / personal-care assistance", "Toileting assistance", "Respite for family caregivers", "Routine / daily-living support", "Other", "Not sure yet"];
const mobility = ["Independently", "Cane", "Walker", "Wheelchair", "Requires assistance from another person", "Other"];
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function choiceMarkup(name, values, type = "radio") {
  return values.map(value => `<label><input type="${type}" name="${name}" value="${value}"${type === "radio" ? " required" : ""}><span>${value}</span></label>`).join("");
}
document.querySelector("[data-care-needs]").innerHTML = choiceMarkup("careNeeds", careNeeds, "checkbox");
document.querySelector("[data-mobility]").innerHTML = choiceMarkup("mobility", mobility);
document.querySelectorAll("[data-radio]").forEach(container => { container.innerHTML = choiceMarkup(container.dataset.radio, container.dataset.options.split("|")); });
document.querySelector("[data-schedule]").innerHTML = days.map(day => `<div class="schedule-day"><label class="day-toggle"><input type="checkbox" name="scheduleDays" value="${day}"><span>${day}</span></label><div class="day-times" aria-label="Preferred time on ${day}"><label><input type="checkbox" name="scheduleTimes" value="${day}: Morning"><span>Morning</span></label><label><input type="checkbox" name="scheduleTimes" value="${day}: Afternoon"><span>Afternoon</span></label><label><input type="checkbox" name="scheduleTimes" value="${day}: Evening"><span>Evening</span></label></div></div>`).join("");

function loadDraft() {
  try { return MGIntake.normalizeDraft(JSON.parse(localStorage.getItem(MGIntake.STORAGE_KEY) || "{}")); }
  catch { return MGIntake.emptyDraft(); }
}
function valuesFromForm() {
  const result = {};
  new FormData(intakeForm).forEach((value, key) => {
    if (Object.hasOwn(result, key)) result[key] = Array.isArray(result[key]) ? [...result[key], value] : [result[key], value];
    else result[key] = value;
  });
  return result;
}
function applyValues(values) {
  Object.entries(values).forEach(([name, value]) => {
    const fields = [...intakeForm.elements].filter(field => field.name === name);
    const selected = Array.isArray(value) ? value : [value];
    fields.forEach(field => {
      if (field.type === "checkbox" || field.type === "radio") field.checked = selected.includes(field.value);
      else field.value = String(value);
    });
  });
}
function saveDraft(immediate = false) {
  clearTimeout(saveTimer);
  const commit = () => {
    draft.values = valuesFromForm();
    localStorage.setItem(MGIntake.STORAGE_KEY, JSON.stringify(draft));
    draftStatus.textContent = "Draft saved on this device";
  };
  if (immediate) commit(); else { draftStatus.textContent = "Saving draft…"; saveTimer = setTimeout(commit, 180); }
}
function fieldFor(name) { return intakeForm.elements.namedItem(name); }
function validateCurrentStep() {
  draft.values = valuesFromForm();
  const missing = MGIntake.validateStep(draft.step, draft.values);
  const nativeInvalid = [...steps[draft.step].querySelectorAll("input,select,textarea")].find(field => !field.checkValidity());
  intakeForm.querySelectorAll("[aria-invalid=true]").forEach(field => { field.setAttribute("aria-invalid", "false"); field.removeAttribute("aria-describedby"); });
  if (!missing.length && !nativeInvalid) { errorBox.textContent = ""; return true; }
  const firstName = missing[0];
  const target = nativeInvalid || (fieldFor(firstName)?.length ? fieldFor(firstName)[0] : fieldFor(firstName));
  if (target) { target.setAttribute("aria-invalid", "true"); target.setAttribute("aria-describedby", "intake-error-message"); target.focus(); }
  errorBox.id = "intake-error-message";
  errorBox.textContent = draft.step === MGIntake.REVIEW_STEP ? "Please accept the acknowledgement before completing the demo intake." : "Please complete the required information before continuing.";
  return false;
}
function displayValue(value) { return Array.isArray(value) ? value.join(", ") : String(value); }
function renderReview() {
  draft.values = valuesFromForm();
  reviewGroups.replaceChildren();
  MGIntake.groupEntries(draft.values).forEach(group => {
    const section = document.createElement("section"); section.className = "review-group";
    const header = document.createElement("header");
    const heading = document.createElement("h3"); heading.textContent = group.title;
    const edit = document.createElement("button"); edit.type = "button"; edit.className = "guide-control"; edit.textContent = "Edit"; edit.setAttribute("aria-label", `Edit ${group.title}`);
    edit.addEventListener("click", () => goTo(group.editStep)); header.append(heading, edit); section.append(header);
    if (!group.entries.length) { const empty = document.createElement("p"); empty.textContent = "No optional information entered."; section.append(empty); }
    else {
      const list = document.createElement("dl");
      group.entries.forEach(([key, value]) => { const term = document.createElement("dt"); term.textContent = MGIntake.readableLabel(key); const detail = document.createElement("dd"); detail.textContent = displayValue(value); list.append(term, detail); });
      section.append(list);
    }
    reviewGroups.append(section);
  });
}
function plantStage() { return Math.min(5, Math.floor((draft.furthestStep / MGIntake.REVIEW_STEP) * 5)); }
function render() {
  steps.forEach((step, index) => { step.hidden = index !== draft.step; });
  completion.hidden = !draft.completed;
  intakeForm.classList.toggle("is-complete", draft.completed);
  actions.hidden = draft.completed || draft.step === MGIntake.REVIEW_STEP;
  backButton.disabled = draft.step === 0;
  nextButton.textContent = draft.step === 9 ? "Review Intake" : "Continue";
  progressLabel.textContent = draft.completed ? "Intake prepared" : stepNames[draft.step];
  progressText.textContent = draft.completed ? "Demo complete" : `Step ${draft.step + 1} of ${MGIntake.TOTAL_STEPS}`;
  plant.dataset.stage = String(draft.completed ? 6 : plantStage());
  plant.classList.toggle("is-bloomed", draft.completed);
  document.querySelectorAll(".schedule-day").forEach(row => {
    const selected = row.querySelector('[name="scheduleDays"]').checked;
    row.classList.toggle("is-selected", selected);
    row.querySelectorAll('[name="scheduleTimes"]').forEach(box => { box.disabled = !selected; });
  });
  document.querySelector(".conditional-pets").hidden = draft.values.pets !== "Yes";
  if (draft.step === MGIntake.REVIEW_STEP) renderReview();
  errorBox.textContent = "";
}
function goTo(step) {
  draft.step = Math.min(MGIntake.REVIEW_STEP, Math.max(0, step));
  draft.furthestStep = Math.max(draft.furthestStep, draft.step);
  draft.completed = false; saveDraft(true); render();
  document.querySelector(".intake-intro").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const heading = steps[draft.step].querySelector("h2,legend");
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}

applyValues(draft.values); render();
intakeForm.addEventListener("input", () => saveDraft());
intakeForm.addEventListener("change", event => {
  if (event.target.name === "scheduleDays") {
    const day = event.target.value;
    const row = event.target.closest(".schedule-day"); row.classList.toggle("is-selected", event.target.checked);
    row.querySelectorAll('[name="scheduleTimes"]').forEach(box => { box.disabled = !event.target.checked; if (!event.target.checked) box.checked = false; });
  }
  if (event.target.name === "pets") document.querySelector(".conditional-pets").hidden = event.target.value !== "Yes";
  saveDraft();
});
nextButton.addEventListener("click", () => { if (validateCurrentStep()) goTo(draft.step + 1); });
backButton.addEventListener("click", () => goTo(draft.step - 1));
document.querySelector("[data-complete-intake]").addEventListener("click", () => {
  if (!validateCurrentStep()) return;
  draft.completed = true; draft.furthestStep = MGIntake.REVIEW_STEP; saveDraft(true); render();
});
document.querySelector("[data-edit-completed]").addEventListener("click", () => goTo(MGIntake.REVIEW_STEP));
document.querySelector("[data-print-intake]").addEventListener("click", () => window.print());
document.querySelector("[data-clear-intake]").addEventListener("click", () => {
  if (!window.confirm("Clear every answer saved in this local demo draft?")) return;
  localStorage.removeItem(MGIntake.STORAGE_KEY); intakeForm.reset(); draft = MGIntake.emptyDraft();
  document.querySelectorAll(".schedule-day").forEach(row => row.classList.remove("is-selected")); render(); draftStatus.textContent = "Local draft cleared";
});
intakeForm.addEventListener("submit", event => event.preventDefault());
window.addEventListener("pagehide", () => saveDraft(true));
