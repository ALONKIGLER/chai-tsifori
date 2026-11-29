import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
  if (href.startsWith("mailto:")) destinations.email.add(href);
  if (href.startsWith("https://wa.me")) destinations.whatsapp.add(href);
}
assert.deepEqual([...destinations.phone], ["tel:+972508291077"]);
assert.deepEqual([...destinations.email], [
  "mailto:ziporitours@gmail.com",
  "mailto:kiglerr@gmail.com",
]);
assert.deepEqual([...destinations.whatsapp], ["https://wa.me/972508291077"]);
for (const text of ["פתרונות הסעה לכל צורך", "שותפים לדרך", "מתכננים נסיעה?"])
  assert(html.includes(text), "Prerendered content");
const schema = JSON.parse(
  html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
);
assert.deepEqual(
  schema.map((x) => x["@type"]),
  ["LocalBusiness", "Service"],
);
const blocked = html.includes("noindex, nofollow");
const robots = await readFile("dist/robots.txt", "utf8");
const headers = await readFile("dist/_headers", "utf8");
if (blocked) {
  assert(robots.includes("Disallow: /"));
  assert(headers.includes("X-Robots-Tag: noindex, nofollow"));
  assert(!(await readFile("dist/sitemap.xml", "utf8")).includes("<loc>"));
} else {
  assert(robots.includes("Allow: /"));
  assert(html.includes('rel="canonical"'));
}
console.log(
  "PASS: prerendered Hebrew, H1, anchor targets, form labels, contact destinations, JSON-LD and indexing configuration.",
);
