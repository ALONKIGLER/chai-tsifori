import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const distBefore = await readFile("dist/index.html");
const run = (args, env = process.env) => {
  const r = spawnSync("node", args, { env, encoding: "utf8" });
  if (r.status !== 0) throw Error(r.stderr + r.stdout);
};
const origin = "https://zipori-tours.co.il";
const results = [];
// Both outputs are ignored, private local fixtures and are never served/deployed.
for (const allowed of [false, true]) {
  const output = `.qa/future-seo-${allowed ? "indexable" : "blocked"}`;
  run(["node_modules/vite/bin/vite.js", "build", "--outDir", output]);
  run([
    "node_modules/vite/bin/vite.js",
    "build",
    "--ssr",
    "src/prerender.tsx",
    "--outDir",
    ".ssr",
  ]);
  run(["scripts/prerender.mjs", "--out-dir", output], {
    ...process.env,
    VITE_SITE_URL: origin,
    VITE_ALLOW_INDEXING: String(allowed),
  });
  const html = await readFile(`${output}/index.html`, "utf8");
  const sitemap = await readFile(`${output}/sitemap.xml`, "utf8");
  const robots = await readFile(`${output}/robots.txt`, "utf8");
  const headers = await readFile(`${output}/_headers`, "utf8");
  const schema = JSON.parse(
    html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1],
  );
  assert.equal(schema[1].provider["@id"], schema[0]["@id"]);
  assert.equal(schema[2].publisher["@id"], schema[0]["@id"]);
  assert.equal(schema[0].sameAs, undefined);
  if (allowed) {
    assert(html.includes(`<link rel="canonical" href="${origin}/"`));
    assert(html.includes('content="index, follow"'));
    assert.equal(schema[0]["@id"], `${origin}/#organization`);
    assert.equal(schema[2].url, `${origin}/`);
    assert(sitemap.includes(`<loc>${origin}/</loc>`));
    assert(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
    assert(!headers.startsWith("/*\n  X-Robots-Tag"));
    for (const route of ["accessibility", "privacy"]) {
      const utility = await readFile(`${output}/${route}/index.html`, "utf8");
      assert(utility.includes('content="noindex, nofollow"'));
      assert(utility.includes(`rel="canonical" href="${origin}/${route}/"`));
    }
    assert(
      !(await readFile(`${output}/404.html`, "utf8")).includes(
        'rel="canonical"',
      ),
    );
  } else {
    assert(!html.includes(origin));
    assert(!html.includes('rel="canonical"'));
    assert(html.includes('content="noindex, nofollow"'));
    assert(!sitemap.includes("<loc>"));
    assert(robots.includes("Disallow: /"));
    assert(headers.includes("X-Robots-Tag: noindex, nofollow"));
  }
  results.push({ fixture: output, indexable: allowed, passed: true });
}
assert(
  (await readFile("dist/index.html")).equals(distBefore),
  "Local preview output must remain unchanged",
);
await writeFile(
  ".qa/future-seo-results.json",
  JSON.stringify(results, null, 2),
);
console.log(
  "PASS: separate blocked + future indexable builds, graph/canonical/sitemap/robots/utility routes; active dist unchanged.",
);
