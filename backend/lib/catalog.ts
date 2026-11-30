import { createClient } from "@supabase/supabase-js";

// Public product data for pages search engines read (product pages, sitemap, Google Shopping feed).
// Uses the publishable key without cookies, so RLS only returns active products.
export type CatalogProduct = {
  id: string; title: string; category: string; description: string; price: number; currency: string;
  imageUrl: string | null; inventory: number; updatedAt: string;
};

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://helpmey.net";

export const categoryNames: Record<string, string> = {
  fashion: "Fashion", beauty: "Beauty", watches: "Watches", jewelry: "Jewelry",
  gifts: "Gifts", bags: "Bags", perfumes: "Perfumes", sportswear: "Sportswear"
};

// Google product categories (taxonomy ids) for the Shopping feed. Beauty, perfumes and gifts hold mixed
// accessories, so Google picks the category itself.
export const googleCategories: Record<string, string> = {
  fashion: "1604", watches: "201", jewelry: "188", bags: "6551", sportswear: "5322"
};

// Matches the checkout: free shipping from 75 €, otherwise 4.99 €.
export const shippingFor = (price: number) => price >= 75 ? 0 : 4.99;

const CJ_IMAGE_HOST = /^https:\/\/([a-z0-9-]+\.)*(cjdropshipping\.com|aliyuncs\.com)\//i;
export const sizedImage = (url: string, width: number) =>
  CJ_IMAGE_HOST.test(url) && !url.includes("?") ? `${url}?x-oss-process=image/resize,w_${width}` : url;

export const productUrl = (id: string) => `${siteUrl}/product/${encodeURIComponent(id)}`;

const columns = "id,title,category,description,price,currency,image_url,inventory,updated_at";
type Row = { id: string; title: string; category: string; description: string | null; price: number | string; currency: string | null; image_url: string | null; inventory: number | null; updated_at: string };

function client() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase configuration is missing.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

const toProduct = (row: Row): CatalogProduct => ({
  id: row.id, title: row.title, category: (row.category || "").toLowerCase(), description: (row.description || "").trim(),
  price: Number(row.price), currency: row.currency || "EUR", imageUrl: row.image_url, inventory: row.inventory ?? 0, updatedAt: row.updated_at
});

export async function listProducts(): Promise<CatalogProduct[]> {
  const { data, error } = await client().from("products").select(columns).eq("active", true).order("created_at", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as Row[]).map(toProduct);
}

export async function getProduct(id: string): Promise<CatalogProduct | null> {
  const { data, error } = await client().from("products").select(columns).eq("active", true).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toProduct(data as Row) : null;
}

// Feeds and meta descriptions need short plain text; CJ descriptions can be long or contain markup.
export const plainText = (text: string, max: number) => {
  const clean = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean;
};
