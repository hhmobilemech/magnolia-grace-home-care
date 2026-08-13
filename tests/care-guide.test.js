const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { people, supportAreas, frequencies, priorities, createSession, validateStep, summary, appendSummary } = require("../care-guide.js");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");

const complete = { step: 5, person: "Parent", supportAreas: ["Companionship", "Meal Preparation", "Light Housekeeping"],
  frequency: "A Few Days Each Week", priorities: ["Staying in Their Own Home", "Maintaining Independence"], notes: "Prefers a calm morning routine." };

test("guide exposes all five requested question sets", () => {
  assert.deepEqual(people, ["Myself", "Parent", "Grandparent", "Spouse / Partner", "Other Family Member", "Other"]);
  assert.equal(supportAreas.length, 9);
  assert.equal(frequencies.length, 5);
  assert.equal(priorities.length, 8);
});

test("multiple choices toggle and Back preserves every answer", () => {
  const session = createSession();
  session.set({ person: "Parent" }); session.next();
  session.toggleSupport("Companionship"); session.toggleSupport("Meal Preparation"); session.next();
  session.set({ frequency: "A Few Days Each Week" }); session.next();
  session.togglePriority("Maintaining Independence"); session.back(); session.back();
  assert.equal(session.get().person, "Parent");
  assert.deepEqual(session.get().supportAreas, ["Companionship", "Meal Preparation"]);
  assert.equal(session.get().frequency, "A Few Days Each Week");
  assert.deepEqual(session.get().priorities, ["Maintaining Independence"]);
});

test("required question steps validate while free text remains optional", () => {
  assert.match(validateStep(createSession().get()), /who/i);
  assert.match(validateStep({ ...complete, step: 1, supportAreas: [] }), /at least one/i);
  assert.match(validateStep({ ...complete, step: 2, frequency: "" }), /frequency/i);
  assert.match(validateStep({ ...complete, step: 3, priorities: [] }), /priority/i);
  assert.equal(validateStep({ ...complete, step: 4, notes: "" }), "");
});

test("summary uses cautious language and reflects selections", () => {
  const text = summary(complete);
  for (const expected of ["PARENT", "COMPANIONSHIP", "MEAL PREPARATION", "LIGHT HOUSEKEEPING",
    "A FEW DAYS EACH WEEK", "STAYING IN THEIR OWN HOME", "MAINTAINING INDEPENDENCE", "calm morning routine"]) assert.match(text, new RegExp(expected, "i"));
  assert.doesNotMatch(text, /you need|diagnos|requires medical|nursing/i);
});

test("customer-facing guide language avoids medical conclusions", () => {
  assert.doesNotMatch(`${html}\n${app}`, /you need|this condition requires|we diagnose|we provide nursing/i);
  assert.match(html, /support you're exploring/i);
  assert.match(html, /not a medical assessment/i);
});

test("form prefill appends without erasing or duplicating existing details", () => {
  const guide = summary(complete);
  assert.equal(appendSummary("Family prefers weekday calls.", guide), `Family prefers weekday calls.\n\n${guide}`);
  assert.equal(appendSummary(guide, guide), guide);
  assert.equal(appendSummary("", guide), guide);
});

test("Start Over clears session state", () => {
  const reset = createSession(complete).reset();
  assert.equal(reset.step, 0); assert.equal(reset.person, ""); assert.deepEqual(reset.supportAreas, []);
});

test("living guide plant latches progress, blooms at result, and gently resets", () => {
  assert.match(html, /data-guide-growth data-stage="0" aria-hidden="true"/);
  assert.match(app, /careGuideGrowthStages\.reach\(state\.step\)/);
  assert.match(app, /careGuideGrowthStages\.reset\(\)/);
  assert.match(app, /careGuideGrowth\.classList\.add\("is-resetting"\)/);
  assert.match(css, /guide-growth\[data-stage="5"\][^}]*guide-plant-bloom/);
  assert.equal((app.match(/guideElement\("i"\)/g) || []).length, 2);
});

test("dialog semantics, Escape, responsive layout and reduced motion are wired", () => {
  assert.match(html, /<dialog class="care-guide-dialog" data-care-guide-dialog/);
  assert.match(html, /aria-labelledby="care-guide-title"/);
  assert.match(app, /careGuideDialog\.addEventListener\("cancel"/);
  assert.match(css, /@media\(max-width:680px\)[\s\S]*\.care-guide-dialog/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
});

test("request action integrates with the existing details field", () => {
  assert.match(app, /MGCareGuide\.appendSummary\(detailsField\.value, guideSummary\)/);
  assert.match(app, /document\.querySelector\("#request-care"\)\.scrollIntoView/);
  assert.equal((html.match(/data-care-form/g) || []).length, 1);
});
