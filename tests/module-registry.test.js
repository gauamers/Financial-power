import test from "node:test";
import assert from "node:assert/strict";
import { MODULES, getModule, assertModuleRegistry } from "../src/app/module-registry.js";

test("Porquinho V1 exposes exactly 15 unique first-level modules", () => {
  assert.equal(MODULES.length, 15);
  assert.equal(new Set(MODULES.map(module => module.id)).size, 15);
  assert.equal(assertModuleRegistry(), true);
});
test("module registry contains all 15 requested destinations in order", () => {
  assert.deepEqual(MODULES.map(module => module.id), [
    "overview", "intelligence", "cashflow", "occasional-income", "income-work",
    "financial-protection", "budget", "commitments", "routines", "calendar",
    "shopping", "vault", "goals-projects", "credit-assets", "administration"
  ]);
});
test("unknown module IDs are not silently mapped to another destination", () => {
  assert.equal(getModule("not-a-module"), null);
});
