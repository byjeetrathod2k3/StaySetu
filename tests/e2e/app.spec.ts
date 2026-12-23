import { test, expect } from "@playwright/test";

test.describe("PGMitra E2E Critical Journeys", () => {
  test("homepage loads with search, no horizontal overflow, and valid SEO endpoints", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Ahmedabad/i }).first()
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow).toBe(false);

    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const propSitemap = await request.get("/sitemaps/properties.xml");
    expect(propSitemap.status()).toBe(200);
    const locSitemap = await request.get("/sitemaps/localities.xml");
    expect(locSitemap.status()).toBe(200);
    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
    const adsTxt = await request.get("/ads.txt");
    expect(adsTxt.status()).toBe(200);

    // Security headers check
    const homeResp = await request.get("/");
    expect(homeResp.headers()["x-frame-options"]).toBe("DENY");
    expect(homeResp.headers()["x-content-type-options"]).toBe("nosniff");

    // Unauthorized API isolation check
    const adminApi = await request.get("/api/admin/moderation");
    expect(adminApi.status()).toBe(403);
    const ownerApi = await request.get("/api/owner/properties");
    expect(ownerApi.status()).toBe(403);
  });

  test("tools calculator, Ahmedabad hub, and rent-range SEO pages work", async ({
    page,
  }) => {
    await page.goto("/tools");
    await expect(
      page.getByRole("heading", { name: /StaySetu Planning/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /Compare Localities/i }).click();
    await expect(page.getByText(/Observed Rent Range/i).first()).toBeVisible();

    await page.goto("/ahmedabad");
    await expect(
      page.getByRole("heading", { name: /PGs, Hostels, Co-Living & Flatmates in Ahmedabad/i })
    ).toBeVisible();

    await page.goto("/ahmedabad/pg-under-8000");
    await expect(
      page.getByRole("heading", { name: /PG & Hostels Under ₹8,000/i })
    ).toBeVisible();
  });

  test("search, filter, and navigate to property detail and send inquiry", async ({
    page,
  }) => {
    await page.goto("/search?page=29");
    await expect(page.getByRole("navigation", { name: "Pagination" })).toBeVisible();
    const searchOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(searchOverflow).toBe(false);

    await page.goto("/search?locality=navrangpura");
    const firstPropLink = page.locator('a[href^="/property/"]').first();
    await expect(firstPropLink).toBeVisible();
    await firstPropLink.click();
    await expect(page).toHaveURL(/\/property\//);
    await expect(page.getByText(/Property Details/i).or(page.getByText(/Monthly Rent/i)).first()).toBeVisible();

    await page.getByPlaceholder("Your full name").fill("Test Seeker");
    await page.getByPlaceholder("Your email address").fill("test.seeker@example.com");
    await page.getByRole("button", { name: /Send Inquiry/i }).click();
    await expect(page.getByText(/Inquiry sent to the property owner/i)).toBeVisible();
  });

  test("roommates compatibility and SEO locality page work", async ({ page }) => {
    await page.goto("/roommates");
    await expect(
      page.getByRole("heading", { name: /Find Compatible Roommates/i })
    ).toBeVisible();

    await page.goto("/ahmedabad/pg/navrangpura");
    await expect(
      page.getByRole("heading", { name: /PG & Hostels in Navrangpura/i })
    ).toBeVisible();
  });

  test("owner sign-in, dashboard access, and DPDP account flow", async ({
    page,
  }) => {
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const testEmail = `e2e-owner-${uniqueSuffix}@example.com`;
    const testPassword = `E2eOwner!${uniqueSuffix}9A`;

    const regRes = await page.request.post("/api/auth/register", {
      data: {
        name: "E2E Test Owner",
        email: testEmail,
        password: testPassword,
        role: "owner",
        dpdpConsent: true,
      },
    });
    expect(regRes.status()).toBe(201);

    await page.context().clearCookies();
    await page.goto("/login");
    await page.getByPlaceholder("you@example.com").fill(testEmail);
    await page.getByPlaceholder("••••••••").fill(testPassword);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page).toHaveURL(/\/owner/);
    await expect(
      page.getByRole("heading", { name: /Owner Portal/i })
    ).toBeVisible();
  });

  test("enterprise admin console enforces auth and renders modules", async ({
    page,
  }) => {
    // Unauthenticated access to /admin redirects to /login
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);

    const adminEmail = process.env.E2E_ADMIN_EMAIL;
    const adminPassword = process.env.E2E_ADMIN_PASSWORD;
    if (adminEmail && adminPassword) {
      await page.getByPlaceholder("you@example.com").fill(adminEmail);
      await page.getByPlaceholder("••••••••").fill(adminPassword);
      await page.getByRole("button", { name: "Sign in" }).click();

      await expect(page).toHaveURL(/\/admin/, { timeout: 10000 });
      await expect(
        page.getByRole("heading", { name: /Overview/i })
      ).toBeVisible({ timeout: 10000 });
      await expect(page.locator("footer")).toHaveCount(0);
      await expect(page.locator("header")).toHaveCount(0);
      await page.getByRole("button", { name: /Audit Logs/i }).click();
      await expect(
        page.getByRole("heading", { name: /Audit Logs/i })
      ).toBeVisible();
      await page.getByRole("button", { name: /Governance & Privacy/i }).click();
      await expect(
        page.getByText(/Consent Management Telemetry/i)
      ).toBeVisible();
    } else {
      await page.getByPlaceholder("you@example.com").fill("admin@example.com");
      await page.getByPlaceholder("••••••••").fill("WrongPassword123!");
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(page.getByText(/Invalid email or password/i)).toBeVisible();
    }
  });

  test("cookie consent banner enforces reject/accept/withdraw and legal pages load", async ({
    page,
  }) => {
    await page.goto("/");
    const banner = page.getByRole("region", {
      name: /Cookie and privacy consent notice/i,
    });
    await expect(banner).toBeVisible();
    await expect(banner.getByRole("button", { name: "Reject Optional" })).toBeVisible();
    await expect(banner.getByRole("button", { name: "Accept All" })).toBeVisible();

    await banner.getByRole("button", { name: "Reject Optional" }).click();
    await expect(banner).toBeHidden();

    // Persists across reload
    await page.reload();
    await expect(banner).toBeHidden();

    // Footer Cookie Settings opens modal and allows updating preferences
    await page.getByRole("button", { name: "Cookie Settings" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Save Preferences" }).click();
    await expect(dialog).toBeHidden();

    // Governance legal pages load cleanly
    for (const path of ["/cookie-policy", "/copyright", "/verification-policy"]) {
      const resp = await page.goto(path);
      expect(resp?.status()).toBe(200);
    }
  });
});
