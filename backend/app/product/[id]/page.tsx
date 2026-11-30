import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryNames, getProduct, listProducts, plainText, productUrl, shippingFor, siteUrl, sizedImage } from "@/lib/catalog";

// One page per product, so search engines and Google Shopping can link to it. Buying still happens in the
// storefront: the button opens this product there (?product=…).
type Props = { params: Promise<{ id: string }> };

const euro = (v: number) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(v);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct(decodeURIComponent((await params).id)).catch(() => null);
  if (!product) return { title: "Product not found — Helpmey", robots: { index: false } };
  const description = plainText(`${product.title} for ${euro(product.price)} at Helpmey. ${product.description}`, 155);
  const image = product.imageUrl ? sizedImage(product.imageUrl, 1200) : `${siteUrl}/helpmey-palace-hero.jpg`;
  return {
    title: `${product.title} — ${euro(product.price)} | Helpmey`, description,
    alternates: { canonical: productUrl(product.id) },
    openGraph: { type: "website", siteName: "Helpmey", url: productUrl(product.id), title: product.title, description, images: [{ url: image, alt: product.title }] },
    twitter: { card: "summary_large_image", title: product.title, description, images: [image] }
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct(decodeURIComponent((await params).id)).catch(() => null);
  if (!product) notFound();
  const related = (await listProducts().catch(() => [])).filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
  const category = categoryNames[product.category] ?? "Collection";
  const shipping = shippingFor(product.price);
  const buyHref = `/?product=${encodeURIComponent(product.id)}#collections`;

  const data = {
    "@context": "https://schema.org", "@type": "Product", "@id": `${productUrl(product.id)}#product`,
    name: product.title, sku: product.id, category, url: productUrl(product.id),
    description: plainText(product.description || product.title, 5000),
    ...(product.imageUrl ? { image: [sizedImage(product.imageUrl, 1200)] } : {}),
    brand: { "@type": "Brand", name: "Helpmey" },
    offers: {
      "@type": "Offer", url: productUrl(product.id), price: product.price.toFixed(2), priceCurrency: product.currency,
      availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": `${siteUrl}/#store` },
      shippingDetails: { "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", value: shipping.toFixed(2), currency: "EUR" }, shippingDestination: { "@type": "DefinedRegion", addressCountry: "DE" } }
    }
  };

  return <main className="hm-store hm-pdp">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}/>
    <header className="hm-pdp-head"><a href="/" className="hm-pdp-brand">HELPMEY</a><a href="/#collections">← All collections</a></header>
    <nav className="hm-pdp-crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><a href="/#collections">{category}</a><span>/</span><span>{product.title}</span></nav>
    <section className="hm-pdp-main">
      <div className="hm-pdp-image">{product.imageUrl ? <img src={sizedImage(product.imageUrl, 960)} alt={product.title} width={960} height={1200}/> : <span>H</span>}</div>
      <div className="hm-pdp-info">
        <p className="hm-eyebrow">{category}</p>
        <h1>{product.title}</h1>
        <p className="hm-pdp-price">{euro(product.price)}</p>
        <p className="hm-pdp-note">Final price ·{shipping === 0 ? "Free shipping within the EU" : `Shipping ${euro(shipping)} · free from 75 €`}</p>
        <a className="hm-gold-button" href={buyHref}>Choose size and buy</a>
        {product.description && <div className="hm-pdp-desc"><h2>Details</h2><p>{plainText(product.description, 2000)}</p></div>}
      </div>
    </section>
    {related.length > 0 && <section className="hm-pdp-related"><h2>More in {category}</h2><ul>{related.map(p => <li key={p.id}><a href={`/product/${encodeURIComponent(p.id)}`}>
      {p.imageUrl && <img src={sizedImage(p.imageUrl, 360)} alt={p.title} loading="lazy" width={360} height={450}/>}
      <span>{p.title}</span><b>{euro(p.price)}</b></a></li>)}</ul></section>}
  </main>;
}
