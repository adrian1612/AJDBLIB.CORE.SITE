import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("homepage and documentation load", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/AJDBLIB CORE/);
  await page.getByRole("link", { name: /documentation/i }).first().click();
  await expect(page).toHaveURL(/\/docs\/?$/);
  await expect(page.getByRole("heading", { name: /Build with AJDBLIB CORE/i })).toBeVisible();
});

test("documentation topbar links do not gain underlines on hover", async ({ page }) => {
  await page.goto("/docs/");
  for (const selector of ["header a.brand", 'header a[href="../"]:not(.brand)']) {
    const link = page.locator(selector);
    await link.hover();
    await expect.poll(() =>
      link.evaluate((element) => getComputedStyle(element).textDecorationLine)
    ).toBe("none");
  }
});

test("documentation search filters navigation and restores it", async ({ page }) => {
  await page.goto("/docs/");
  const search = page.getByRole("searchbox", { name: "Search documentation" });
  await search.fill("installation");
  await expect(page.locator('.side a[href="#install"]')).toBeVisible();
  await expect(page.locator('.side a[href="#overview"]')).toBeHidden();
  await search.clear();
  await expect(page.locator('.side a[href="#overview"]')).toBeVisible();
});

test("documentation layout does not overflow on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.use.isMobile, "Mobile viewport assertion runs in the mobile project.");
  await page.goto("/docs/");
  await expect(page.getByRole("searchbox", { name: "Search documentation" })).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
  await expect(page.locator("aside.side")).toBeVisible();
  await expect(page.locator("main.content")).toBeVisible();
});

test("homepage and docs have no critical axe accessibility violations", async ({ page }) => {
  for (const route of ["/", "/docs/"]) {
    await page.goto(route);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const critical = results.violations.filter((violation) => violation.impact === "critical");
    expect(critical, critical.map((item) => item.id + ": " + item.help).join("\n")).toEqual([]);
  }
});
