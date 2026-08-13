const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const html = read("index.html");
const css = read("styles.css");
const app = read("app.js");

test("single-page structure includes every requested section", () => {
  for (const id of ["home", "services", "about", "why", "faq", "request-care"]) assert.match(html, new RegExp(`id="${id}"`));
  assert.equal((html.match(/class="service-card"/g) || []).length, 8);
  assert.equal((html.match(/class="accordion/g) || []).length, 1);
});

test("concept language avoids unsupported operational claims", () => {
  assert.doesNotMatch(html, /licensed|certified|Medicare|Medicaid|24\/7|bonded|insured|background checks|skilled nursing services/i);
  assert.match(html, /Concept preview only/);
  assert.match(html, /Service areas are currently being planned/);
});

test("logo and botanical artwork are original inline SVG without external dependencies", () => {
  assert.ok((html.match(/<svg/g) || []).length >= 4);
  assert.doesNotMatch(html, /https?:\/\//);
  assert.doesNotMatch(html, /<img|<video|<canvas/i);
  assert.doesNotMatch(html, /node_modules|cdnjs|unpkg/i);
});

test("navigation and accordion expose accessible state", () => {
  assert.match(html, /aria-controls="site-nav"/);
  assert.equal((html.match(/aria-expanded="false"/g) || []).length, 6);
  assert.equal((html.match(/role="region"/g) || []).length, 5);
  assert.match(app, /button\.setAttribute\("aria-expanded"/);
  assert.match(app, /event\.key === "Escape"/);
});

test("form is labeled, validated, and explicitly does not claim submission", () => {
  for (const id of ["name", "phone", "care-for", "relationship", "location", "help-type", "details"]) assert.match(html, new RegExp(`for="${id}"`));
  assert.match(app, /event\.preventDefault\(\)/);
  assert.match(app, /Nothing was sent/);
  assert.doesNotMatch(html, /action=/);
});

test("responsive and reduced-motion safeguards are present", () => {
  assert.match(css, /@media\(max-width:950px\)/);
  assert.match(css, /@media\(max-width:680px\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /overflow-x:hidden/);
  assert.match(app, /prefers-reduced-motion: reduce/);
});

test("reveals are one-shot progressive enhancement", () => {
  assert.match(app, /"IntersectionObserver" in window/);
  assert.match(app, /currentObserver\.unobserve\(entry\.target\)/);
  assert.match(css, /\.reveal-pending\.is-visible/);
});

test("local launch uses the dedicated default port", () => {
  const launch = read("launch.sh");
  assert.match(launch, /port="\$\{1:-8092\}"/);
  assert.match(launch, /python3 -m http\.server/);
});
