import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";


test("hero particle field reacts to pointer movement without changing hero dimensions", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator(".hero");
  const canvas = page.locator("[data-hero-particles]");
  await expect(canvas).toBeAttached();
  await expect(canvas).toHaveAttribute("data-visual", "processor-core");
  const before = await hero.evaluate((element) => { const rect = element.getBoundingClientRect(); return { width: rect.width, height: rect.height }; });
  await page.mouse.move(180, 170);
  await page.mouse.move(420, 260, { steps: 8 });
  await page.waitForTimeout(100);
  const after = await hero.evaluate((element) => { const rect = element.getBoundingClientRect(); return { width: rect.width, height: rect.height }; });
  expect(Math.abs(after.width - before.width)).toBeLessThan(1);
  expect(Math.abs(after.height - before.height)).toBeLessThan(1);
  await expect(canvas).toHaveAttribute("aria-hidden", "true");
});


test("hero pagination demo types code, switches tabs, and navigates records", async ({ page }) => {
  await page.goto("/");
  const code = page.locator("[data-demo-code]");
  const codeTab = page.getByRole("tab", { name: "Code" });
  const jsonTab = page.getByRole("tab", { name: "JSON" });
  const resultsTab = page.getByRole("tab", { name: "Results" });
  await expect(codeTab).toHaveAttribute("aria-selected", "true");
  await expect(code).toContainText("QueryPaged<Person>", { timeout: 10000 });
  // Wait for the complete animation sequence; WebKit types the sample more slowly.
  await expect(resultsTab).toBeEnabled({ timeout: 30000 });
  await expect(resultsTab).toHaveAttribute("aria-selected", "true", { timeout: 5000 });
  await expect(jsonTab).toBeEnabled();
  await expect(page.locator("[data-demo-json]")).toContainText('"totalRecords": 23');
  await expect(page.locator("[data-demo-rows] tr")).toHaveCount(5);
  await expect(page.locator("[data-demo-page]")).toHaveText("Page 1 of 5");
  await jsonTab.click();
  await expect(page.locator('[data-demo-panel="json"]')).toBeVisible();
  await expect(page.locator("[data-demo-json]")).toContainText('"totalPages": 5');
  await resultsTab.click();
  await expect(page.locator('[data-demo-panel="results"]')).toBeVisible();
  await page.locator("[data-demo-next]").click();
  await expect(page.locator("[data-demo-page]")).toHaveText("Page 2 of 5");
  await jsonTab.click();
  await expect(page.locator("[data-demo-json]")).toContainText('"pageNumber": 2');
  await expect(page.locator("[data-demo-json]")).toContainText('"items": [');
  await expect(page.locator("[data-demo-json]")).toContainText('"id": 6');
  await expect(page.locator("[data-demo-endpoint]")).toHaveText("GET /api/people?page=2&pageSize=5");
  await resultsTab.click();
  await expect(page.locator("[data-demo-range]")).toHaveText("Showing 6–10 of 23 records");
  const previousButton = page.locator("[data-demo-prev]");
  await previousButton.focus();
  await previousButton.press("Enter");
  await expect(page.locator("[data-demo-page]")).toHaveText("Page 1 of 5");
  await codeTab.click();
  await expect(page.locator('[data-demo-panel="code"]')).toBeVisible();
});

test("hero demo keeps a stable height while switching tabs", async ({ page }) => {
  await page.goto("/");
  const demo = page.locator(".hero-demo");
  const initialHeight = await demo.evaluate((element) => element.getBoundingClientRect().height);
  const resultsTab = page.getByRole("tab", { name: "Results" });
  // The tab state is the completion signal; status copy changes during execution.
  await expect(resultsTab).toBeEnabled({ timeout: 20000 });
  await expect(resultsTab).toHaveAttribute("aria-selected", "true", { timeout: 5000 });
  const resultHeight = await demo.evaluate((element) => element.getBoundingClientRect().height);
  expect(Math.abs(resultHeight - initialHeight)).toBeLessThan(1);
  await page.getByRole("tab", { name: "Code" }).click();
  const codeHeight = await demo.evaluate((element) => element.getBoundingClientRect().height);
  expect(Math.abs(codeHeight - initialHeight)).toBeLessThan(1);
});

test("hero pagination demo remains usable with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("[data-demo-status]")).toHaveText("Query completed · 23 records", { timeout: 3000 });
  await expect(page.getByRole("tab", { name: "Results" })).toHaveAttribute("aria-selected", "true");
  await page.locator("[data-demo-next]").click();
  await expect(page.locator("[data-demo-page]")).toHaveText("Page 2 of 5");
});


test("package family cards retain their card layout and content structure", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator("#packages .package-item");
  await expect(cards).toHaveCount(7);
  for (const card of await cards.all()) {
    await expect(card.locator(".package-symbol")).toBeVisible();
    await expect(card.locator("strong")).toBeVisible();
    await expect(card.locator("span")).toBeVisible();
    await expect.poll(() => card.evaluate((element) => getComputedStyle(element).display)).toBe("flex");
  }
});

test("homepage and documentation load", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/AJDBLIB CORE/);
  await page.getByRole("link", { name: /documentation/i }).first().click();
  await expect(page).toHaveURL(/\/docs\/?$/);
  await expect(page.getByRole("heading", { name: /Build with AJDBLIB CORE/i })).toBeVisible();
});


test("About page is reachable from the homepage footer and explains the product family", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "About AJDBLIB CORE" }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page).toHaveTitle(/About AJDBLIB CORE/);
  await expect(page.getByRole("heading", { name: /Data access should stay under your control/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: "AJDBLIB.FileDB" })).toBeVisible();
  await expect(page.getByRole("link", { name: /documentation/i }).first()).toHaveAttribute("href", "../docs/");
  await expect(page.getByRole("heading", { name: /Help when you need it\. Direct from the creator/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Email developer support" })).toHaveAttribute(
    "href",
    "mailto:adrianjaspio@gmail.com?subject=AJDBLIB%20CORE%20Support"
  );
  await expect(page.getByRole("link", { name: "Donate via PayPal" })).toHaveAttribute(
    "href",
    "https://paypal.me/adrianjaspio"
  );
  await expect(page.getByRole("link", { name: "Donate via PayPal" })).toHaveAttribute("target", "_blank");
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Support development/i })).toHaveAttribute(
    "href",
    "https://paypal.me/adrianjaspio"
  );
  await expect(page.getByRole("link", { name: "Contact" })).toHaveAttribute(
    "href",
    "mailto:adrianjaspio@gmail.com"
  );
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

test("documentation sidebar remains fixed while the content scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/docs/");
  const sidebar = page.locator("aside.side");
  await expect(sidebar).toBeVisible();
  await expect.poll(() => sidebar.evaluate((element) => getComputedStyle(element).position)).toBe("fixed");

  for (const scrollY of [160, 420, 900]) {
    await page.evaluate((y) => window.scrollTo(0, y), scrollY);
    await expect.poll(() => sidebar.evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(86);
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
  for (const route of ["/", "/docs/", "/about/"]) {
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

  for (const route of ["/", "/docs/", "/about/"]) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
  }

  expect(runtimeErrors, runtimeErrors.join("\n")).toEqual([]);
  expect(failedFirstPartyRequests, failedFirstPartyRequests.join("\n")).toEqual([]);
});

test("homepage, docs, and About page have no serious or critical axe accessibility violations", async ({ page }) => {
  for (const route of ["/", "/docs/", "/about/"]) {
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

test("capture homepage, documentation, and About screenshots for visual review", async ({ page }, testInfo) => {
  for (const route of ["/", "/docs/", "/about/"]) {
    await page.goto(route);
    const screenshotName = route === "/" ? "homepage.png" : route === "/docs/" ? "documentation.png" : "about.png";
    await page.screenshot({
      path: testInfo.outputPath(screenshotName),
      fullPage: true,
      animations: "disabled",
    });
  }
});

test("homepage, documentation, and About page load the AJDBLIB CORE favicon", async ({ page }) => {
  for (const route of ["/", "/docs/", "/about/"]) {
    await page.goto(route);
    const favicon = page.locator('link[rel="icon"][type="image/svg+xml"]');
    await expect(favicon).toHaveCount(1);
    const href = await favicon.getAttribute("href");
    expect(href).toMatch(/favicon\\.svg$/);
    const response = await page.request.get(new URL(href, page.url()).toString());
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/svg+xml");
  }
});
