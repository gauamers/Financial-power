import { test, expect } from "@playwright/test";

const EXPECTED_MODULES = [
  "overview",
  "intelligence",
  "cashflow",
  "occasional-income",
  "income-work",
  "financial-protection",
  "budget",
  "commitments",
  "routines",
  "calendar",
  "shopping",
  "vault",
  "goals-projects",
  "credit-assets",
  "administration"
];

test("opens the 15-module drawer and selects a module", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  await page.goto("/");
  const drawer = page.locator("#module-drawer");
  const trigger = page.locator("#menu-toggle");
  const nav = page.locator("#module-nav");

  await expect(trigger).toBeVisible();
  await expect(nav.locator("[data-module]")).toHaveCount(15);
  await expect(drawer).toHaveJSProperty("open", false);

  const actualModules = await nav.locator("[data-module]").evaluateAll(
    elements => elements.map(element => element.getAttribute("data-module"))
  );
  expect(actualModules).toEqual(EXPECTED_MODULES);

  await trigger.click();
  await expect(drawer).toHaveJSProperty("open", true);
  await expect(nav).toBeInViewport();

  await expect.poll(async () => {
    const bounds = await nav.boundingBox();
    return bounds ? Math.abs(bounds.x) : Number.POSITIVE_INFINITY;
  }).toBeLessThanOrEqual(1);

  const drawerBounds = await nav.boundingBox();
  expect(drawerBounds).not.toBeNull();

  await nav.locator('[data-module="intelligence"]').click();
  await expect(drawer).toHaveJSProperty("open", false);
  await expect(page.locator("#page-title")).toHaveText("Inteligência financeira");
  await expect(page.locator("#view .workspace-area")).toBeVisible();
  await expect(page.locator("#view .workspace-card").first()).toBeVisible();
  await expect(page.locator("#view [data-workspace-add]").first()).toBeVisible();
  await expect(page.locator("#view .distribution-panel")).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});

test("closes by tapping outside and by Escape", async ({ page }) => {
  await page.goto("/");
  const drawer = page.locator("#module-drawer");
  const trigger = page.locator("#menu-toggle");
  const scrim = page.locator("#nav-scrim");

  await trigger.click();
  await expect(drawer).toHaveJSProperty("open", true);

  const viewport = page.viewportSize();
  await scrim.click({
    position: { x: viewport.width - 8, y: Math.floor(viewport.height / 2) }
  });
  await expect(drawer).toHaveJSProperty("open", false);

  await trigger.click();
  await expect(drawer).toHaveJSProperty("open", true);
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveJSProperty("open", false);
});

test("the drawer still opens from native HTML if application JavaScript is unavailable", async ({ page }) => {
  await page.route("**/src/app.js*", route => route.abort());
  await page.goto("/");

  const drawer = page.locator("#module-drawer");
  const nav = page.locator("#module-nav");

  await expect(nav.locator("[data-module]")).toHaveCount(15);
  await page.locator("#menu-toggle").click();
  await expect(drawer).toHaveJSProperty("open", true);
  await expect(nav).toBeInViewport();
});

test("all 15 modules expose operational work areas instead of static inventory lists", async ({ page }) => {
  await page.goto("/");
  const modules = await page.locator("#module-nav [data-module]").evaluateAll(elements =>
    elements.map(element => element.dataset.module)
  );
  for (const id of modules) {
    await page.locator("#menu-toggle").click();
    await page.locator('#module-nav [data-module="' + id + '"]').click();
    const area = page.locator("#view [data-operational-module='" + id + "']");
    await expect(area).toBeVisible();
    expect(await area.locator(".workspace-card").count()).toBeGreaterThan(0);
    expect(await area.locator("[data-workspace-add]").count()).toBeGreaterThan(0);
    await expect(area.locator(".distribution-section, .distribution-source-headings")).toHaveCount(0);
  }
});

test("workspace records can be created, edited and deleted with an audit trail", async ({ page }) => {
  await page.goto("/");
  await page.locator("#menu-toggle").click();
  await page.locator('#module-nav [data-module="intelligence"]').click();

  const scenarios = page.locator('[data-workspace-collection="workspace.scenarios"]');
  await scenarios.locator('[data-workspace-add="workspace.scenarios"]').click();
  await page.locator('#workspace-form [name="name"]').fill("Teste de queda de renda");
  await page.locator('#workspace-form [name="incomePercent"]').fill("-25");
  await page.locator('#workspace-form [name="expensePercent"]').fill("8");
  await page.locator('#workspace-form [name="horizonMonths"]').fill("6");
  await page.locator('#workspace-form button[type="submit"]').click();
  await expect(scenarios.locator(".workspace-record")).toContainText("Teste de queda de renda");

  await scenarios.locator('[data-workspace-edit="workspace.scenarios"]').click();
  await page.locator('#workspace-form [name="name"]').fill("Rendimento reduzido");
  await page.locator('#workspace-form button[type="submit"]').click();
  await expect(scenarios.locator(".workspace-record")).toContainText("Rendimento reduzido");

  await scenarios.locator('[data-workspace-delete="workspace.scenarios"]').click();
  await page.locator("#workspace-delete-confirm").click();
  await expect(scenarios.locator(".workspace-empty")).toBeVisible();
  const actions = await page.evaluate(() => JSON.parse(localStorage.getItem("financial-power.v1")).auditLog.map(entry => entry.action));
  expect(actions).toEqual(expect.arrayContaining(["workspace-record-created", "workspace-record-updated", "workspace-record-deleted"]));

  await page.locator("[data-calculate-forecast]").click();
  await expect(page.locator("#forecast-result table tbody tr")).toHaveCount(6);
});


test("project expenses and asset revaluations are available as domain operations", async ({ page }) => {
  await page.goto("/");
  await page.locator("#menu-toggle").click();
  await page.locator('#module-nav [data-module="goals-projects"]').click();

  await page.locator("[data-add-project]").click();
  await page.locator('#record-form [name="name"]').fill("Reforma da cozinha");
  await page.locator('#record-form [name="budget"]').fill("500");
  await page.locator('#record-form [name="startDate"]').fill("2026-12-01");
  await page.locator('#record-form [name="targetDate"]').fill("2027-02-01");
  await page.locator("#record-form .primary-button").click();

  await page.locator("[data-project-expense]").click();
  await page.locator('#project-expense-form [name="amount"]').fill("75");
  await page.locator('#project-expense-form [name="date"]').fill("2026-12-16");
  await page.locator('#project-expense-form [name="description"]').fill("Materiais iniciais");
  await page.locator("#project-expense-form .primary-button").click();
  await expect(page.locator("#view")).toContainText("Consumido: R$ 75,00");

  await page.locator("#menu-toggle").click();
  await page.locator('#module-nav [data-module="credit-assets"]').click();
  await page.locator("[data-add-asset]").click();
  await page.locator('#record-form [name="name"]').fill("Computador");
  await page.locator('#record-form [name="kind"]').selectOption("equipment");
  await page.locator('#record-form [name="acquiredAt"]').fill("2026-11-01");
  await page.locator('#record-form [name="acquisitionValue"]').fill("2500");
  await page.locator('#record-form [name="currentValue"]').fill("2500");
  await page.locator('#record-form [name="accountId"]').selectOption("cash");
  await page.locator("#record-form .primary-button").click();

  await page.locator("[data-revalue-asset]").click();
  await page.locator('#asset-revalue-form [name="value"]').fill("2200");
  await page.locator('#asset-revalue-form [name="date"]').fill("2026-12-16");
  await page.locator("#asset-revalue-form .primary-button").click();

  const audit = await page.evaluate(() => JSON.parse(localStorage.getItem("financial-power.v1")).auditLog.map(entry => entry.action));
  expect(audit).toContain("project-expense");
  expect(audit).toContain("asset-revalued");
});
