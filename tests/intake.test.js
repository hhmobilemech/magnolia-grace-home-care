const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const model = require("../intake-model.js");
const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const html = read("intake.html"); const home = read("index.html"); const css = read("styles.css"); const app = read("intake.js");

test("intake has introduction plus all ten requested steps", () => {
  assert.equal((html.match(/class="intake-step/g) || []).length, 11);
  for (let step = 0; step <= 10; step += 1) assert.match(html, new RegExp(`data-step="${step}"`));
  assert.match(home, /href="intake\.html">New Client Intake/);
});
test("validation covers every required intake stage", () => {
  for (const step of [0, 1, 2, 3, 4, 5, 6, 9]) assert.ok(model.validateStep(step, {}).length > 0);
  assert.deepEqual(model.validateStep(7, {}), []); assert.deepEqual(model.validateStep(8, {}), []);
  assert.deepEqual(model.validateStep(10, { acknowledgement: "yes" }), []); assert.deepEqual(model.validateStep(10, {}), ["acknowledgement"]);
});
test("review groups map to editable intake sections", () => {
  const groups = model.groupEntries({ clientName: "Mary", careNeeds: ["Companionship"], emergencyName: "Alex" });
  assert.deepEqual(groups.map(group => group.title), ["Client", "Primary Contact", "Care Needs", "Mobility", "Home", "Schedule", "Preferences", "Additional Information", "Emergency Contact"]);
  assert.equal(groups[0].editStep, 1); assert.equal(groups[8].editStep, 9);
  assert.match(app, /edit\.addEventListener\("click", \(\) => goTo\(group\.editStep\)\)/);
});
test("local draft is device-only, restorable, and explicitly clearable", () => {
  assert.equal(model.STORAGE_KEY, "magnolia-grace-intake-demo-v1");
  assert.match(app, /localStorage\.getItem\(MGIntake\.STORAGE_KEY\)/); assert.match(app, /localStorage\.setItem\(MGIntake\.STORAGE_KEY/);
  assert.match(app, /localStorage\.removeItem\(MGIntake\.STORAGE_KEY\)/); assert.match(app, /window\.confirm\("Clear every answer/);
  assert.match(html, /stored only in this browser on this device/i);
});
test("demo completion never transmits and browser print is used", () => {
  assert.doesNotMatch(html, /action=|name="(?:ssn|socialSecurity|medicare|medicaid|insurance|bank|card|medicationList|medicalRecord)"/i);
  assert.match(html, /Do not enter Social Security, insurance, banking, medication-list, or medical-record information/);
  assert.doesNotMatch(app, /fetch\(|XMLHttpRequest|sendBeacon/); assert.match(html, /has not transmitted your information/i);
  assert.match(app, /window\.print\(\)/); assert.match(css, /@media print/);
});
test("botanical progress, mobile layout, and reduced motion are present", () => {
  assert.match(html, /data-intake-plant data-stage="0" aria-hidden="true"/); assert.match(app, /plant\.dataset\.stage/);
  assert.match(css, /intake-plant\[data-stage="6"\][^}]*intake-bloom/); assert.match(css, /@media\(max-width:560px\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)[\s\S]*intake-stem/);
});
test("semantic fields and completion safeguards are accessible", () => {
  assert.ok((html.match(/<fieldset>/g) || []).length >= 10); assert.ok((html.match(/<legend>/g) || []).length >= 10);
  assert.match(html, /data-intake-error role="alert" aria-live="assertive"/); assert.match(html, /aria-label="Intake progress"/);
  assert.match(app, /aria-describedby/); assert.match(html, /does not establish a caregiver-client relationship or guarantee service availability/);
});
