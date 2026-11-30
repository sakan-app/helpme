import type { MetadataRoute } from "next";
import { listProducts, productUrl, siteUrl } from "@/lib/catalog";

export const dynamic = "force-dynamic";

// The home page plus one entry per active product, so Google finds every product page.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await listProducts().catch(() => []);
  return [
    { url: `${siteUrl}/`, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    ...products.map(p => ({ url: productUrl(p.id), lastModified: new Date(p.updatedAt), changeFrequency: "weekly" as const, priority: 0.7 }))
  ];
}
