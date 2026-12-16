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
  await expect(page.locator("#view .distribution-panel")).toBeVisible();
  await expect(page.locator("#view .distribution-section")).toHaveCount(6);
  await expect(page.locator("#view .distribution-source-headings li")).toHaveCount(34);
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

test("all 15 modules expose their mapped V16.3 content sections", async ({ page }) => {
  await page.goto("/");
  const modules = await page.locator("#module-nav [data-module]").evaluateAll(elements =>
    elements.map(element => element.dataset.module)
  );
  for (const id of modules) {
    await page.locator("#menu-toggle").click();
    await page.locator('#module-nav [data-module="' + id + '"]').click();
    await expect(page.locator("#view [data-distribution-module='" + id + "']")).toBeVisible();
    await expect(page.locator("#view .distribution-section").first()).toBeVisible();
    expect(await page.locator("#view .distribution-section").count()).toBeGreaterThanOrEqual(3);
    await expect(page.locator("#view .distribution-source-headings li").first()).toBeVisible();
    expect(await page.locator("#view .distribution-source-headings li").count()).toBeGreaterThanOrEqual(2);
  }
});
