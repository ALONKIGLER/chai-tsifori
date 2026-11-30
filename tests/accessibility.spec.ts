import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const launcher = "פתיחת הגדרות נגישות";
const tags = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
];
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.locator("main").waitFor();
});
test("axe: homepage, dialog, contrast, readable and statement", async ({
  page,
}) => {
  const results = [];
  for (const state of ["home", "dialog", "contrast", "readable", "statement"]) {
    if (state === "dialog")
      await page.getByRole("button", { name: launcher }).click();
    if (state === "contrast") {
      await page
        .getByRole("button", { name: "ניגודיות גבוהה", exact: true })
        .click();
      await page.keyboard.press("Escape");
    }
    if (state === "readable") {
      await page.getByRole("button", { name: launcher }).click();
      await page
        .getByRole("button", { name: "ניגודיות גבוהה", exact: true })
        .click();
      await page
        .getByRole("button", { name: "שיפור קריאות הטקסט", exact: true })
        .click();
      await page.keyboard.press("Escape");
    }
    if (state === "statement") await page.goto("/accessibility");
    await page.evaluate(async () => {
      await Promise.all(
        document.getAnimations().map((animation) => animation.finished),
      );
    });
    const result = await new AxeBuilder({ page }).withTags(tags).analyze();
    results.push({
      state,
      passes: result.passes.length,
      incomplete: result.incomplete.map((x) => x.id),
      violations: result.violations.map((x) => ({
        id: x.id,
        impact: x.impact,
        nodes: x.nodes.map((n) => ({
          target: n.target,
          summary: n.failureSummary,
        })),
      })),
    });
  }
  await test.info().attach("axe-results", {
    body: JSON.stringify(results, null, 2),
    contentType: "application/json",
  });
  expect(
    results.flatMap((x) => x.violations.map((v) => ({ state: x.state, ...v }))),
  ).toEqual([]);
});
for (const width of [320, 375, 390, 768, 1024, 1440])
  test(`responsive ${width}px and text 200%`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    const overflow = () =>
      page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
    let size = await overflow();
    expect(size.scroll).toBeLessThanOrEqual(size.client + 1);
    await page.screenshot({ path: `.qa/home-${width}.png`, fullPage: true });
    await page.getByRole("button", { name: launcher }).click();
    for (let i = 0; i < 10; i++)
      await page
        .getByRole("button", { name: "הגדלת טקסט", exact: true })
        .click();
    await expect(page.locator("output")).toHaveText("200%");
    await expect(
      page.getByRole("button", { name: "הגדלת טקסט", exact: true }),
    ).toBeDisabled();
    size = await overflow();
    expect(size.scroll).toBeLessThanOrEqual(size.client + 1);
    const dialog = await page.getByRole("dialog").boundingBox();
    expect(dialog!.width).toBeLessThanOrEqual(width);
    await page.getByRole("button", { name: "סגירת הגדרות נגישות" }).click();
    size = await overflow();
    expect(size.scroll).toBeLessThanOrEqual(size.client + 1);
    await page.screenshot({ path: `.qa/text200-${width}.png`, fullPage: true });
    await page.getByRole("button", { name: launcher }).click();
    await page.getByRole("button", { name: "הקטנת טקסט", exact: true }).click();
    await expect(page.locator("output")).toHaveText("190%");
  });
test("all preferences persist, reset, keyboard focus trap and escape", async ({
  page,
}) => {
  await page.getByRole("button", { name: launcher }).focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "סגירת הגדרות נגישות" }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(
    page.getByRole("link", { name: "דיווח על בעיית נגישות" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "סגירת הגדרות נגישות" }),
  ).toBeFocused();
  for (const name of [
    "ניגודיות גבוהה",
    "הדגשת קישורים",
    "שיפור קריאות הטקסט",
    "עצירת אנימציות",
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(
      page.getByRole("button", { name, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  }
  await expect(page.locator("html")).toHaveAttribute(
    "data-a11y-stop-motion",
    "",
  );
  expect(
    await page
      .locator("html")
      .evaluate((el) => getComputedStyle(el).scrollBehavior),
  ).toBe("auto");
  expect(
    await page
      .locator(".hero-actions a")
      .first()
      .evaluate((el) => getComputedStyle(el).textDecorationLine),
  ).toContain("underline");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: launcher })).toBeFocused();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-a11y-contrast", "");
  await page.getByRole("button", { name: launcher }).click();
  await page.getByRole("button", { name: "איפוס הגדרות" }).click();
  for (const attr of [
    "contrast",
    "links",
    "readable",
    "stop-motion",
    "resized",
  ])
    await expect(page.locator("html")).not.toHaveAttribute(
      `data-a11y-${attr}`,
      "",
    );
  await expect(page.locator("output")).toHaveText("100%");
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("zipori:accessibility:v1")!),
  );
  expect(stored).toEqual({
    textSize: 100,
    contrast: false,
    links: false,
    readable: false,
    stopMotion: false,
  });
  await page.getByRole("link", { name: "הצהרת נגישות" }).last().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "הצהרת נגישות",
  );
});
test("keyboard traverses site, form, FAQ, contact and accessibility without covered focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "דלגו לתוכן המרכזי" }),
  ).toBeFocused();
  const seen = new Set<string>();
  const covered = [];
  for (let i = 0; i < 85; i++) {
    await page.keyboard.press("Tab");
    const item = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const r = el.getBoundingClientRect();
      const point = document.elementFromPoint(
        r.left + r.width / 2,
        r.top + r.height / 2,
      );
      return {
        tag: el.tagName,
        name: el.getAttribute("aria-label") || el.textContent || "",
        id: el.id,
        covered:
          r.width > 0 && r.height > 0 && point !== el && !el.contains(point),
        top: r.top,
        bottom: r.bottom,
      };
    });
    seen.add(item.tag);
    if (item.covered && !["BODY", "HTML"].includes(item.tag))
      covered.push(item);
  }
  expect([...seen]).toEqual(
    expect.arrayContaining([
      "INPUT",
      "SELECT",
      "TEXTAREA",
      "SUMMARY",
      "BUTTON",
      "A",
    ]),
  );
  expect(covered).toEqual([]);
  const first = page.locator("summary").first();
  await first.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("details").first()).toHaveAttribute("open", "");
  await page.keyboard.press("Space");
  await expect(page.locator("details").first()).not.toHaveAttribute("open", "");
  await page.getByRole("button", { name: "פתיחת תפריט" }).click();
  await page
    .getByRole("navigation", { name: "ניווט ראשי" })
    .getByRole("link")
    .first()
    .focus();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "פתיחת תפריט" })).toBeFocused();
});
test("WhatsApp validation and encoded handoff remain unchanged; no personal data stored", async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as unknown as { handoffs: string[] }).handoffs = [];
    window.open = (url) => {
      (window as unknown as { handoffs: string[] }).handoffs.push(String(url));
      return null;
    };
  });
  await page.reload();
  await page.getByRole("button", { name: "המשך לשליחה ב־WhatsApp" }).click();
  await expect(page.locator("#name")).toBeFocused();
  await expect(page.locator("[aria-invalid=true]")).toHaveCount(4);
  await page.locator("#name").fill("בדיקת נגישות");
  await page.locator("#phone").fill("0500000000");
  await page.locator("#organization").fill("ארגון בדיקה");
  await page.locator("#service").selectOption("עיריות ומועצות");
  await page.locator("#passengers").fill("12");
  await page.locator("#date").fill("2026-12-20");
  await page.locator("#pickup").fill("אזור השרון");
  await page.locator("#destination").fill("יעד בדיקה");
  await page.locator("#details").fill("בדיקה בלבד & סימנים + ?");
  await page.locator("#consent").check();
  await page.getByRole("button", { name: "המשך לשליחה ב־WhatsApp" }).click();
  const url = await page.evaluate(
    () => (window as unknown as { handoffs: string[] }).handoffs[0],
  );
  expect(url).toMatch(/^https:\/\/wa.me\/972508291077\?text=/);
  const text = new URL(url).searchParams.get("text");
  for (const item of [
    "בדיקת נגישות",
    "0500000000",
    "12",
    "2026-12-20",
    "אזור השרון",
    "בדיקה בלבד & סימנים + ?",
  ])
    expect(text).toContain(item);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(stored).not.toContain("0500000000");
  expect(stored).not.toContain("בדיקת נגישות");
  await expect(page.getByRole("status")).toContainText("שליחה");
});
test("200% display zoom, reduced motion and blocked storage", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: launcher }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.screenshot({ path: ".qa/display200.png", fullPage: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  expect(
    await page
      .locator("html")
      .evaluate((el) => getComputedStyle(el).scrollBehavior),
  ).toBe("auto");
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  await page.reload();
  await page.getByRole("button", { name: launcher }).click();
  await expect(page.locator("p[role=status]")).toContainText(
    "שמירה מקומית אינה זמינה",
  );
  await page
    .getByRole("button", { name: "ניגודיות גבוהה", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-a11y-contrast", "");
});

test("axe: validation errors, expanded FAQ and 200% text at 320px", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "המשך לשליחה ב־WhatsApp" }).click();
  await page.locator("summary").first().click();
  const errors = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(errors.violations.map((x) => x.id)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 900 });
  await page.getByRole("button", { name: launcher }).click();
  for (let i = 0; i < 10; i++)
    await page.getByRole("button", { name: "הגדלת טקסט", exact: true }).click();
  await page.keyboard.press("Escape");
  const enlarged = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(enlarged.violations.map((x) => x.id)).toEqual([]);
});
test("static statement route and current SEO are served without client rendering", async ({
  request,
}) => {
  const redirect = await request.get("/accessibility", { maxRedirects: 0 });
  expect(redirect.status()).toBe(308);
  expect(redirect.headers().location).toBe("/accessibility/");
  const response = await request.get("/accessibility/");
  expect(response.status()).toBe(200);
  const body = await response.text();
  expect(body).toContain("<h1>הצהרת נגישות</h1>");
  expect(body).not.toMatch(/טיוט|בהכנה|טרם פורס/);
  expect(body).toContain("noindex, nofollow");
  const home = await (await request.get("/")).text();
  expect(home).toContain("הסעות באזור השרון");
  expect(home).toContain("חדרה, חיפה והסביבה");
  expect(home).toContain('"areaServed":{"@type":"Country","name":"ישראל"}');
});
test("accessible names, roles and modal states are exposed to assistive technology", async ({
  page,
}) => {
  const main = await page.locator("main").ariaSnapshot();
  expect(main).toContain('heading "הדרך שלכם. האחריות שלנו." [level=1]');
  expect(main).toContain('textbox "שם מלא *"');
  await page.getByRole("button", { name: launcher }).click();
  const dialog = await page.getByRole("dialog").ariaSnapshot();
  expect(dialog).toContain('button "ניגודיות גבוהה"');
  expect(dialog).toContain("גודל הטקסט הנוכחי");
  await page
    .getByRole("button", { name: "ניגודיות גבוהה", exact: true })
    .click();
  expect(await page.getByRole("dialog").ariaSnapshot()).toContain("[pressed]");
});
test("computed text, button and control border contrast ratios", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  const values = await page.evaluate(() => {
    const rgb = (s: string) =>
      s
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number);
    const lum = (color: number[]) => {
      const c = color.map((v) => {
        v /= 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
    };
    const contrast = (a: string, b: string) => {
      const x = lum(rgb(a)),
        y = lum(rgb(b));
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    };
    const checks: [string, string, string, number][] = [
      ["body text", ".hero-detail", ".hero", 4.5],
      ["large blue heading", "h1 em", ".hero", 3],
      ["primary button", ".hero-actions .button", ".hero-actions .button", 4.5],
      ["public CTA", ".public-section .button", ".public-section .button", 4.5],
      ["field label", ".field label", "form", 4.5],
      ["footer credit", ".footer-bottom", "footer", 4.5],
    ];
    const results = checks.map(([name, fg, bg, min]) => {
      const first = document.querySelector(fg)!,
        second = document.querySelector(bg)!;
      let background = getComputedStyle(second).backgroundColor;
      let ancestor = second.parentElement;
      while (background === "rgba(0, 0, 0, 0)" && ancestor) {
        background = getComputedStyle(ancestor).backgroundColor;
        ancestor = ancestor.parentElement;
      }
      return {
        name,
        ratio: contrast(getComputedStyle(first).color, background),
        min,
      };
    });
    results.push({
      name: "input boundary",
      ratio: contrast(
        getComputedStyle(document.querySelector("#name")!).borderColor,
        "rgb(255,255,255)",
      ),
      min: 3,
    });
    return results;
  });
  await test.info().attach("contrast-results", {
    body: JSON.stringify(values, null, 2),
    contentType: "application/json",
  });
  for (const item of values)
    expect(item.ratio, `${item.name}: ${item.ratio}`).toBeGreaterThanOrEqual(
      item.min,
    );
});
