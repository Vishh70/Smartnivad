import { test, expect } from "../fixtures";

test.describe("Navigation & Core Flows", () => {
  test("homepage has DealsMagnet-style compact marketplace header and discovery links", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/SmartNivad/);

    const heading = page.locator("h1").first();
    await expect(heading).toContainText(
      /Latest Online Shopping Deals|Shopping Deals/i,
    );

    const finderLink = page.getByRole("link", { name: /Deal Finder/i }).first();
    await expect(finderLink).toBeVisible();
  });

  test("mobile hamburger menu opens correctly", async ({ page, isMobile }) => {
    if (!isMobile) return;

    await page.goto("/");

    const menuBtn = page.getByLabel("Toggle menu");
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();

    const loginLink = page.getByRole("link", { name: /Log In \/ Sign Up/i });
    await expect(loginLink).toBeVisible();
  });
});
