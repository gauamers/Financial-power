import test from "node:test";
import assert from "node:assert/strict";
import { MODULES } from "../src/app/module-registry.js";
import { WORKSPACE_ARRAYS, createEmptyFinancialWorkspace } from "../src/domain/financial-workspace.js";
import { createEmptyState } from "../src/domain/financial-state.js";
import { WORKSPACE_PANELS, getWorkspacePanel, getWorkspaceItems, renderWorkspace } from "../src/app/workspace-ui.js";

test("each canonical module renders operational controls instead of a legacy heading inventory", () => {
  const state = createEmptyState();
  for (const module of MODULES) {
    const html = renderWorkspace(state, module.id, "2026-12");
    assert.match(html, new RegExp('data-operational-module="' + module.id + '"'));
    assert.match(html, /data-workspace-add="workspace\./, module.id + " needs an add action");
    assert.doesNotMatch(html, /Conteúdos originais identificados|distribution-source-headings|<li>/);
    assert.match(html, /workspace-card/);
  }
});

test("every operational form is backed by a persistent workspace array", () => {
  const state = createEmptyState();
  for (const [moduleId, panels] of Object.entries(WORKSPACE_PANELS)) {
    assert.ok(MODULES.some(module => module.id === moduleId), moduleId);
    for (const panel of panels) {
      assert.ok(WORKSPACE_ARRAYS.includes(panel.collection), moduleId + ": " + panel.collection);
      assert.ok(Array.isArray(state.financialWorkspace[panel.collection]), panel.collection);
      assert.ok(getWorkspacePanel("workspace." + panel.collection));
      assert.deepEqual(getWorkspaceItems(state, "workspace." + panel.collection), []);
      assert.ok(panel.fields.length >= 2, panel.title);
    }
  }
});

test("new operational collections survive normalisation defaults", () => {
  const workspace = createEmptyFinancialWorkspace();
  for (const key of ["reservePlans", "budgetProfiles", "alertProfiles", "analysisReviews", "protectionScenarios", "financialClosures"]) {
    assert.deepEqual(workspace[key], []);
  }
});
