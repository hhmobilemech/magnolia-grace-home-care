(function initializeCareGuide(globalScope) {
  "use strict";

  const people = Object.freeze(["Myself", "Parent", "Grandparent", "Spouse / Partner", "Other Family Member", "Other"]);
  const supportAreas = Object.freeze(["Companionship", "Meal Preparation", "Light Housekeeping", "Errands",
    "Medication Reminders", "Mobility / Daily Routines", "Respite for Family Caregivers", "Personal Care Support", "Not Sure"]);
  const frequencies = Object.freeze(["A Few Hours Occasionally", "A Few Days Each Week", "Daily Support",
    "Respite / Temporary Help", "Not Sure Yet"]);
  const priorities = Object.freeze(["Staying in Their Own Home", "Companionship", "Safety & Routine",
    "Help Around the House", "Giving Family Caregivers a Break", "Maintaining Independence", "Peace of Mind", "Other"]);

  function emptyState() {
    return { step: 0, person: "", supportAreas: [], frequency: "", priorities: [], notes: "" };
  }

  function createSession(initial = {}) {
    let state = { ...emptyState(), ...initial, supportAreas: [...(initial.supportAreas || [])], priorities: [...(initial.priorities || [])] };
    function toggle(key, value) {
      state[key] = state[key].includes(value) ? state[key].filter(item => item !== value) : [...state[key], value];
      return api.get();
    }
    const api = {
      get: () => ({ ...state, supportAreas: [...state.supportAreas], priorities: [...state.priorities] }),
      set(patch) { state = { ...state, ...patch }; return this.get(); },
      toggleSupport: value => toggle("supportAreas", value),
      togglePriority: value => toggle("priorities", value),
      next() { if (state.step < 5) state.step += 1; return this.get(); },
      back() { if (state.step > 0) state.step -= 1; return this.get(); },
      reset() { state = emptyState(); return this.get(); },
      validation: () => validateStep(state),
    };
    return api;
  }

  function validateStep(state) {
    if (state.step === 0 && !state.person) return "Choose who may need support.";
    if (state.step === 1 && !state.supportAreas.length) return "Choose at least one possible area of support.";
    if (state.step === 2 && !state.frequency) return "Choose a possible frequency.";
    if (state.step === 3 && !state.priorities.length) return "Choose at least one family priority.";
    return "";
  }

  function summary(state) {
    const lines = ["YOUR CARE-NEEDS SUMMARY"];
    if (state.person) lines.push("", "Support is being explored for:", state.person.toUpperCase());
    if (state.supportAreas.length) lines.push("", "Possible areas of support:", ...state.supportAreas.map(value => value.toUpperCase()));
    if (state.frequency) lines.push("", "Possible frequency:", state.frequency.toUpperCase());
    if (state.priorities.length) lines.push("", "Family priorities:", ...state.priorities.map(value => value.toUpperCase()));
    if (state.notes.trim()) lines.push("", "Additional context:", state.notes.trim());
    return lines.join("\n");
  }

  function appendSummary(existing, guideSummary) {
    const current = String(existing || "").trim();
    const addition = String(guideSummary || "").trim();
    if (!addition || current.includes(addition)) return current;
    return current ? `${current}\n\n${addition}` : addition;
  }

  const api = Object.freeze({ people, supportAreas, frequencies, priorities, emptyState, createSession,
    validateStep, summary, appendSummary });
  globalScope.MGCareGuide = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
