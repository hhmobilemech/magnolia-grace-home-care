const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { TIMING, createController } = require("../intro.js");

function fixture(reducedMotion = false) {
  const timers = [];
  const overlayListeners = new Map();
  const documentListeners = new Map();
  const classes = new Set();
  const overlay = { style: {}, removed: false, classList: { add: (...names) => names.forEach(name => classes.add(name)) },
    addEventListener: (name, fn) => overlayListeners.set(name, fn), removeEventListener: name => overlayListeners.delete(name),
    remove() { this.removed = true; } };
  const eventTarget = { addEventListener: (name, fn) => documentListeners.set(name, fn),
    removeEventListener: name => documentListeners.delete(name) };
  let exited = false;
  const controller = createController({ overlay, eventTarget, reducedMotion, onExit() { exited = true; },
    schedule(fn, delay) { const timer = { fn, delay, cancelled: false }; timers.push(timer); return timer; },
    cancel(timer) { if (timer) timer.cancelled = true; }, nextFrame(fn) { fn(); } });
  const run = delay => { const timer = timers.find(item => item.delay === delay && !item.cancelled); assert.ok(timer); timer.fn(); };
  return { controller, overlay, classes, timers, overlayListeners, documentListeners, run, didExit: () => exited };
}

test("cinematic sequence runs for 15 seconds before its 750ms page blend", () => {
  const state = fixture(); state.controller.start();
  assert.equal(TIMING.fullDuration, 15000); assert.ok(state.classes.has("is-cinematic")); assert.ok(state.classes.has("is-running"));
  state.run(15000); assert.ok(state.classes.has("is-exiting")); assert.equal(state.didExit(), true); state.run(750); assert.equal(state.overlay.removed, true);
});

test("exit hands the intro botanical into the page botanical experience", () => {
  const root = path.resolve(__dirname, "..");
  const source = fs.readFileSync(path.join(root, "intro.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  assert.match(source, /classList\.add\("botanical-handoff"\)/);
  assert.match(source, /classList\.add\("botanical-active"\)/);
  assert.match(css, /brand-intro\.is-exiting \.intro-botanical/);
});

test("tap or click skips immediately", () => {
  const state = fixture(); state.controller.start(); state.overlayListeners.get("pointerdown")();
  assert.equal(state.controller.isFinished(), true); assert.equal(state.timers[0].cancelled, true); state.run(180); assert.equal(state.overlay.removed, true);
});

test("keyboard activation of the visible Skip Intro button bubbles a click to skip", () => {
  const state = fixture(); state.controller.start(); state.overlayListeners.get("click")();
  assert.equal(state.controller.isFinished(), true);
});

test("Escape skips while other keys do not", () => {
  const state = fixture(); state.controller.start(); state.documentListeners.get("keydown")({ key: "Enter" });
  assert.equal(state.controller.isFinished(), false); state.documentListeners.get("keydown")({ key: "Escape" }); assert.equal(state.controller.isFinished(), true);
});

test("reduced motion exits within two seconds", () => {
  const state = fixture(true); state.controller.start();
  assert.equal(TIMING.reducedDuration, 1200); assert.ok(state.classes.has("is-reduced")); state.run(1200); state.run(750);
  assert.equal(state.overlay.removed, true); assert.ok(TIMING.reducedDuration + TIMING.exitDuration <= 2000);
});

test("intro source contains layered botanical timeline milestones", () => {
  const root = path.resolve(__dirname, "..");
  const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  for (const name of ["intro-stem-secondary", "intro-leaf-1", "intro-leaf-6", "intro-bud", "intro-petal-back", "intro-petal-front", "intro-brand strong", "intro-brand p"]) assert.match(css, new RegExp(name.replace(" ", "\\s")));
  assert.match(html, /data-intro-skip>Skip Intro<\/button>/);
  assert.match(html, /class="intro-petal intro-petal-back/);
});
