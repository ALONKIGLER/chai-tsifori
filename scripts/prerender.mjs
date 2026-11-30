import { readFile, writeFile, rm, readdir, mkdir } from "node:fs/promises";
import { loadEnv } from "vite";
import { parseArgs } from "node:util";
const { values } = parseArgs({
  options: { "out-dir": { type: "string", default: "dist" } },
});
const output = values["out-dir"];
import { render } from "../.ssr/prerender.js";
const env = loadEnv("production", process.cwd(), "VITE_");
const businessDetails = JSON.parse(await readFile("src/business.json", "utf8"));
const raw = env.VITE_SITE_URL?.trim();
let configuredUrl;
if (raw) {
  const parsed = new URL(raw);
  if (
    parsed.protocol !== "https:" ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash
  )
    throw Error("VITE_SITE_URL must be an HTTPS origin");
  configuredUrl = parsed.origin;
}
const indexable = !!configuredUrl && env.VITE_ALLOW_INDEXING === "true";
// A planned domain must not leak into canonical/schema/OG before launch approval.
const url = indexable ? configuredUrl : undefined;
const fonts = (await readdir(`${output}/assets`)).filter((file) =>
  /^heebo-(hebrew|latin)-wght-normal-.*\.woff2$/.test(file),
);
const fontPreloads = fonts
  .map(
    (font) =>
      `<link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin/>`,
  )
  .join("");
// Social previews may use the actual Pages deployment, without enabling canonical/indexing.
let socialOrigin = url;
if (!socialOrigin && process.env.CF_PAGES_URL) {
  const deployment = new URL(process.env.CF_PAGES_URL);
  if (
    deployment.protocol !== "https:" ||
    deployment.pathname !== "/" ||
    deployment.search ||
    deployment.hash
  )
    throw Error("CF_PAGES_URL must be an HTTPS origin");
  socialOrigin = deployment.origin;
}
const template = (await readFile(`${output}/index.html`, "utf8")).replaceAll(
  'content="/social/zipori-tours-og.png"',
  `content="${socialOrigin || ""}/social/zipori-tours-og.png"`,
);
function pageMetadata(document, title, description) {
  return document
    .replace(/<title>.*?<\/title>/s, `<title>${title}</title>`)
    .replace(
      /(<meta\s+(?:name="description"|property="og:description"|name="twitter:description")\s+content=")[^"]*/g,
      (_, prefix) => prefix + description,
    )
    .replace(
      /(<meta\s+(?:property="og:title"|name="twitter:title")\s+content=")[^"]*/g,
      (_, prefix) => prefix + title,
    );
}
let html = template.replace("<!--app-html-->", render());
if (indexable) html = html.replace("noindex, nofollow", "index, follow");
const profiles = JSON.parse(
  await readFile("config/business-profiles.json", "utf8"),
);
if (
  !Array.isArray(profiles.sameAs) ||
  profiles.sameAs.some((profile) => {
    if (typeof profile !== "string") return true;
    try {
      const parsed = new URL(profile);
      return (
        parsed.protocol !== "https:" || !!parsed.username || !!parsed.password
      );
    } catch {
      return true;
    }
  })
)
  throw Error(
    "Business sameAs must contain only approved public HTTPS profile URLs",
  );
const businessId = `${url || ""}/#organization`.replace(/^\/#/, "#");
const websiteId = `${url || ""}/#website`.replace(/^\/#/, "#");
// LocalBusiness is an Organization subtype: a single entity avoids duplicate businesses.
const business = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": businessId,
  name: businessDetails.name,
  telephone: businessDetails.telephone,
  email: businessDetails.email,
  areaServed: { "@type": "Place", name: businessDetails.centralArea },
  description: `בניהולם המשותף של ${businessDetails.owners.join(" ו")}. ${businessDetails.areaDescription}`,
  faxNumber: businessDetails.faxNumber,
  contactPoint: [
    {
      "@type": "ContactPoint",
      telephone: businessDetails.telephone,
      contactType: "שירות ותיאום הסעות",
      availableLanguage: "he",
    },
    {
      "@type": "ContactPoint",
      telephone: businessDetails.additionalTelephone,
      contactType: "דורון ציפורי",
      availableLanguage: "he",
    },
  ],
  openingHours: "Mo-Su 00:00-23:59",
  ...(profiles.sameAs.length ? { sameAs: profiles.sameAs } : {}),
  ...(url
    ? { url: `${url}/`, logo: `${url}/brand/logo.png?v=8786b0097000` }
    : {}),
};
const service = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "שירותי הסעות מהשרון ועד חיפה והסביבה, ליעדים בכל רחבי הארץ",
  "@id": url ? `${url}/#transport-service` : "#transport-service",
  provider: { "@id": businessId },
  areaServed: { "@type": "Country", name: "ישראל" },
  description: businessDetails.areaDescription,
  serviceType: [
    "הסעות לעיריות ומועצות",
    "הסעות נגישות עם מעלון לכיסאות גלגלים",
    "הסעות עובדים",
    "הסעות למפעלים",
    "הסעות למוסדות חינוך",
    "טיולים וימי גיבוש",
    "הסעות לאירועים",
    "מיניבוס עד 20 מקומות",
    "שירותי מוניות בשעות הלילה",
  ],
};
const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": websiteId,
  name: businessDetails.name,
  inLanguage: "he-IL",
  publisher: { "@id": businessId },
  about: { "@id": businessId },
  ...(url ? { url: `${url}/` } : {}),
};
html = html.replace(
  "</head>",
  `${fontPreloads}${url ? `<link rel="canonical" href="${url}/"/><meta property="og:url" content="${url}/"/>` : ""}<script type="application/ld+json">${JSON.stringify([business, service, website]).replaceAll("<", "\\u003c")}</script></head>`,
);
await writeFile(`${output}/index.html`, html);
const notFound = pageMetadata(
  template,
  "העמוד לא נמצא | ציפורי הסעות",
  "העמוד המבוקש לא נמצא. חזרו לאתר ציפורי הסעות לקבלת מידע ויצירת קשר.",
)
  .replace("</head>", `${fontPreloads}</head>`)
  .replace("<!--app-html-->", render("/404"))
  .replace(
    /<title>.*?<\/title>/s,
    "<title>העמוד לא נמצא | ציפורי הסעות</title>",
  );
await writeFile(`${output}/404.html`, notFound);

// Real static utility routes, independently readable without JavaScript.
for (const page of [
  {
    path: "accessibility",
    title: "הצהרת נגישות",
    description:
      "הצהרת נגישות של ציפורי הסעות, התאמות שבוצעו באתר ודרכי דיווח על בעיית נגישות.",
  },
  {
    path: "privacy",
    title: "מדיניות פרטיות",
    description:
      "מידע על פרטיות הפניות לציפורי הסעות, המעבר ל־WhatsApp, העדפות נגישות ודרכי יצירת קשר.",
  },
]) {
  let document = pageMetadata(
    template.replace("<!--app-html-->", render(`/${page.path}`)),
    `${page.title} | ציפורי הסעות`,
    page.description,
  );
  document = document.replace(
    "</head>",
    `${fontPreloads}${url ? `<link rel="canonical" href="${url}/${page.path}/"/><meta property="og:url" content="${url}/${page.path}/"/>` : ""}</head>`,
  );
  await mkdir(`${output}/${page.path}`, { recursive: true });
  await writeFile(`${output}/${page.path}/index.html`, document);
}
await writeFile(
  `${output}/_redirects`,
  "/accessibility /accessibility/ 308\n/accessibility/index.html /accessibility/ 308\n/privacy /privacy/ 308\n/privacy/index.html /privacy/ 308\n/index.html / 308\n",
);

await writeFile(
  `${output}/robots.txt`,
  indexable
    ? `User-agent: *\nAllow: /\nSitemap: ${url}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n",
);
await writeFile(
  `${output}/sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexable ? `<url><loc>${url}/</loc></url>` : ""}</urlset>`,
);
const securityHeaders = JSON.parse(
  await readFile(
    new URL("../config/security-headers.json", import.meta.url),
    "utf8",
  ),
);
await writeFile(
  `${output}/_headers`,
  `/*\n${Object.entries(securityHeaders)
    .map(([name, value]) => `  ${name}: ${value}\n`)
    .join(
      "",
    )}${!indexable ? "  X-Robots-Tag: noindex, nofollow\n" : ""}/accessibility\n  X-Robots-Tag: noindex, nofollow\n/accessibility/*\n  X-Robots-Tag: noindex, nofollow\n/privacy\n  X-Robots-Tag: noindex, nofollow\n/privacy/*\n  X-Robots-Tag: noindex, nofollow\n/404.html\n  X-Robots-Tag: noindex, nofollow\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`,
);
await rm(".ssr", { recursive: true, force: true });
console.log(
  `Prerendered Hebrew content. Indexing ${indexable ? "enabled" : "blocked"}.`,
);
