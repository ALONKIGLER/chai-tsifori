import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("approved business details, fleet, safety and night services are prerendered accurately", async ({
  request,
  page,
}) => {
  const response = await request.get("/");
  const html = await response.text();
  for (const text of [
    "מהשרון ועד חיפה והסביבה – מגיעים לכל יעד בארץ.",
    "חיים ציפורי ודורון ציפורי",
    "ניהול אישי. אחריות מקצועית.",
    "050-5743135",
    "04-6336522",
    "קצין בטיחות במשרה מלאה",
    "הכשרה והדרכה אחת לחודש",
    "שירותי מוניות בשעות הלילה",
    "צי רכבים מתקדם.",
  ])
    expect(html).toContain(text);
  expect(html).not.toMatch(/חי ציפורי|טיוט|בהכנה/);
  expect(html).not.toContain('rel="canonical"');
  expect(html).not.toContain('property="og:url"');
  expect(html).not.toContain("zipori-tours.co.il");
  const schema = JSON.parse(
    html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1],
  );
  expect(schema[0].areaServed.name).toBe("השרון, חדרה, חיפה והסביבה");
  expect(schema[0].telephone).toBe("+972508291077");
  expect(schema[0].contactPoint[1].telephone).toBe("+972505743135");
  expect(schema[0].faxNumber).toBe("+97246336522");
  expect(schema[1].areaServed).toEqual({ "@type": "Country", name: "ישראל" });
  await page.goto("/");
  await expect(page.locator("details")).toHaveCount(10);
  await expect(page.locator(".mobile-actions a").first()).toHaveAttribute(
    "href",
    "tel:+972508291077",
  );
  await expect(page.locator(".mobile-actions a").last()).toHaveAttribute(
    "href",
    "https://wa.me/972508291077",
  );
  await expect(page.locator(".contact-name")).toContainText("ציפורי הסעות");
});

test("all four real photographs load responsively, preserve proportions and remain accessible", async ({
  page,
  request,
}) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("response", (response) => {
    if (response.url().includes("/media/") && response.status() >= 400)
      failures.push(response.url());
  });
  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    const photos = page.locator(".vehicle-photo");
    await expect(photos).toHaveCount(4);
    for (const photo of await photos.all()) {
      await photo.scrollIntoViewIfNeeded();
      await photo.evaluate(async (el) => {
        await (el as HTMLImageElement).decode();
      });
      const info = await photo.evaluate((el) => {
        const img = el as HTMLImageElement;
        const r = img.getBoundingClientRect();
        return {
          width: r.width,
          height: r.height,
          ratio:
            Number(img.getAttribute("width")) /
            Number(img.getAttribute("height")),
          alt: img.alt,
          source: img.currentSrc,
          lazy: img.loading,
          srcset: img.srcset,
          sizes: img.sizes,
        };
      });
      expect(info.width).toBeGreaterThan(100);
      expect(info.width).toBeLessThanOrEqual(width);
      expect(Math.abs(info.width / info.height - info.ratio)).toBeLessThan(
        0.005,
      );
      expect(info.alt.length).toBeGreaterThan(20);
      expect(info.source).toMatch(/\/media\/accessible-[\w-]+\.webp$/);
      expect(info.lazy).toBe("lazy");
      expect(info.srcset.split(",")).toHaveLength(3);
      expect(info.sizes).toContain("max-width");
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBeTruthy();
  }
  expect(failures).toEqual([]);
  await expect(page.locator(".gallery-context")).toContainText(
    "אינן מייצגות את כלל צי הרכבים",
  );
  const direct = await request.get("/media/accessible-entry-480.webp", {
    headers: { accept: "text/html" },
  });
  expect(direct.status()).toBe(200);
  expect(direct.headers()["content-type"]).toContain("image/webp");
});

test("new content remains usable at 200% with keyboard and axe", async ({
  page,
}) => {
  test.setTimeout(60000);
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await page.getByRole("button", { name: "פתיחת הגדרות נגישות" }).click();
    await page.getByRole("button", { name: "איפוס הגדרות" }).click();
    for (let i = 0; i < 10; i++)
      await page
        .getByRole("button", { name: "הגדלת טקסט", exact: true })
        .click();
    await page.keyboard.press("Escape");
    const launcher = page.getByRole("button", { name: "פתיחת הגדרות נגישות" });
    await expect(launcher).toHaveAttribute("aria-expanded", "false");
    await expect(launcher).toBeFocused();
    for (const id of ["accessible-transport", "fleet"]) {
      await page.locator(`#${id}`).focus();
      await expect(page.locator(`#${id}`)).toBeFocused();
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBeTruthy();
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    expect(
      result.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  }
});
