import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function settled(page: Page) {
  await expect(
    page.getByRole("button", { name: "פתיחת הגדרות נגישות" }),
  ).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().map((a) => a.finished));
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
}
async function openNavigation(page: Page) {
  const button = page.getByRole("button", { name: "פתיחת תפריט", exact: true });
  if (await button.isVisible()) {
    await button.click();
    await expect(
      page
        .getByRole("navigation", { name: "ניווט ראשי", exact: true })
        .getByRole("link")
        .first(),
    ).toBeFocused();
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
  }
}
const checks = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"];

test("every navigation item, service CTA and FAQ works; content is final", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await settled(page);
  await expect(page.locator("h1")).toHaveCount(1);
  expect(await page.locator("body").innerText()).not.toMatch(
    /טיוט|בהכנה|טרם פורס|lorem|coming soon/i,
  );
  await expect(page.locator("footer")).toContainText(
    "עיצוב ופיתוח האתר: אלון קיגלר",
  );
  await expect(
    page.locator('footer a[href="mailto:kiglerr@gmail.com"]'),
  ).toBeVisible();
  for (const [name, id] of [
    ["ראשי", "home"],
    ["השירותים שלנו", "services"],
    ["אודות", "about"],
    ["שאלות נפוצות", "faq"],
    ["יצירת קשר", "contact"],
  ]) {
    await openNavigation(page);
    await page
      .getByRole("navigation", { name: "ניווט ראשי", exact: true })
      .getByRole("link", { name, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator(`#${id}`)).toBeFocused();
    const top = await page
      .locator(`#${id}`)
      .evaluate((el) => el.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(-1);
    const toggle = page.getByRole("button", {
      name: "פתיחת תפריט",
      exact: true,
    });
    if (await toggle.isVisible())
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
  }
  for (const link of await page.locator(".service-card a").all()) {
    await link.click();
    await expect(page).toHaveURL(/#contact$/);
  }
  for (const detail of await page.locator("details").all()) {
    await detail.locator("summary").click();
    await expect(detail).toHaveAttribute("open", "");
    expect((await detail.locator("p").innerText()).length).toBeGreaterThan(15);
    await detail.locator("summary").click();
    await expect(detail).not.toHaveAttribute("open", "");
  }
  for (const link of await page.locator("footer nav a").all()) {
    const href = await link.getAttribute("href");
    await link.click();
    expect(new URL(page.url()).hash).toBe(href);
  }
  if (test.info().project.use.hasTouch) {
    await openNavigation(page);
    await page.locator("#navigation a").first().tap();
    await expect(page).toHaveURL(/#home$/);
  }
  const logo = page.locator("header img");
  expect(
    await logo.evaluate((el) => (el as HTMLImageElement).complete),
  ).toBeTruthy();
  const ratio = await logo.evaluate((el) => {
    const image = el as HTMLImageElement;
    const r = el.getBoundingClientRect();
    return Math.abs(
      r.width / r.height - image.naturalWidth / image.naturalHeight,
    );
  });
  expect(ratio).toBeLessThan(0.01);
  expect(errors).toEqual([]);
});

test("all rendered phone, WhatsApp and email links are clickable without transmission", async ({
  page,
}) => {
  await page.goto("/");
  await settled(page);
  await page.evaluate(() => {
    (window as unknown as { contacts: string[] }).contacts = [];
    document.addEventListener(
      "click",
      (event) => {
        const anchor = (event.target as Element).closest("a");
        if (anchor && /^(tel:|mailto:|https:\/\/wa\.me\/)/.test(anchor.href)) {
          event.preventDefault();
          (window as unknown as { contacts: string[] }).contacts.push(
            anchor.getAttribute("href")!,
          );
        }
      },
      true,
    );
  });
  const expected: string[] = [];
  for (const link of await page
    .locator('a[href^="tel:"],a[href^="mailto:"],a[href^="https://wa.me/"]')
    .all()) {
    if (!(await link.isVisible())) continue;
    const href = (await link.getAttribute("href"))!;
    expected.push(href);
    await link.click();
  }
  expect(
    await page.evaluate(
      () => (window as unknown as { contacts: string[] }).contacts,
    ),
  ).toEqual(expected);
  expect(expected).toContain("tel:+972508291077");
  expect(expected).toContain("tel:+972505743135");
  expect(expected).toContain("https://wa.me/972508291077");
  expect(expected).toContain("mailto:ziporitours@gmail.com");
  expect(expected).toContain("mailto:kiglerr@gmail.com");
  for (const href of expected) {
    if (href.startsWith("tel:"))
      expect(["tel:+972508291077", "tel:+972505743135"]).toContain(href);
    if (href.startsWith("https://wa.me"))
      expect(href).toBe("https://wa.me/972508291077");
  }
});

test("required fields, invalid boundaries and all seven services generate correct safe handoffs", async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as unknown as { handoffs: string[] }).handoffs = [];
    window.open = (url) => {
      (window as unknown as { handoffs: string[] }).handoffs.push(String(url));
      return null;
    };
  });
  await page.goto("/");
  await settled(page);
  await settled(page);
  const submit = page.getByRole("button", { name: "המשך לשליחה ב־WhatsApp" });
  await submit.click();
  await expect(page.locator("#name")).toBeFocused();
  await expect(
    page.locator("input[aria-invalid=true],select[aria-invalid=true]"),
  ).toHaveCount(4);
  await page.locator("#name").fill("בדיקת פרסום בלבד");
  await page.locator("#service").selectOption("אחר");
  await page.locator("#consent").check();
  for (const invalid of [
    "000000000",
    "012345678901234",
    "+972012345678",
    "abcdef12345",
    "050",
  ]) {
    await page.locator("#phone").fill(invalid);
    await submit.click();
    await expect(page.locator("#phone")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  }
  await page.locator("#phone").fill("+972 50-8291077");
  for (const invalid of ["0", "-1", "1.5"]) {
    await page.locator("#passengers").fill(invalid);
    await submit.click();
    await expect(page.locator("#passengers")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  }
  await page.locator("#passengers").fill("");
  await page.locator("#consent").uncheck();
  await submit.click();
  await expect(page.locator("#consent")).toBeFocused();
  await page.locator("#consent").check();
  const services = await page.locator("#service option").allTextContents();
  expect(services.slice(1)).toEqual([
    "עיריות ומועצות",
    "הסעות נגישות",
    "מוסדות חינוך",
    "הסעות עובדים",
    "אירועים",
    "טיולים וימי גיבוש",
    "אחר",
  ]);
  for (const service of services.slice(1)) {
    await page.locator("#service").selectOption(service);
    await submit.click();
  }
  const handoffs = await page.evaluate(
    () => (window as unknown as { handoffs: string[] }).handoffs,
  );
  expect(handoffs).toHaveLength(7);
  for (let i = 0; i < handoffs.length; i++) {
    const url = new URL(handoffs[i]);
    expect(url.origin + url.pathname).toBe("https://wa.me/972508291077");
    const message = url.searchParams.get("text")!;
    expect(message).toContain("שם מלא: בדיקת פרסום בלבד");
    expect(message).toContain(`סוג הסעה: ${services[i + 1]}`);
    expect(message).not.toContain("undefined");
    expect(message).not.toContain("מספר נוסעים:");
  }
  await page.locator("#organization").fill("בדיקה & שותפים");
  await page.locator("#passengers").fill("20");
  await page.locator("#date").fill("2026-12-25");
  await page.locator("#pickup").fill("אזור השרון");
  await page.locator("#destination").fill("יעד לתיאום");
  await page.locator("#details").fill("בדיקה בלבד: <script> + & ? #");
  await submit.click();
  const last = await page.evaluate(() =>
    (window as unknown as { handoffs: string[] }).handoffs.at(-1)!,
  );
  const text = new URL(last).searchParams.get("text");
  for (const value of [
    "בדיקה & שותפים",
    "20",
    "2026-12-25",
    "אזור השרון",
    "יעד לתיאום",
    "<script> + & ? #",
  ])
    expect(text).toContain(value);
  const fallback = page.getByRole("link", {
    name: "אם החלון לא נפתח, המשיכו מכאן ל־WhatsApp",
  });
  await expect(fallback).toHaveAttribute("href", last);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(stored).not.toContain("בדיקת פרסום");
  expect(stored).not.toContain("8291077");
});

test("axe scans every page, form errors, open FAQ, modal and high contrast", async ({
  page,
}) => {
  const report = [];
  for (const path of [
    "/",
    "/accessibility/",
    "/privacy/",
    "/unavailable-audit-route",
  ]) {
    await page.goto(path);
    await settled(page);
    const result = await new AxeBuilder({ page }).withTags(checks).analyze();
    report.push({
      path,
      violations: result.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    });
  }
  await page.goto("/");
  await page.getByRole("button", { name: "המשך לשליחה ב־WhatsApp" }).click();
  for (const summary of await page.locator("summary").all())
    await summary.click();
  report.push({
    path: "errors-and-faq",
    violations: (
      await new AxeBuilder({ page }).withTags(checks).analyze()
    ).violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target),
    })),
  });
  await page.getByRole("button", { name: "פתיחת הגדרות נגישות" }).click();
  report.push({
    path: "dialog",
    violations: (
      await new AxeBuilder({ page }).withTags(checks).analyze()
    ).violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target),
    })),
  });
  await page
    .getByRole("button", { name: "ניגודיות גבוהה", exact: true })
    .click();
  await page.keyboard.press("Escape");
  report.push({
    path: "high-contrast",
    violations: (
      await new AxeBuilder({ page }).withTags(checks).analyze()
    ).violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target),
    })),
  });
  await test.info().attach("final-axe", {
    body: JSON.stringify(report, null, 2),
    contentType: "application/json",
  });
  expect(report.filter((r) => r.violations.length)).toEqual([]);
});

test("320px reflow, readable spacing and 200% text retain every control", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/");
  await settled(page);
  await page.addStyleTag({
    content:
      "p,li,summary,label,a,button {letter-spacing:.12em!important;word-spacing:.16em!important;line-height:1.5!important;} p {margin-bottom:2em!important;}",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "פתיחת הגדרות נגישות" }).click();
  for (let i = 0; i < 10; i++)
    await page.getByRole("button", { name: "הגדלת טקסט", exact: true }).click();
  await page.keyboard.press("Escape");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
  for (const field of await page
    .locator("input:not([type=checkbox]),select,textarea")
    .all()) {
    await expect(field).toBeEnabled();
    const r = await field.boundingBox();
    expect(r!.width).toBeLessThanOrEqual(320);
  }
  await page.getByRole("button", { name: "פתיחת הגדרות נגישות" }).click();
  await page.getByRole("button", { name: "איפוס הגדרות" }).click();
  await page.keyboard.press("Escape");
  await page.goto("/accessibility/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBeTruthy();
});

test("keyboard skip, mobile menu focus exit and accessible names remain usable", async ({
  page,
  browserName,
}) => {
  await page.goto("/");
  await settled(page);
  // WebKit on macOS follows Safari's default: Option+Tab includes links.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  const toggle = page.getByRole("button", { name: "פתיחת תפריט", exact: true });
  if (await toggle.isVisible()) {
    await toggle.click();
    const links = page
      .getByRole("navigation", { name: "ניווט ראשי", exact: true })
      .getByRole("link");
    await links.last().focus();
    await page.keyboard.press("Tab");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  }
  const snapshot = await page.locator("main").ariaSnapshot();
  expect(snapshot).toContain('heading "הדרך שלכם. האחריות שלנו." [level=1]');
  expect(snapshot).toContain('textbox "שם מלא *"');
  await page.getByRole("button", { name: "פתיחת הגדרות נגישות" }).focus();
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
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "פתיחת הגדרות נגישות" }),
  ).toBeFocused();
});

test("no-JavaScript view exposes content and contact but cannot transmit form data", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4173/");
  await expect(page.locator("h1")).toContainText("הדרך שלכם.");
  await expect(page.locator("#name")).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "המשך לשליחה ב־WhatsApp" }),
  ).toBeDisabled();
  await expect(page.locator("noscript p")).toBeVisible();
  for (const summary of await page.locator("summary").all()) {
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(summary.locator("..")).toHaveAttribute("open", "");
  }
  await context.close();
});

test("static HTTP, 404, CSP, SEO and zero external runtime requests", async ({
  page,
  request,
}) => {
  const root = await request.get("/");
  expect(root.status()).toBe(200);
  const html = await root.text();
  expect(html).toContain("הסעות באזור השרון");
  expect(html).not.toMatch(/טיוט|בהכנה|טרם פורס/);
  expect(html).toContain("noindex, nofollow");
  expect(root.headers()["content-security-policy"]).toContain(
    "form-action 'none'",
  );
  expect(root.headers()["content-security-policy"]).toContain(
    "script-src 'self'",
  );
  const missing = await request.get("/missing-production-page", {
    headers: { accept: "text/html" },
  });
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("העמוד לא נמצא");
  for (const path of ["/accessibility", "/accessibility/index.html"]) {
    const redirect = await request.get(path, { maxRedirects: 0 });
    expect(redirect.status()).toBe(308);
    expect(redirect.headers().location).toBe("/accessibility/");
  }
  const outside: string[] = [];
  const violations: string[] = [];
  page.on("request", (req) => {
    if (
      !req.url().startsWith("http://127.0.0.1:4173/") &&
      !req.url().startsWith("data:")
    )
      outside.push(req.url());
  });
  await page.addInitScript(() => {
    (window as unknown as { cspErrors: string[] }).cspErrors = [];
    document.addEventListener("securitypolicyviolation", (event) =>
      (window as unknown as { cspErrors: string[] }).cspErrors.push(
        event.violatedDirective,
      ),
    );
  });
  for (const path of [
    "/",
    "/accessibility/",
    "/privacy/",
    "/missing-production-page",
  ]) {
    await page.goto(path);
    await settled(page);
    violations.push(
      ...(await page.evaluate(
        () => (window as unknown as { cspErrors: string[] }).cspErrors,
      )),
    );
  }
  expect(outside).toEqual([]);
  expect(violations).toEqual([]);
});

test("pointer activation near the sticky header does not move the target before release", async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as unknown as { safeClicks: number }).safeClicks = 0;
    (window as unknown as { pressRects: number[] }).pressRects = [];
    for (const type of ["pointerdown", "pointerup"])
      document.addEventListener(
        type,
        (event) => {
          const link =
            event.target instanceof Element
              ? event.target.closest("a.contact-phone")
              : null;
          if (link)
            (window as unknown as { pressRects: number[] }).pressRects.push(
              link.getBoundingClientRect().top,
            );
        },
        true,
      );
    document.addEventListener(
      "click",
      (event) => {
        if (
          event.target instanceof Element &&
          event.target.closest("a.contact-phone")
        ) {
          event.preventDefault();
          (window as unknown as { safeClicks: number }).safeClicks++;
        }
      },
      true,
    );
  });
  await page.goto("/");
  await settled(page);
  const link = page.locator(".contact-phone");
  const headerHeight = await page
    .locator("header")
    .evaluate((el) => el.getBoundingClientRect().height);
  await link.evaluate(
    (el, top) =>
      scrollTo({
        top: scrollY + el.getBoundingClientRect().top - top,
        behavior: "instant",
      }),
    headerHeight - 12,
  );
  const before = (await link.boundingBox())!;
  await link.click({
    delay: 100,
    position: { x: before.width / 2, y: before.height - 2 },
  });
  expect(
    await page.evaluate(
      () => (window as unknown as { safeClicks: number }).safeClicks,
    ),
  ).toBe(1);
  const pressRects = await page.evaluate(
    () => (window as unknown as { pressRects: number[] }).pressRects,
  );
  expect(pressRects).toHaveLength(2);
  expect(Math.abs(pressRects[1] - pressRects[0])).toBeLessThan(2);
});
