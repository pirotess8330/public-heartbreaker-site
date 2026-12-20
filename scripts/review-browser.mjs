import assert from "node:assert/strict";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { renderRecruitment } from "./sync-business-services.mjs";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const origin = process.env.REVIEW_URL || "http://127.0.0.1:4178",
  out = process.env.REVIEW_OUTPUT || ".review-artifacts";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
    }),
    page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of ["/hiring/", "/events/studio-open-house/"]) {
    await page.goto(origin + path);
    await page.locator("#rental-controls").waitFor({ state: "visible" });
    assert.equal(await page.locator("#monthly-revenue").inputValue(), "6000");
    assert.equal(await page.locator("#commission-rate").inputValue(), "35");
    assert.equal(await page.locator("#monthly-rent").textContent(), "$700");
    assert.equal(
      await page.locator("#annual-difference").textContent(),
      "$16,800",
    );
    const link = page.locator("#savings [data-bm-builder]");
    assert.match(await link.getAttribute("href"), /#v=[a-z0-9]+&items=private/);
    await page
      .locator("input[name=studio-rent][data-service-id=shared]")
      .check();
    assert.match(await link.getAttribute("href"), /items=shared$/);
    await page.locator("input[data-service-id=private]").check();
    for (const [revenue, label, amount] of [
      [1000, "more per year with flat rent", "$4,200"],
      [2000, "annual cost difference", "$0"],
      [6000, "estimated annual savings with flat rent", "$16,800"],
    ]) {
      await page.locator("#monthly-revenue").evaluate((n, value) => {
        n.value = String(value);
        n.dispatchEvent(new Event("input", { bubbles: true }));
      }, revenue);
      assert.equal(
        await page.locator("#difference-label").textContent(),
        label,
      );
      assert.equal(
        await page.locator("#annual-difference").textContent(),
        amount,
      );
    }
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path + " overflow " + width,
      );
      if ([390, 1440].includes(width))
        await page.screenshot({
          path:
            out +
            "/" +
            (path.startsWith("/hiring") ? "hiring" : "open-house") +
            "-" +
            width +
            ".png",
          fullPage: true,
        });
    }
  }
  await page.goto(origin + "/hiring/?tour=1#inquiry");
  await page.locator("#rental-inquiry").waitFor({ state: "visible" });
  assert.equal(await page.locator('[name="Private tour"]').inputValue(), "Yes");
  for (const [name, value] of [
    ["Name", "Review Test"],
    ["Profession or industry", "Artist"],
    ["Workspace use", "Synthetic review only"],
    ["Phone", "5095550100"],
    ["Email", "review@example.invalid"],
  ])
    await page.locator('[name="' + name + '"]').fill(value);
  await page.evaluate(() =>
    document
      .querySelector("#inquiry-email-draft")
      .addEventListener("click", (e) => e.preventDefault()),
  );
  await page.getByRole("button", { name: "Open application email" }).click();
  assert.match(
    await page.locator("#inquiry-email-draft").getAttribute("href"),
    /^mailto:heartbreakerspokane@gmail.com\?/,
  );
  assert.ok(
    (await page.locator("#inquiry-status").textContent()).includes(
      "draft is ready",
    ),
  );
  await page.goto(origin + "/business-services/");
  assert.equal(
    (
      await page.request.get(origin + "/business-services/data/catalog.json")
    ).status(),
    200,
  );
  await page.screenshot({ path: out + "/catalog-mobile.png", fullPage: true });
  await page.goto(
    origin + "/business-services/build/#v=56081a46c7330bce&items=private",
  );
  await page.screenshot({ path: out + "/builder-mobile.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(origin + "/");
  await page.screenshot({
    path: out + "/homepage-desktop.png",
    fullPage: true,
  });
  assert.equal(
    await page
      .locator(
        'nav[aria-label="Main navigation"] a[href="/business-services/"]',
      )
      .count(),
    1,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".mobile-menu > summary").click();
  await page
    .locator(".mobile-submenu")
    .filter({ has: page.locator("summary").filter({ hasText: /^Services$/ }) })
    .locator("summary")
    .click();
  assert.equal(
    await page
      .locator(
        'nav[aria-label="Mobile navigation"] a[href="/business-services/"]',
      )
      .count(),
    1,
  );
  const expired = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  await expired.addInitScript(() => {
    const OriginalDate = Date;
    class TestDate extends OriginalDate {
      constructor(...args) {
        super(...(args.length ? args : ["2027-01-17T12:00:00Z"]));
      }
      static now() {
        return new OriginalDate("2027-01-17T12:00:00Z").getTime();
      }
    }
    globalThis.Date = TestDate;
  });
  const after = await expired.newPage();
  await after.goto(origin + "/events/studio-open-house/");
  assert.ok(await after.locator("[data-open-house-ended]").isVisible());
  for (const promo of await after
    .locator("[data-open-house-promotion],[data-open-house-action]")
    .all())
    assert.equal(await promo.isVisible(), false);
  assert.equal(await after.locator("#rental-controls").isVisible(), true);
  const nojs = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    }),
    staticPage = await nojs.newPage();
  await staticPage.goto(origin + "/hiring/");
  assert.ok(
    (await staticPage.locator("#rates").textContent()).includes("$700"),
  );
  assert.equal(await staticPage.locator("#monthly-rent").textContent(), "$700");
  assert.ok(
    await staticPage
      .getByRole("link", { name: "Email Heartbreaker", exact: true })
      .isVisible(),
  );
  await staticPage.goto(origin + "/business-services/");
  assert.ok(
    (await staticPage.locator("body").innerText()).includes("Workspace"),
  );
  assert.deepEqual(errors, []);
  const fallbackContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const fallbackHtml = renderRecruitment(
    await readFile("hiring/index.html", "utf8"),
    null,
  );
  await fallbackContext.route(origin + "/hiring/", (route) =>
    route.fulfill({
      status: 200,
      contentType: "text/html",
      body: fallbackHtml,
    }),
  );
  const fallbackPage = await fallbackContext.newPage();
  await fallbackPage.goto(origin + "/hiring/");
  await fallbackPage.locator("#rental-inquiry").waitFor({ state: "visible" });
  assert.equal(
    await fallbackPage.locator("#rental-controls").isVisible(),
    false,
  );
  assert.equal(await fallbackPage.locator("#monthly-rent").textContent(), "");
  assert.ok(
    (await fallbackPage.locator("body").innerText()).includes(
      "Contact us for current rates",
    ),
  );
  assert.ok(
    await fallbackPage
      .getByRole("link", { name: "Email Heartbreaker", exact: true })
      .isVisible(),
  );
  await writeFile(
    out + "/validation.json",
    JSON.stringify(
      {
        origin,
        viewports: [360, 390, 768, 1440],
        checks: [
          "catalog-fed static prices and example",
          "positive negative break-even calculator",
          "selected-workspace builder link",
          "tour preselection and email draft without sending",
          "mobile navigation",
          "expired campaign remains expired",
          "no-JS prices/contact/catalog",
          "catalog and builder routes",
          "no horizontal overflow",
        ],
        emailsSent: false,
        productionPublished: false,
      },
      null,
      2,
    ),
  );
  console.log(
    "PASS website integration browser checks and rendered screenshots: " + out,
  );
} finally {
  await browser.close();
}
