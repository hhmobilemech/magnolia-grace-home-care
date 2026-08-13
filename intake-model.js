(function initializeIntakeModel(globalScope) {
  "use strict";

  const STORAGE_KEY = "magnolia-grace-intake-demo-v1";
  const TOTAL_STEPS = 11;
  const REVIEW_STEP = 10;
  const requiredByStep = Object.freeze({
    0: ["completedBy"],
    1: ["clientName", "birthDate", "clientPhone", "address", "city", "state", "zip", "contactMethod", "contactTime"],
    2: ["primaryName", "primaryRelationship", "primaryPhone", "includePrimary"],
    3: ["careNeeds"],
    4: ["mobility", "transfers", "communication"],
    5: ["livingArrangement", "homeType", "pets", "stairs", "smoking"],
    6: ["scheduleDays", "frequency"],
    7: [], 8: [],
    9: ["emergencyName", "emergencyRelationship", "emergencyPhone"],
  });

  function emptyDraft() { return { step: 0, furthestStep: 0, completed: false, values: {} }; }
  function normalizeDraft(value = {}) {
    const step = Math.min(REVIEW_STEP, Math.max(0, Number(value.step) || 0));
    return { step, furthestStep: Math.max(step, Number(value.furthestStep) || 0), completed: Boolean(value.completed), values: { ...(value.values || {}) } };
  }
  function present(value) { return Array.isArray(value) ? value.length > 0 : String(value || "").trim() !== ""; }
  function validateStep(step, values) {
    const missing = (requiredByStep[step] || []).filter(name => !present(values[name]));
    if (step === REVIEW_STEP && values.acknowledgement !== "yes") missing.push("acknowledgement");
    return missing;
  }
  function groupEntries(values) {
    const groups = [
      ["Client", ["completedBy", "clientName", "preferredName", "birthDate", "clientPhone", "clientEmail", "address", "city", "state", "zip", "contactMethod", "contactTime"]],
      ["Primary Contact", ["primaryName", "primaryRelationship", "primaryPhone", "primaryEmail", "includePrimary", "secondaryName", "secondaryRelationship", "secondaryPhone"]],
      ["Care Needs", ["careNeeds", "careNeedsOther"]],
      ["Mobility", ["mobility", "mobilityOther", "transfers", "communication"]],
      ["Home", ["livingArrangement", "homeType", "pets", "petKind", "stairs", "smoking", "homeNotes"]],
      ["Schedule", ["scheduleDays", "scheduleTimes", "frequency", "hours"]],
      ["Preferences", ["enjoys", "typicalDay", "priorities", "comfort", "caregiverPreferences"]],
      ["Additional Information", ["safetyConcerns", "additionalInformation"]],
      ["Emergency Contact", ["emergencyName", "emergencyRelationship", "emergencyPhone"]],
    ];
    return groups.map(([title, keys], editStep) => ({ title, editStep: editStep === 0 ? 1 : editStep + 1,
      entries: keys.filter(key => present(values[key])).map(key => [key, values[key]]) }));
  }
  function readableLabel(key) {
    const labels = { completedBy: "Form completed by", clientName: "Client full name", birthDate: "Date of birth", clientPhone: "Phone", clientEmail: "Email", address: "Home address", zip: "ZIP code", contactMethod: "Preferred contact", contactTime: "Best contact time", primaryName: "Full name", primaryRelationship: "Relationship", primaryPhone: "Phone", primaryEmail: "Email", includePrimary: "Include in care conversations", careNeeds: "Support being explored", careNeedsOther: "Other support", mobility: "Gets around", mobilityOther: "Other mobility details", transfers: "Help with transfers", communication: "Communicates needs", livingArrangement: "Lives", homeType: "Home type", pets: "Pets", petKind: "Kind of pets", stairs: "Relevant stairs", smoking: "Smoking inside", homeNotes: "Before a visit", scheduleDays: "Preferred days", scheduleTimes: "Preferred times", frequency: "Expected frequency", hours: "Approximate hours", enjoys: "Client enjoys", typicalDay: "Typical day", priorities: "Most important", comfort: "Comfort at home", caregiverPreferences: "Caregiver preferences", safetyConcerns: "Concerns to discuss", additionalInformation: "Anything else", emergencyName: "Name", emergencyRelationship: "Relationship", emergencyPhone: "Phone" };
    return labels[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, character => character.toUpperCase());
  }
  const api = Object.freeze({ STORAGE_KEY, TOTAL_STEPS, REVIEW_STEP, requiredByStep, emptyDraft, normalizeDraft, validateStep, groupEntries, readableLabel });
  globalScope.MGIntake = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
