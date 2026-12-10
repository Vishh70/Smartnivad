import { test, expect } from "@playwright/test";

const PUBLIC_ROUTES = [
  "/",
  "/deals",
  "/deal-finder",
  "/coupons",
  "/store",
  "/category",
  "/brand",
  "/sales",
  "/quiz-answers",
  "/blog",
  "/guides",
  "/compare",
  "/wishlist",
  "/login",
  "/register",
  "/about",
  "/contact",
  "/affiliate-disclosure",
  "/privacy",
  "/terms",
  "/disclaimer",
  "/sitemap-directory",
];

const WIDTHS = [360, 390, 768, 1024, 1440, 1920];

test.describe("Marketplace Public Routes & Responsiveness", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`renders ${route} cleanly without 500 or runtime page errors`, async ({
      page,
    }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      const response = await page.goto(route, {
        waitUntil: "domcontentloaded",
      });
      expect(response?.status()).toBeLessThan(500);
      await expect(page.locator("h1").first()).toBeVisible();
      expect(pageErrors).toEqual([]);
    });
  }

  test("custom 404 page renders on unknown routes", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist-404", {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBe(404);
    await expect(page.getByText(/Page not found/i)).toBeVisible();
  });

  test("Deal Finder validates invalid min/max filters and allows reset", async ({
    page,
  }) => {
    await page.goto("/deal-finder?minPrice=5000&maxPrice=1000");
    await expect(
      page.getByText(/Minimum filter values must not exceed maximum values/i),
    ).toBeVisible();

    await page.getByRole("link", { name: "Reset" }).click();
    await expect(page).toHaveURL(/\/deal-finder$/);
  });

  test("SEO robots.txt and sitemap.xml respond cleanly", async ({
    request,
  }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain("Sitemap:");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    expect(xml).toContain("/deal-finder");
  });

  for (const width of WIDTHS) {
    test(`homepage and deal-finder have zero horizontal overflow at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const route of ["/", "/deal-finder", "/coupons"]) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(
          overflow,
          `Overflow on ${route} at ${width}px`,
        ).toBeLessThanOrEqual(2);
      }
    });
  }
});
