import { defineConfig } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import securityHeaders from "./config/security-headers.json";

function statementRedirect(
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
) {
  if (
    [
      "/index.html",
      "/accessibility",
      "/accessibility/index.html",
      "/privacy",
      "/privacy/index.html",
    ].includes(req.url?.split("?")[0] || "")
  ) {
    res.statusCode = 308;
    res.setHeader(
      "Location",
      req.url?.startsWith("/privacy")
        ? "/privacy/"
        : req.url?.startsWith("/accessibility")
          ? "/accessibility/"
          : "/",
    );
    res.end();
    return;
  }
  next();
}
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "static-production-routes",
      configureServer(server) {
        server.middlewares.use(statementRedirect);
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          Object.entries(securityHeaders).forEach(([name, value]) =>
            res.setHeader(name, value),
          );
          next();
        });
        server.middlewares.use(statementRedirect);
        server.middlewares.use(async (req, res, next) => {
          const path = req.url?.split("?")[0] || "/";
          const known =
            [
              "/",
              "/index.html",
              "/accessibility/",
              "/privacy/",
              "/robots.txt",
              "/sitemap.xml",
            ].includes(path) ||
            path.startsWith("/assets/") ||
            path.startsWith("/brand/") ||
            path.startsWith("/media/") ||
            path.startsWith("/social/");
          if (known || !req.headers.accept?.includes("text/html"))
            return next();
          try {
            const html = await readFile(
              resolve(
                server.config.root,
                server.config.build.outDir,
                "404.html",
              ),
            );
            res.statusCode = 404;
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.setHeader("X-Robots-Tag", "noindex, nofollow");
            res.end(html);
          } catch {
            next();
          }
        });
      },
    },
  ],
});
