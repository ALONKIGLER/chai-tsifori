import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
const html = await readFile("dist/index.html", "utf8");
assert.equal((html.match(/<h1[ >]/g) || []).length, 1, "Exactly one H1");
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((x) => x[1]));
for (const [, id] of html.matchAll(/href="#([^"]+)"/g))
  assert(ids.has(id), `Anchor ${id}`);
for (const [, id] of html.matchAll(/\bfor="([^"]+)"/g))
  assert(ids.has(id), `Label ${id}`);
const destinations = {
  phone: new Set(),
  email: new Set(),
  whatsapp: new Set(),
};
for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
  if (href.startsWith("tel:")) destinations.phone.add(href);
  if (href.startsWith("mailto:")) destinations.email.add(href.split("?")[0]);
  if (href.startsWith("https://wa.me")) destinations.whatsapp.add(href);
}
assert.deepEqual([...destinations.phone].sort(), [
  "tel:+972505743135",
  "tel:+972508291077",
]);
assert.deepEqual(
  [...destinations.email],
  ["mailto:ziporitours@gmail.com", "mailto:kiglerr@gmail.com"],
);
assert.deepEqual([...destinations.whatsapp], ["https://wa.me/972508291077"]);
for (const text of ["פתרונות הסעה לכל צורך", "שותפים לדרך", "מתכננים נסיעה?"])
  assert(html.includes(text), "Prerendered content");
const schema = JSON.parse(
  html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
);
assert.deepEqual(
  schema.map((x) => x["@type"]),
  ["LocalBusiness", "Service", "WebSite"],
);
const blocked = html.includes("noindex, nofollow");
const robots = await readFile("dist/robots.txt", "utf8");
const headers = await readFile("dist/_headers", "utf8");
if (blocked) {
  assert(robots.includes("Disallow: /"));
  assert(!html.includes('rel="canonical"'));
  assert(!html.includes('property="og:url"'));
  assert(headers.includes("X-Robots-Tag: noindex, nofollow"));
  assert(!(await readFile("dist/sitemap.xml", "utf8")).includes("<loc>"));
} else {
  assert(robots.includes("Allow: /"));
  assert(html.includes('rel="canonical"'));
}
console.log(
  "PASS: prerendered Hebrew, H1, anchor targets, form labels, contact destinations, JSON-LD and indexing configuration.",
);

const statement = await readFile("dist/accessibility/index.html", "utf8");
assert(
  statement.includes("הצהרת נגישות") && statement.includes("noindex, nofollow"),
);
assert.equal((statement.match(/<h1[ >]/g) || []).length, 1);
assert(
  html.includes("חדרה") && html.includes("חיפה") && statement.includes("חיפה"),
);
assert(html.includes("הסעות באזור השרון"));
assert.equal(schema[0].areaServed.name, "השרון, חדרה, חיפה והסביבה");
assert.equal(schema[0].faxNumber, "+97246336522");
assert.equal(schema[0].contactPoint[1].telephone, "+972505743135");
assert.equal(schema[1].areaServed.name, "ישראל");
assert(html.includes("חיים ציפורי ודורון ציפורי"));
assert(html.includes("04-6336522"));
assert(
  html.includes('href="/accessibility"') ||
    html.includes('href="/accessibility/"'),
);
console.log(
  "PASS: central service area, nationwide destinations, management, contacts, accessibility route and noindex.",
);

const { createHash } = await import("node:crypto");
const logo = await readFile("public/brand/logo.png");
assert(
  logo.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  "Valid PNG logo",
);
const logoVersion = createHash("sha256")
  .update(logo)
  .digest("hex")
  .slice(0, 12);
const logoWidth = logo.readUInt32BE(16),
  logoHeight = logo.readUInt32BE(20);
const logoTags = [...html.matchAll(/<img[^>]+class="logo-image"[^>]*>/g)].map(
  (match) => match[0],
);
assert.equal(logoTags.length, 2, "Header and footer logos");
for (const tag of logoTags) {
  assert(
    tag.includes(`src="/brand/logo.png?v=${logoVersion}"`),
    "Current logo version",
  );
  assert(
    tag.includes(`width="${logoWidth}"`) &&
      tag.includes(`height="${logoHeight}"`),
    "Original logo proportions",
  );
}
assert(
  html.includes(`type="image/png" href="/brand/logo.png?v=${logoVersion}"`),
  "Current favicon",
);
assert(
  (await readFile("dist/brand/logo.png")).equals(logo),
  "Production asset matches supplied logo exactly",
);
console.log(
  `PASS: current blue logo, favicon, original ${logoWidth}x${logoHeight} proportions and exact asset copy.`,
);

assert.equal(
  await readFile("dist/_redirects", "utf8"),
  "/accessibility /accessibility/ 308\n/accessibility/index.html /accessibility/ 308\n/privacy /privacy/ 308\n/privacy/index.html /privacy/ 308\n/index.html / 308\n",
);
console.log("PASS: static statement redirect configuration.");

for (const document of [html, statement])
  assert(!/טיוט|בהכנה|טרם פורס/.test(document), "No temporary public text");

const notFound = await readFile("dist/404.html", "utf8");
assert(
  notFound.includes("העמוד לא נמצא") && notFound.includes("noindex, nofollow"),
);
assert(
  headers.includes("form-action 'none'") &&
    headers.includes("script-src 'self'"),
);
console.log("PASS: custom static 404 and security headers.");

const media = (await readdir("dist/media")).filter((name) =>
  name.endsWith(".webp"),
);
assert.equal(media.length, 12, "Four photos, three responsive sizes each");
for (const name of media) {
  const file = await readFile(`dist/media/${name}`);
  assert.equal(file.toString("ascii", 0, 4), "RIFF");
  assert.equal(file.toString("ascii", 8, 12), "WEBP");
  for (let offset = 12; offset + 8 <= file.length;) {
    const kind = file.toString("ascii", offset, offset + 4);
    assert(
      !["EXIF", "XMP ", "ICCP"].includes(kind),
      "Public images contain no metadata chunks",
    );
    const size = file.readUInt32LE(offset + 4);
    offset += 8 + size + (size % 2);
  }
}
assert.equal((html.match(/class="vehicle-photo"/g) || []).length, 4);
assert.equal((html.match(/loading="lazy"/g) || []).length, 4);
console.log(
  "PASS: four real vehicle photos, responsive WebP assets, lazy loading and stripped metadata.",
);

const privacy = await readFile("dist/privacy/index.html", "utf8");
assert(
  privacy.includes("מדיניות פרטיות") && privacy.includes("noindex, nofollow"),
);
assert(privacy.includes("חיים ציפורי ודורון ציפורי"));
assert(html.includes("מעלון לכיסאות גלגלים"));
assert(statement.includes("050-5743135") && statement.includes("04-6336522"));
console.log(
  "PASS: privacy notice, wheelchair lift and complete accessibility contact details.",
);
