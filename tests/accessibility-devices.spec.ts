import { test, expect, type Locator } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const device of [
  { name: "desktop", width: 1440, height: 1000, mobile: false },
  { name: "mobile touch", width: 390, height: 844, mobile: true },
]) {
  test.describe(device.name, () => {
    test.use({
      viewport: { width: device.width, height: device.height },
      isMobile: device.mobile,
      hasTouch: device.mobile,
    });
    test("every accessibility action changes the rendered page and survives reload", async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const activate = (locator: Locator) =>
        device.mobile ? locator.tap() : locator.click();
      await page.goto("/");
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          document.getAnimations().map((animation) => animation.finished),
        );
      });
      const inputBaseSize = await page
        .locator("#name")
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      const logo = page.locator("header .logo-image");
      expect(
        await logo.evaluate(
          (image) => (image as HTMLImageElement).naturalWidth,
        ),
      ).toBe(1978);
      expect(
        await logo.evaluate(
          (image) => (image as HTMLImageElement).naturalHeight,
        ),
      ).toBe(795);
      const launcher = page.getByRole("button", {
        name: "פתיחת הגדרות נגישות",
      });
      await activate(launcher);
      const controls = [
        { name: "ניגודיות גבוהה", attr: "contrast" },
        { name: "הדגשת קישורים", attr: "links" },
        { name: "שיפור קריאות הטקסט", attr: "readable" },
        { name: "עצירת אנימציות", attr: "stop-motion" },
      ];
      for (const control of controls) {
        const button = page.getByRole("button", {
          name: control.name,
          exact: true,
        });
        await activate(button);
        await expect(button).toHaveAttribute("aria-pressed", "true");
        await expect(page.locator("html")).toHaveAttribute(
          `data-a11y-${control.attr}`,
          "",
        );
        if (control.attr === "contrast")
          expect(
            await page
              .locator("body")
              .evaluate((el) => getComputedStyle(el).backgroundColor),
          ).toBe("rgb(0, 0, 0)");
        if (control.attr === "links")
          expect(
            await page
              .locator(".hero-actions a")
              .first()
              .evaluate((el) => getComputedStyle(el).textDecorationLine),
          ).toContain("underline");
        if (control.attr === "readable")
          expect(
            await page
              .locator("body")
              .evaluate((el) => getComputedStyle(el).fontFamily),
          ).toContain("Arial");
        if (control.attr === "stop-motion")
          expect(
            await page
              .locator(".hero-actions a")
              .first()
              .evaluate((el) => getComputedStyle(el).transitionDuration),
          ).toBe("0s");
        await activate(button);
        await expect(button).toHaveAttribute("aria-pressed", "false");
        await expect(page.locator("html")).not.toHaveAttribute(
          `data-a11y-${control.attr}`,
          "",
        );
      }
      for (const control of controls)
        await activate(
          page.getByRole("button", { name: control.name, exact: true }),
        );
      for (let i = 0; i < 10; i++)
        await activate(
          page.getByRole("button", { name: "הגדלת טקסט", exact: true }),
        );
      await expect(page.locator("output")).toHaveText("200%");
      expect(
        await page
          .locator("html")
          .evaluate((el) => getComputedStyle(el).fontSize),
      ).toBe("32px");
      expect(
        await page
          .locator("#name")
          .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
      ).toBeCloseTo(inputBaseSize * 2, 2);
      await activate(page.getByRole("button", { name: "סגירת הגדרות נגישות" }));
      await page.reload();
      for (const control of controls)
        await expect(page.locator("html")).toHaveAttribute(
          `data-a11y-${control.attr}`,
          "",
        );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBeTruthy();
      const axe = await new AxeBuilder({ page })
        .withTags([
          "wcag2a",
          "wcag2aa",
          "wcag21aa",
          "wcag22aa",
          "best-practice",
        ])
        .analyze();
      expect(
        axe.violations.map((item) => ({
          id: item.id,
          targets: item.nodes.map((node) => node.target),
        })),
      ).toEqual([]);
      await activate(launcher);
      await activate(
        page.getByRole("button", { name: "הקטנת טקסט", exact: true }),
      );
      await expect(page.locator("output")).toHaveText("190%");
      const report = page.getByRole("link", { name: "דיווח על בעיית נגישות" });
      expect(
        decodeURIComponent((await report.getAttribute("href")) || ""),
      ).toBe("mailto:ziporitours@gmail.com?subject=דיווח על בעיית נגישות באתר");
      await activate(page.getByRole("button", { name: "איפוס הגדרות" }));
      await expect(page.locator("output")).toHaveText("100%");
      await expect(
        page.getByRole("button", { name: "הקטנת טקסט", exact: true }),
      ).toBeDisabled();
      for (const control of controls)
        await expect(
          page.getByRole("button", { name: control.name, exact: true }),
        ).toHaveAttribute("aria-pressed", "false");
      await activate(page.getByRole("button", { name: "סגירת הגדרות נגישות" }));
      await expect(launcher).toBeFocused();
      if (device.mobile) {
        const button = await launcher.boundingBox(),
          dock = await page.locator(".mobile-actions").boundingBox();
        expect(button!.y).toBeGreaterThanOrEqual(dock!.y);
        expect(button!.y + button!.height).toBeLessThanOrEqual(
          dock!.y + dock!.height,
        );
        for (const link of await page.locator(".mobile-actions a").all()) {
          const rect = await link.boundingBox();
          expect(rect!.x).toBeGreaterThanOrEqual(button!.x + button!.width);
        }
      }
      await activate(launcher);
      await activate(
        page.getByRole("dialog").getByRole("link", { name: "הצהרת נגישות" }),
      );
      await expect(
        page.getByRole("heading", { name: "הצהרת נגישות", exact: true }),
      ).toBeVisible();
      expect(errors).toEqual([]);
      await page.screenshot({
        path: `.qa/latest-${device.mobile ? "mobile" : "desktop"}-statement.png`,
        fullPage: true,
      });
    });
  });
}
