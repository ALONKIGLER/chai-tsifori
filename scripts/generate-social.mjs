// Development-only asset generation; production builds need no browser installation.
import { chromium } from "@playwright/test";
import { readFile, mkdir } from "node:fs/promises";
const logo = (await readFile("public/brand/logo.png")).toString("base64");
const font = (
  await readFile(
    "node_modules/@fontsource-variable/heebo/files/heebo-hebrew-wght-normal.woff2",
  )
).toString("base64");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<html lang="he" dir="rtl"><style>@font-face{font-family:Heebo;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box}body{margin:0;background:#F0F7FC;color:#123C60;font-family:Heebo,Arial}main{height:630px;padding:65px 90px;border-bottom:18px solid #2878B5;position:relative;overflow:hidden}img{width:540px;height:auto;display:block;margin:0 auto 32px}h1{font-size:44px;text-align:center;margin:0;font-weight:700}p{text-align:center;font-size:28px;margin:15px 0;color:#123C60}.route{height:110px;border:16px solid #67B9E8;border-radius:120px;position:absolute;bottom:-80px;left:-30px;right:-30px}</style><main><img src="data:image/png;base64,${logo}" alt="ציפורי הסעות"><h1>הדרך שלכם. האחריות שלנו.</h1><p>מהשרון ועד חיפה והסביבה – לכל הארץ</p><div class="route"></div></main></html>`,
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  await mkdir("public/social", { recursive: true });
  await page.screenshot({ path: "public/social/zipori-tours-og.png" });
} finally {
  await browser.close();
}
