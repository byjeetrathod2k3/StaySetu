import { test, expect } from "@playwright/test";

const INDEXABLE_PUBLIC_ROUTES = [
  "/",
  "/ahmedabad",
  "/ahmedabad/pg",
  "/ahmedabad/boys-pg",
  "/ahmedabad/girls-pg",
  "/ahmedabad/hostels",
  "/ahmedabad/coliving",
  "/ahmedabad/pg/navrangpura",
  "/ahmedabad/pg-near/gujarat-university",
  "/roommates",
  "/guides",
  "/locations",
  "/tools",
  "/map",
  "/list-property",
  "/about",
  "/safety",
  "/help",
  "/privacy",
  "/terms",
  "/cookie-policy",
  "/copyright",
  "/community-guidelines",
  "/verification-policy",
];

const NOINDEX_ROUTES = [
  "/login",
  "/register",
  "/recover",
  "/compare",
  "/saved",
  "/search?locality=navrangpura",
];

test.describe("StaySetu SEO, GEO & Structured Data Verification", () => {
  test("SEO/GEO discovery endpoints return 200 with expected directives", async ({
    request,
  }) => {
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain("OAI-SearchBot");
    expect(robotsText).toContain("ClaudeBot");
    expect(robotsText).toContain("PerplexityBot");
    expect(robotsText).toContain("sitemap.xml");

    const llmsRes = await request.get("/llms.txt");
    expect(llmsRes.status()).toBe(200);
    const llmsText = await llmsRes.text();
    expect(llmsText).toContain("# StaySetu");
    expect(llmsText).toContain("/ahmedabad/pg");
    expect(llmsText).toContain("/guides/");

    for (const xmlPath of [
      "/sitemap.xml",
      "/sitemaps/properties.xml",
      "/sitemaps/localities.xml",
      "/ads.txt",
    ]) {
      const res = await request.get(xmlPath);
      expect(res.status(), `${xmlPath} should return 200`).toBe(200);
    }
  });

  test("all indexable public pages have unique titles, descriptions, canonicals, H1, and no horizontal overflow", async ({
    page,
  }) => {
    const seenTitles = new Set<string>();

    for (const route of INDEXABLE_PUBLIC_ROUTES) {
      const resp = await page.goto(route);
      expect(resp?.status(), `${route} HTTP status`).toBe(200);

      const title = (await page.title()).trim();
      expect(title.length, `${route} title non-empty`).toBeGreaterThan(5);
      expect(title, `${route} no duplicate StaySetu suffix`).not.toContain(
        "| StaySetu | StaySetu"
      );
      expect(seenTitles.has(title), `${route} unique title: ${title}`).toBe(
        false
      );
      seenTitles.add(title);

      const metaDesc = await page
        .locator('meta[name="description"]')
        .getAttribute("content");
      expect(
        (metaDesc || "").trim().length,
        `${route} meta description`
      ).toBeGreaterThan(20);

      const canonical = await page
        .locator('link[rel="canonical"]')
        .getAttribute("href");
      expect(canonical, `${route} canonical`).toBeTruthy();

      const robotsMeta = await page.evaluate(
        () =>
          document
            .querySelector('meta[name="robots"]')
            ?.getAttribute("content") || ""
      );
      expect(robotsMeta).not.toContain("noindex");

      const h1Count = await page.locator("h1").count();
      expect(h1Count, `${route} has H1`).toBeGreaterThanOrEqual(1);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      expect(overflow, `${route} no horizontal overflow`).toBe(false);
    }
  });

  test("non-indexable routes enforce noindex", async ({ page }) => {
    for (const route of NOINDEX_ROUTES) {
      await page.goto(route);
      const robotsMeta = await page
        .locator('meta[name="robots"]')
        .getAttribute("content");
      expect(robotsMeta || "", `${route} should be noindex`).toContain(
        "noindex"
      );
    }
  });

  test("JSON-LD structured data is valid on hub, category, locality, property, and guide pages", async ({
    page,
  }) => {
    for (const route of [
      "/",
      "/ahmedabad",
      "/ahmedabad/pg",
      "/ahmedabad/pg/navrangpura",
    ]) {
      await page.goto(route);
      const scripts = await page
        .locator('script[type="application/ld+json"]')
        .allTextContents();
      expect(scripts.length, `${route} has JSON-LD`).toBeGreaterThan(0);
      for (const raw of scripts) {
        const parsed = JSON.parse(raw);
        expect(parsed["@context"]).toBe("https://schema.org");
      }
    }

    // Dynamic property detail JSON-LD
    await page.goto("/ahmedabad/pg");
    const propHref = await page
      .locator('a[href^="/property/"]')
      .first()
      .getAttribute("href");
    expect(propHref).toBeTruthy();
    await page.goto(propHref!);
    const propScripts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(propScripts.length).toBeGreaterThanOrEqual(2);
    for (const raw of propScripts) {
      const parsed = JSON.parse(raw);
      expect(parsed["@context"]).toBe("https://schema.org");
    }

    // Dynamic guide article JSON-LD
    await page.goto("/guides");
    const guideHref = await page
      .locator('a[href^="/guides/"]')
      .first()
      .getAttribute("href");
    expect(guideHref).toBeTruthy();
    await page.goto(guideHref!);
    const guideScripts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(guideScripts.length).toBeGreaterThanOrEqual(1);
    const hasArticle = guideScripts.some(
      (s) => JSON.parse(s)["@type"] === "Article"
    );
    expect(hasArticle).toBe(true);
  });
});
