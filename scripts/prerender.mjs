import { readFile, writeFile, rm, readdir } from "node:fs/promises";
import { loadEnv } from "vite";
import { render } from "../.ssr/prerender.js";
const env = loadEnv("production", process.cwd(), "VITE_");
const raw = env.VITE_SITE_URL?.trim();
let url;
if (raw) {
  const parsed = new URL(raw);
  if (
    parsed.protocol !== "https:" ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash
  )
    throw Error("VITE_SITE_URL must be an HTTPS origin");
  url = parsed.origin;
}
const indexable = !!url && env.VITE_ALLOW_INDEXING === "true";
const font = (await readdir("dist/assets")).find(
  (file) =>
    file.startsWith("heebo-hebrew-wght-normal-") && file.endsWith(".woff2"),
);
let html = (await readFile("dist/index.html", "utf8")).replace(
  "<!--app-html-->",
  render(),
);
if (indexable) html = html.replace("noindex, nofollow", "index, follow");
const business = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: "ציפורי הסעות",
  telephone: "+972508291077",
  email: "ziporitours@gmail.com",
  areaServed: { "@type": "Place", name: "חדרה והסביבה" },
  openingHours: "Mo-Su 00:00-23:59",
  ...(url ? { url } : {}),
};
const service = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "שירותי הסעות בחדרה והסביבה",
  provider: { "@type": "LocalBusiness", name: "ציפורי הסעות" },
  areaServed: "חדרה והסביבה",
  serviceType: [
    "הסעות לעיריות ומועצות",
    "הסעות נגישות",
    "הסעות עובדים",
    "הסעות לאירועים",
    "מיניבוס עד 20 מקומות",
  ],
};
html = html.replace(
  "</head>",
  `${font ? `<link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin/>` : ""}${url ? `<link rel="canonical" href="${url}/"/><meta property="og:url" content="${url}/"/>` : ""}<script type="application/ld+json">${JSON.stringify([business, service]).replaceAll("<", "\\u003c")}</script></head>`,
);
await writeFile("dist/index.html", html);
await writeFile(
  "dist/robots.txt",
  indexable
    ? `User-agent: *\nAllow: /\nSitemap: ${url}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n",
);
await writeFile(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexable ? `<url><loc>${url}/</loc></url>` : ""}</urlset>`,
);
await writeFile(
  "dist/_headers",
  `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n${!indexable ? "  X-Robots-Tag: noindex, nofollow\n" : ""}/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`,
);
await rm(".ssr", { recursive: true, force: true });
console.log(
  `Prerendered Hebrew content. Indexing ${indexable ? "enabled" : "blocked"}.`,
);
