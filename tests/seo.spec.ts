import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("unique static metadata, social cards and blocked indexing on every page", async ({
  page,
  request,
}) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const route of [
    "/",
    "/accessibility/",
    "/privacy/",
    "/missing-seo-audit/",
  ]) {
    const response = await page.goto(route);
    expect(response?.status()).toBe(route.includes("missing") ? 404 : 200);
    const title = await page.title();
    const description = await page
      .locator('meta[name="description"]')
      .getAttribute("content");
    expect(titles.has(title)).toBe(false);
    titles.add(title);
    expect(descriptions.has(description!)).toBe(false);
    descriptions.add(description!);
    for (const key of ["og:title", "twitter:title"])
      expect(
        await page
          .locator(`meta[property="${key}"],meta[name="${key}"]`)
          .getAttribute("content"),
      ).toBe(title);
    for (const key of ["og:description", "twitter:description"])
      expect(
        await page
          .locator(`meta[property="${key}"],meta[name="${key}"]`)
          .getAttribute("content"),
      ).toBe(description);
    expect(
      await page.locator('meta[name="robots"]').getAttribute("content"),
    ).toContain("noindex");
    await expect(
      page.locator(
        'link[rel="canonical"],meta[property="og:url"],meta[name="keywords"]',
      ),
    ).toHaveCount(0);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(await page.locator("html").getAttribute("lang")).toBe("he");
    expect(await page.locator("html").getAttribute("dir")).toBe("rtl");
    expect(
      await page.locator('meta[name="twitter:card"]').getAttribute("content"),
    ).toBe("summary_large_image");
    const image = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    const asset = await request.get(image!);
    expect(asset.ok()).toBe(true);
    expect(asset.headers()["content-type"]).toContain("image/png");
  }
  expect((await request.get("/robots.txt")).status()).toBe(200);
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "Disallow: /",
  );
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain(
    "<loc>",
  );
});

test("homepage structured data is factual and SEO markup introduces no axe violations", async ({
  page,
}) => {
  await page.goto("/");
  expect(await page.title()).toBe(
    "ציפורי הסעות | חברת הסעות בשרון, חדרה וחיפה",
  );
  const schema = JSON.parse(
    await page.locator('script[type="application/ld+json"]').innerText(),
  );
  expect(schema.map((item: { "@type": string }) => item["@type"])).toEqual([
    "LocalBusiness",
    "Service",
    "WebSite",
  ]);
  expect(schema[0].telephone).toBe("+972508291077");
  expect(schema[0].areaServed.name).toContain("חיפה");
  expect(schema[1].serviceType).toContain("הסעות למוסדות חינוך");
  expect(schema[1].provider["@id"]).toBe(schema[0]["@id"]);
  expect(schema[2].publisher["@id"]).toBe(schema[0]["@id"]);
  expect(schema[2].inLanguage).toBe("he-IL");
  expect(schema[0].sameAs).toBeUndefined();
  expect(schema[0].address).toBeUndefined();
  expect(schema[0].url).toBeUndefined();
  // Audit final rendered colors after the existing entrance transitions settle.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter((animation) =>
          Number.isFinite(animation.effect?.getComputedTiming().endTime),
        )
        .map((animation) => animation.finished.catch(() => undefined)),
    );
  });
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
});

test("prerendered semantics, routes, internal links and vehicle image SEO", async ({
  page,
  request,
}) => {
  for (const route of ["/", "/accessibility/", "/privacy/"]) {
    const response = await request.get(route);
    expect(response.status()).toBe(200);
    const staticHtml = await response.text();
    expect(staticHtml).toContain("<main");
    expect(staticHtml).not.toContain("<!--app-html-->");
    await page.goto(route);
    const levels = await page
      .locator("main h1, main h2, main h3")
      .evaluateAll((nodes) => nodes.map((n) => Number(n.tagName[1])));
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i++)
      expect(levels[i]).toBeLessThanOrEqual(levels[i - 1] + 1);
    const targets = await page
      .locator('a[href^="#"]')
      .evaluateAll((nodes) =>
        nodes.map((n) => (n as HTMLAnchorElement).hash.slice(1)),
      );
    for (const target of targets)
      expect(await page.locator(`[id="${target}"]`).count()).toBe(1);
  }
  for (const [route, location] of [
    ["/index.html", "/"],
    ["/accessibility", "/accessibility/"],
    ["/accessibility/index.html", "/accessibility/"],
    ["/privacy", "/privacy/"],
    ["/privacy/index.html", "/privacy/"],
  ]) {
    const response = await request.get(route, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(location);
  }
  const social = await request.get("/social/zipori-tours-og.png", {
    headers: { accept: "text/html" },
  });
  expect(social.status()).toBe(200);
  expect(social.headers()["content-type"]).toContain("image/png");
  await page.goto("/");
  const photos = page.locator('img[src^="/media/"]');
  await expect(photos).toHaveCount(4);
  for (const photo of await photos.all()) {
    await expect(photo).toHaveAttribute("alt", /.{12,}/);
    await expect(photo).toHaveAttribute("loading", "lazy");
    await expect(photo).toHaveAttribute("width", /^[1-9]\d*$/);
    await expect(photo).toHaveAttribute("height", /^[1-9]\d*$/);
    await expect(photo).toHaveAttribute("srcset", /480w.*800w/);
    await expect(photo).toHaveAttribute("sizes", /.+/);
    await photo.scrollIntoViewIfNeeded();
    await expect
      .poll(() => photo.evaluate((i) => (i as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0);
    expect(
      await photo.evaluate((i) =>
        Math.abs(
          i.getBoundingClientRect().width / i.getBoundingClientRect().height -
            Number(i.getAttribute("width")) / Number(i.getAttribute("height")),
        ),
      ),
    ).toBeLessThan(0.02);
  }
});

test("SEO changes preserve responsive rendering and local loading stability", async ({
  page,
}, testInfo) => {
  const metrics = [];
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      const measurements = { cls: 0, lcp: 0 };
      Object.assign(window, { seoMeasurements: measurements });
      new PerformanceObserver((list) => {
        for (const item of list.getEntries()) {
          const shift = item as PerformanceEntry & {
            hadRecentInput: boolean;
            value: number;
          };
          if (!shift.hadRecentInput) measurements.cls += shift.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        measurements.lcp = entries[entries.length - 1].startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("h1")).toBeVisible();
    await page.locator("footer").scrollIntoViewIfNeeded();
    await page.evaluate(async () => {
      await Promise.all(
        [...document.images]
          .filter((i) => i.complete && i.naturalWidth > 0)
          .map((i) => i.decode().catch(() => undefined)),
      );
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const measured = await page.evaluate(
      () =>
        (window as Window & { seoMeasurements?: { cls: number; lcp: number } })
          .seoMeasurements!,
    );
    expect(measured.cls).toBeLessThan(0.1);
    metrics.push({ width, ...measured });
  }
  await testInfo.attach("local-layout-metrics", {
    body: JSON.stringify(metrics),
    contentType: "application/json",
  });
});
