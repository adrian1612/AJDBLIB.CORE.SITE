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

test("documentation sidebar stays stationary while scrolling the content", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/docs/");
  const sidebar = page.locator("aside.side");
  await expect(sidebar).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, 160));
  await expect.poll(() => sidebar.evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(90);

  await page.evaluate(() => window.scrollTo(0, 420));
  await expect.poll(() => sidebar.evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(90);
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

test("documentation search works with keyboard input", async ({ page }) => {
  await page.goto("/docs/");
  const search = page.getByRole("searchbox", { name: "Search documentation" });
  await search.focus();
  await page.keyboard.type("transaction");
  await expect(page.locator('.side a[href="#transactions"]')).toBeVisible();
  await expect(page.locator('.side a[href="#overview"]')).toBeHidden();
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

test("homepage and docs do not overflow across supported viewport widths", async ({ page }) => {
  for (const route of ["/", "/docs/"]) {
    await page.goto(route);
    for (const width of [320, 360, 375, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
      }));
      expect(
        dimensions.document,
        `${route} overflows at ${width}px: document ${dimensions.document}px, viewport ${dimensions.viewport}px`
      ).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  }
});

test("pages have no uncaught JavaScript errors or failed first-party assets", async ({ page }) => {
  const runtimeErrors = [];
  const failedFirstPartyRequests = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  page.on("requestfailed", (request) => {
    if (request.url().startsWith("http://127.0.0.1:4173/")) {
      failedFirstPartyRequests.push(request.url() + " — " + (request.failure()?.errorText || "request failed"));
    }
  });
  page.on("response", (response) => {
    const request = response.request();
    if (
      response.url().startsWith("http://127.0.0.1:4173/") &&
      ["document", "stylesheet", "script"].includes(request.resourceType()) &&
      response.status() >= 400
    ) {
      failedFirstPartyRequests.push(response.status() + " " + response.url());
    }
  });

  for (const route of ["/", "/docs/"]) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
  }

  expect(runtimeErrors, runtimeErrors.join("\n")).toEqual([]);
  expect(failedFirstPartyRequests, failedFirstPartyRequests.join("\n")).toEqual([]);
});

test("homepage and docs have no serious or critical axe accessibility violations", async ({ page }) => {
  for (const route of ["/", "/docs/"]) {
    await page.goto(route);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const seriousOrCritical = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical"
    );
    expect(
      seriousOrCritical,
      seriousOrCritical.map((item) => item.id + ": " + item.help).join("\n")
    ).toEqual([]);
  }
});

test("capture homepage and documentation screenshots for visual review", async ({ page }, testInfo) => {
  for (const route of ["/", "/docs/"]) {
    await page.goto(route);
    await page.screenshot({
      path: testInfo.outputPath(route === "/" ? "homepage.png" : "documentation.png"),
      fullPage: true,
      animations: "disabled",
    });
  }
});
