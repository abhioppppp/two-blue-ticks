import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://two-blue-ticks.vercel.app/",
      lastModified: new Date("2026-12-18"),
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
