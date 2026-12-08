export const DEFAULT_SITE_URL = "https://www.pinnacledistributing.com";

/**
 * Returns the canonical public site base URL without a trailing slash.
 * Avoids falling back to localhost so sitemap/canonical URLs remain production-safe.
 */
export function getSiteUrl(): string {
  const candidate =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    process.env.NEXTAUTH_URL ||
    "";

  const trimmed = candidate.trim().replace(/\/+$/, "");
  if (!trimmed || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(trimmed)) {
    return DEFAULT_SITE_URL;
  }
  return trimmed;
}

export function absoluteUrl(path = "/"): string {
  const base = getSiteUrl();
  if (!path) return base;
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

export function parseProductPrimaryImage(images?: string | null): string {
  if (!images) return absoluteUrl("/og-image.png");
  try {
    if (images.startsWith("[")) {
      const parsed = JSON.parse(images);
      if (Array.isArray(parsed) && parsed[0]) {
        return absoluteUrl(String(parsed[0]).trim());
      }
    } else if (images.trim()) {
      return absoluteUrl(images.trim());
    }
  } catch {
    if (images.trim()) return absoluteUrl(images.trim());
  }
  return absoluteUrl("/og-image.png");
}

export function buildOrganizationAndWebsiteJsonLd(settings?: {
  companyName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  address?: string | null;
}) {
  const siteUrl = getSiteUrl();
  const companyName = settings?.companyName || "Pinnacle Distributing";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: companyName,
        url: `${siteUrl}/`,
        logo: {
          "@type": "ImageObject",
          url: `${siteUrl}/icon-512.png`,
          width: 512,
          height: 512,
        },
        ...(settings?.contactEmail ? { email: settings.contactEmail } : {}),
        ...(settings?.contactPhone ? { telephone: settings.contactPhone } : {}),
        ...(settings?.address
          ? {
              address: {
                "@type": "PostalAddress",
                streetAddress: settings.address,
              },
            }
          : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: `${siteUrl}/`,
        name: companyName,
        alternateName: ["Pinnacle Distributing Inc.", "Pinnacle Packaging & Janitorial"],
        inLanguage: "en-US",
        publisher: { "@id": `${siteUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl}/products?search={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildProductJsonLd(
  product: {
    id: string;
    name: string;
    slug: string;
    sku?: string | null;
    description?: string | null;
    price: number;
    inventory: number;
    images?: string | null;
    category?: { name: string } | null;
    variants?: { sku: string; price: number; inventory: number }[];
  },
  ecommerceMode: boolean
) {
  const url = absoluteUrl(`/products/${product.slug || product.id}`);
  const image = parseProductPrimaryImage(product.images);
  const pricedVariants = (product.variants || []).filter((v) => v.price > 0);
  const minVariantPrice =
    pricedVariants.length > 0
      ? Math.min(...pricedVariants.map((v) => v.price))
      : product.price;
  const maxVariantPrice =
    pricedVariants.length > 0
      ? Math.max(...pricedVariants.map((v) => v.price))
      : product.price;

  const hasValidOfferPrice = ecommerceMode && minVariantPrice > 0;
  const description =
    product.description?.trim() ||
    `${product.name} supplied wholesale by Pinnacle Distributing.`;

  // Quote-only / RFQ catalog items must NEVER emit bare Product without offers or fake $0 offers
  if (!hasValidOfferPrice) {
    return {
      "@context": "https://schema.org",
      "@type": "ItemPage",
      url,
      name: product.name,
      description,
      mainEntity: {
        "@type": "Thing",
        name: product.name,
        description,
        image,
        url,
        ...(product.sku ? { identifier: product.sku } : {}),
      },
    };
  }

  const priceValidUntil = new Date(
    Date.now() + 90 * 24 * 60 * 60 * 1000
  )
    .toISOString()
    .slice(0, 10);

  const inStock =
    product.inventory > 0 ||
    pricedVariants.some((v) => v.inventory > 0);
  const availability = inStock
    ? "https://schema.org/InStock"
    : "https://schema.org/BackOrder";

  const offers =
    pricedVariants.length > 1 && maxVariantPrice > minVariantPrice
      ? {
          "@type": "AggregateOffer",
          priceCurrency: "USD",
          lowPrice: (minVariantPrice / 100).toFixed(2),
          highPrice: (maxVariantPrice / 100).toFixed(2),
          offerCount: pricedVariants.length,
          availability,
          url,
        }
      : {
          "@type": "Offer",
          priceCurrency: "USD",
          price: (minVariantPrice / 100).toFixed(2),
          priceValidUntil,
          availability,
          itemCondition: "https://schema.org/NewCondition",
          url,
        };

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description,
    image: [image],
    url,
    ...(product.sku ? { sku: product.sku } : {}),
    ...(product.category?.name ? { category: product.category.name } : {}),
    brand: {
      "@type": "Brand",
      name: "Pinnacle Distributing",
    },
    offers,
  };
}

export function buildCategoryCollectionJsonLd(category: {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  products: { id: string; slug: string; name: string }[];
}) {
  const url = absoluteUrl(`/categories/${category.slug || category.id}`);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: category.name,
    description:
      category.description ||
      `Wholesale ${category.name} supplied by Pinnacle Distributing.`,
    url,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: category.products.length,
      itemListElement: category.products.slice(0, 30).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/products/${p.slug || p.id}`),
        name: p.name,
      })),
    },
  };
}
