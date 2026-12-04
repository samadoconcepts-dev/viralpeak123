// Runs before `vite dev` and `vite build`; writes public/sitemap.xml.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const BASE_URL = "https://viralpeak.org";

const entries = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/services", changefreq: "weekly", priority: "0.9" },
  { path: "/pricing", changefreq: "monthly", priority: "0.8" },
  { path: "/api-docs", changefreq: "monthly", priority: "0.6" },
  { path: "/about", changefreq: "yearly", priority: "0.5" },
  { path: "/contact", changefreq: "yearly", priority: "0.5" },
  { path: "/help", changefreq: "monthly", priority: "0.6" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
  { path: "/auth", changefreq: "yearly", priority: "0.4" },
];

const urls = entries.map((entry) => [
  "  <url>",
  `    <loc>${BASE_URL}${entry.path}</loc>`,
  `    <changefreq>${entry.changefreq}</changefreq>`,
  `    <priority>${entry.priority}</priority>`,
  "  </url>",
].join("\n"));

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls,
  "</urlset>",
].join("\n");

writeFileSync(resolve("public/sitemap.xml"), sitemap);
console.log(`sitemap.xml written (${entries.length} entries)`);
