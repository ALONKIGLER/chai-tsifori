import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const pages = ["/", "/accessibility/", "/privacy/", "/release-missing-page"];
const tags = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"];
async function stableLayout(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().map((a) => a.finished));
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
}
async function closeTools(page: Page) {
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "פתיחת הגדרות נגישות" }),
  ).toHaveAttribute("aria-expanded", "false");
}

test("release: eight widths, semantics, meaningful images and interactive target sizes", async ({
  page,
}) => {
  test.setTimeout(90000);
  for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "he");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("h1")).toHaveCount(1);
    expect(
      await page
        .locator("svg")
        .evaluateAll((els) =>
          els.every((el) => !!el.closest('[aria-hidden="true"]')),
        ),
    ).toBeTruthy();
    await noOverflow(page);
    for (const image of await page.locator("img").all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(async (el) => {
        await (el as HTMLImageElement).decode();
      });
      expect((await image.getAttribute("alt"))!.length).toBeGreaterThan(6);
    }
    const headings = await page
      .locator("h1,h2,h3,h4,h5,h6")
      .evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
    for (let i = 1; i < headings.length; i++)
      expect(headings[i] - headings[i - 1]).toBeLessThanOrEqual(1);
    for (const button of await page
      .locator("button, summary, .button, .a11y-launcher")
      .all()) {
      if (!(await button.isVisible())) continue;
      const r = await button.boundingBox();
      expect(r!.width).toBeGreaterThanOrEqual(24);
      expect(r!.height).toBeGreaterThanOrEqual(24);
    }
    const launcher = page.getByRole("button", { name: "פתיחת הגדרות נגישות" });
    await launcher.click();
    await page.getByRole("button", { name: "איפוס הגדרות" }).click();
    for (let i = 0; i < 10; i++)
      await page
        .getByRole("button", { name: "הגדלת טקסט", exact: true })
        .click();
    await closeTools(page);
    await noOverflow(page);
    await launcher.click();
    await page.getByRole("button", { name: "איפוס הגדרות" }).click();
    await closeTools(page);
  }
});

test("release: 400% equivalent reflow in 320x256 CSS pixels across every page", async ({
  browser,
}) => {
  test.setTimeout(90000);
  const context = await browser.newContext({
    viewport: { width: 320, height: 256 },
    deviceScaleFactor: 4,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  for (const path of pages) {
    await page.goto("http://127.0.0.1:4173" + path);
    await noOverflow(page);
    expect(
      await page
        .locator("header")
        .evaluate((el) => getComputedStyle(el).position),
    ).toBe("relative");
    expect(
      await page
        .locator(".a11y-launcher")
        .evaluate((el) => getComputedStyle(el).position),
    ).toBe("static");
    if (path === "/") {
      expect(
        await page
          .locator(".mobile-actions")
          .evaluate((el) => getComputedStyle(el).position),
      ).toBe("static");
      const menu = page.locator('button[aria-controls="navigation"]');
      await menu.click();
      await expect(menu).toHaveAttribute("aria-expanded", "true");
      await page
        .getByRole("navigation", { name: "ניווט ראשי", exact: true })
        .getByRole("link", { name: "יצירת קשר", exact: true })
        .focus();
      await page.keyboard.press("Enter");
      await expect(menu).toHaveAttribute("aria-expanded", "false");
      await expect(page.locator("#contact")).toBeFocused();
    }
    await page.getByRole("button", { name: "פתיחת הגדרות נגישות" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    for (let i = 0; i < 15; i++) await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => !!document.activeElement?.closest("dialog")),
    ).toBeTruthy();
    await closeTools(page);
    await expect(
      page.getByRole("button", { name: "פתיחת הגדרות נגישות" }),
    ).toBeFocused();
    await stableLayout(page);
    const axe = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(
      axe.violations.map((v) => ({
        id: v.id,
        targets: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  }
  await context.close();
});

test("release: axe on every page with contrast, readable text and enlarged text", async ({
  page,
}) => {
  test.setTimeout(90000);
  for (const path of pages) {
    await page.goto(path);
    await page.getByRole("button", { name: "פתיחת הגדרות נגישות" }).click();
    await page
      .getByRole("button", { name: "ניגודיות גבוהה", exact: true })
      .click();
    await page
      .getByRole("button", { name: "שיפור קריאות הטקסט", exact: true })
      .click();
    await page
      .getByRole("button", { name: "הדגשת קישורים", exact: true })
      .click();
    await page
      .getByRole("button", { name: "עצירת אנימציות", exact: true })
      .click();
    const dialogAxe = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(dialogAxe.violations.map((v) => v.id)).toEqual([]);
    for (let i = 0; i < 10; i++)
      await page
        .getByRole("button", { name: "הגדלת טקסט", exact: true })
        .click();
    await closeTools(page);
    await noOverflow(page);
    await stableLayout(page);
    const axe = await new AxeBuilder({ page }).withTags(tags).analyze();
    expect(
      axe.violations.map((v) => ({
        id: v.id,
        targets: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
    await page.getByRole("button", { name: "פתיחת הגדרות נגישות" }).click();
    await page.getByRole("button", { name: "איפוס הגדרות" }).click();
    await closeTools(page);
  }
});

test("release: errors are announced, linked to fields and keyboard-correctable", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "המשך לשליחה ב־WhatsApp" }).click();
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("יש לתקן");
  await expect(alert.getByRole("link")).toHaveCount(4);
  await expect(page.locator("#name")).toBeFocused();
  await alert.getByRole("link", { name: "יש להזין מספר טלפון תקין." }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#phone")).toBeFocused();
  await expect(page.locator("#phone")).toHaveAttribute(
    "aria-describedby",
    "phone-error",
  );
  expect(await page.locator("#phone").ariaSnapshot()).toContain("מספר טלפון");
  await stableLayout(page);
  const axe = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(
    axe.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    })),
  ).toEqual([]);
});

test("release: privacy and accessibility statements are static, linked and factual", async ({
  page,
  request,
}) => {
  for (const path of ["privacy", "accessibility"]) {
    const redir = await request.get(`/${path}`, { maxRedirects: 0 });
    expect(redir.status()).toBe(308);
    const response = await request.get(`/${path}/`);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain("חיים ציפורי ודורון ציפורי");
    expect(html).toContain("050-5743135");
    expect(html).toContain("04-6336522");
    expect(html).toContain("noindex, nofollow");
    expect(html).not.toMatch(/טיוט|בהכנה|placeholder|lorem/i);
  }
  await page.goto("/");
  await expect(
    page.locator("footer").getByRole("link", { name: "מדיניות פרטיות" }),
  ).toHaveAttribute("href", "/privacy/");
  await expect(
    page.getByRole("link", { name: "למידע על פרטיות ודרכי פנייה" }),
  ).toHaveAttribute("href", "/privacy/");
  await expect(page.locator(".accessible-copy")).toContainText(
    "מעלון לכיסאות גלגלים",
  );
  await expect(
    page.locator("footer").getByRole("link", { name: "אלון קיגלר" }),
  ).toHaveAttribute("href", "mailto:kiglerr@gmail.com");
});

test("release: mobile menu opens into its first link and supports a complete keyboard path", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const toggle = page.locator('button[aria-controls="navigation"]');
  const links = page
    .getByRole("navigation", { name: "ניווט ראשי", exact: true })
    .getByRole("link");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(links.first()).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(links.nth(1)).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(links.first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Space");
  await expect(links.first()).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  await expect(links.last()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#contact")).toBeFocused();
});
