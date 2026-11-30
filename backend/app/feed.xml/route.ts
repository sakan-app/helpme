import { googleCategories, listProducts, plainText, productUrl, shippingFor, siteUrl, sizedImage } from "@/lib/catalog";

// Google Merchant Center product feed (RSS 2.0 with g: fields). Add https://helpmey.net/feed.xml as a
// scheduled fetch in Merchant Center to list the products in Google Shopping for free.
export const dynamic = "force-dynamic";

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const products = (await listProducts().catch(() => [])).filter(p => p.imageUrl && p.price > 0);
  const items = products.map(p => {
    const category = googleCategories[p.category];
    return `<item>
<g:id>${xml(p.id)}</g:id>
<title>${xml(plainText(p.title, 150))}</title>
<description>${xml(plainText(p.description || p.title, 5000))}</description>
<link>${xml(productUrl(p.id))}</link>
<g:image_link>${xml(sizedImage(p.imageUrl!, 1200))}</g:image_link>
<g:availability>in_stock</g:availability>
<g:price>${p.price.toFixed(2)} ${p.currency}</g:price>
<g:condition>new</g:condition>
<g:brand>Helpmey</g:brand>
<g:identifier_exists>no</g:identifier_exists>${category ? `\n<g:google_product_category>${category}</g:google_product_category>` : ""}
<g:product_type>${xml(p.category)}</g:product_type>
<g:shipping><g:country>DE</g:country><g:price>${shippingFor(p.price).toFixed(2)} EUR</g:price></g:shipping>
</item>`;
  }).join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>Helpmey</title>
<link>${siteUrl}/</link>
<description>Helpmey product feed</description>
${items}
</channel>
</rss>`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
