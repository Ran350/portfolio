import { MetadataRoute } from "next";

import { arts } from "@/feature/arts/store/arts";
import { SITE_URL } from "@/lib/metadata";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/article`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/arts`, changeFrequency: "monthly", priority: 0.8 },
    ...arts.map(({ slug }) => ({
      url: `${SITE_URL}/arts/${slug}`,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
