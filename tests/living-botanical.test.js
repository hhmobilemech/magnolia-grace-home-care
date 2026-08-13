const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { clamp, scrollProgress, createStageLatch } = require("../living-botanical.js");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
const source = fs.readFileSync(path.join(root, "living-botanical.js"), "utf8");

test("scroll progress is clamped and based on actual document travel", () => {
  assert.equal(scrollProgress(0, 5000, 1000), 0);
  assert.equal(scrollProgress(2000, 5000, 1000), .5);
  assert.equal(scrollProgress(9000, 5000, 1000), 1);
  assert.equal(clamp(-2), 0); assert.equal(clamp(2), 1);
});

test("milestone and guide stages latch forward without reversing", () => {
  const latch = createStageLatch();
  assert.equal(latch.reach(1), 1); assert.equal(latch.reach(4), 4); assert.equal(latch.reach(2), 4);
  assert.equal(latch.reset(), 0); assert.equal(latch.get(), 0);
});

test("page plant is decorative and has all section milestones", () => {
  assert.match(html, /data-page-botanical aria-hidden="true"/);
  for (const milestone of ["guide", "services", "about", "values", "steps", "request"]) assert.match(html, new RegExp(`data-growth-milestone="${milestone}"`));
  assert.match(source, /milestoneObserver\.unobserve\(entry\.target\)/);
});

test("scroll work is requestAnimationFrame throttled and passive", () => {
  assert.match(source, /if \(framePending\) return/);
  assert.match(source, /requestAnimationFrame\(drawBranch\)/);
  assert.match(source, /addEventListener\("scroll", requestDraw, \{ passive: true \}\)/);
  assert.doesNotMatch(css, /page-botanical[^}]*pointer-events:auto/);
});

test("four roots use accessible text controls rather than SVG interaction", () => {
  assert.equal((html.match(/data-root-value=/g) || []).length, 4);
  assert.equal((html.match(/data-root-path=/g) || []).length, 4);
  assert.match(html, /data-root-value="compassion" aria-pressed="true"/);
  assert.doesNotMatch(html, /<path[^>]+tabindex=/);
});

test("care values select one matching visual root and expose state", () => {
  assert.match(source, /control\.setAttribute\("aria-pressed", String\(selected\)\)/);
  assert.match(source, /root\.classList\.toggle\("is-selected"/);
  assert.equal((html.match(/data-root-card/g) || []).length, 4);
});

test("reduced motion uses completed static botanical states", () => {
  assert.match(source, /plant\.classList\.add\("is-static", "has-guide", "has-services", "has-about", "has-values", "has-steps", "has-request"\)/);
  assert.match(css, /prefers-reduced-motion:reduce[\s\S]*page-botanical/);
});

test("mobile indicator is simplified and cannot obstruct content", () => {
  assert.match(css, /@media\(max-width:680px\)[\s\S]*\.page-botanical/);
  assert.match(css, /\.page-botanical[^}]*pointer-events:none/);
});
