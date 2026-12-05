import type { MetadataRoute } from "next";
import { botanicalCatalog } from "@/packages/florii/src";

export const dynamic = "force-static";

const site = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.florii.art").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: [string, number, "weekly" | "monthly"][] = [["/", 1, "weekly"], ["/flowers", 0.9, "weekly"], ["/docs", 0.9, "weekly"], ["/gift", 0.95, "weekly"], ["/about", 0.5, "monthly"], ["/privacy", 0.3, "monthly"], ["/terms", 0.3, "monthly"], ["/refunds", 0.3, "monthly"], ["/contact", 0.3, "monthly"]];
  // the homepage is listed exactly as its canonical tag spells it, with no trailing slash
  const main = pages.map(([path, priority, changeFrequency]) => ({ url: path === "/" ? site : site + path, lastModified: now, changeFrequency, priority, ...(path === "/" ? { images: [site + "/og/home.png"] } : {}) }));
  // every flower has its own page, with its artwork listed so it can show in image search
  const flowerPages = botanicalCatalog.map(item => ({ url: `${site}/flowers/${item.id.toLowerCase()}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7, images: [`${site}/f/${item.id.toLowerCase()}.svg?size=512`] }));
  return [...main, ...flowerPages];
}
