import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getGlobalSettings } from "@/lib/settings";
import { ProductCard } from "@/components/storefront/ProductCard";
import { EmptyState } from "@/components/storefront/EmptyState";
import { CatalogFilters } from "@/components/storefront/CatalogFilters";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

interface ProductsPageProps {
  searchParams: Promise<{
    search?: string;
    category?: string;
    sort?: string;
    inStock?: string;
  }>;
}

const POPULAR_CATEGORY_PRIORITY = [
  "corrugated-boxes-pads",
  "stretch-wrap-dispensers",
  "packaging-tape-dispensers",
  "bubble-foam-cushioning",
  "mailers-envelopes",
  "poly-bags-tubing",
  "strapping-seals-buckles",
  "janitorial-supplies",
  "shipping-thermal-labels",
  "edge-protectors-dunnage",
];

function sortProductsPopularAssortment<
  T extends {
    featured?: boolean;
    createdAt: Date | string;
    category?: { slug?: string | null } | null;
    _count?: { variants?: number };
  }
>(items: T[]): T[] {
  const buckets = new Map<string, T[]>();
  const other: T[] = [];

  for (const item of items) {
    const slug = item.category?.slug || "";
    if (POPULAR_CATEGORY_PRIORITY.includes(slug)) {
      const list = buckets.get(slug) || [];
      list.push(item);
      buckets.set(slug, list);
    } else {
      other.push(item);
    }
  }

  for (const list of Array.from(buckets.values())) {
    list.sort((a, b) => {
      const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
      if (featDiff !== 0) return featDiff;
      const varDiff = (b._count?.variants || 0) - (a._count?.variants || 0);
      if (varDiff !== 0) return varDiff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  const interleaved: T[] = [];
  let added = true;
  let round = 0;
  while (added) {
    added = false;
    for (const slug of POPULAR_CATEGORY_PRIORITY) {
      const list = buckets.get(slug);
      if (list && round < list.length) {
        interleaved.push(list[round]);
        added = true;
      }
    }
    round++;
  }

  return [...interleaved, ...other];
}

export async function generateMetadata({
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const params = await searchParams;
  const hasFilters = Boolean(
    params.search ||
      params.category ||
      (params.sort && params.sort !== "popular") ||
      params.inStock
  );

  return {
    title: "Commercial Products Catalog",
    description:
      "Browse our complete wholesale catalog of corrugated boxes, stretch films, water-activated tape, industrial degreasers, sanitizers, and facility janitorial supplies.",
    alternates: {
      canonical: "/products",
    },
    ...(hasFilters ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: "Commercial Products Catalog | Pinnacle Distributing",
      description:
        "Direct mill & factory wholesale packaging and janitorial supplies. Regional ground and LTL pallet freight available.",
    },
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const resolvedParams = await searchParams;
  const search = resolvedParams.search || "";
  const categoryParam = resolvedParams.category || "";
  const sort = resolvedParams.sort || "popular";
  const inStockOnly = resolvedParams.inStock === "true";

  // Build Prisma query filter (combine category + search via AND so neither overwrites the other)
  const where: any = {};
  const andConditions: any[] = [];

  if (categoryParam) {
    andConditions.push({
      OR: [
        { categoryId: categoryParam },
        { category: { slug: categoryParam } },
        { category: { name: { contains: categoryParam } } },
      ],
    });
  }

  if (search) {
    andConditions.push({
      OR: [
        { name: { contains: search } },
        { description: { contains: search } },
        { sku: { contains: search } },
        {
          variants: {
            some: {
              OR: [
                { sku: { contains: search } },
                { legacySku: { contains: search } },
                { size: { contains: search } },
                { style: { contains: search } },
              ],
            },
          },
        },
      ],
    });
  }

  if (andConditions.length > 0) {
    where.AND = andConditions;
  }

  if (inStockOnly) {
    where.inventory = { gt: 0 };
  }

  let orderBy: any = { createdAt: "desc" };
  if (sort === "price-asc" || sort === "price_asc") {
    orderBy = { price: "asc" };
  } else if (sort === "price-desc" || sort === "price_desc") {
    orderBy = { price: "desc" };
  } else if (sort === "name-asc" || sort === "name_asc") {
    orderBy = { name: "asc" };
  }

  let products: any[] = [];
  let categories: any[] = [];
  let totalProductsCount = 0;
  let ecommerceMode = true;

  try {
    const [fetchedProducts, fetchedCategories, count, globalSettings] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: true,
          _count: {
            select: { variants: true },
          },
        },
        orderBy,
      }),
      prisma.category.findMany({
        orderBy: { name: "asc" },
        include: {
          _count: {
            select: { products: true },
          },
        },
      }),
      prisma.product.count(),
      getGlobalSettings(),
    ]);

    products =
      sort === "popular"
        ? sortProductsPopularAssortment(fetchedProducts)
        : fetchedProducts;
    categories = fetchedCategories;
    totalProductsCount = count;
    ecommerceMode = globalSettings?.ecommerceMode !== false;
  } catch (err) {
    console.error("[ProductsPage] Error fetching catalog:", err);
  }

  const isCatalogCompletelyEmpty = totalProductsCount === 0;

  return (
    <div className="py-5 sm:py-8 lg:py-10 px-4 sm:px-6 lg:px-10 xl:px-12 2xl:px-16 w-full">
      {/* Breadcrumbs */}
      <nav className="flex items-center space-x-2 text-xs text-slate-500 mb-4 sm:mb-6">
        <Link href="/" className="hover:text-slate-900 transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="font-semibold text-slate-900">Products Catalog</span>
        {categoryParam && (
          <>
            <span>/</span>
            <span className="text-slate-400 capitalize truncate">{categoryParam}</span>
          </>
        )}
      </nav>

      {/* Catalog Header */}
      <div className="mb-5 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Commercial Supplies Catalog
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 max-w-3xl leading-relaxed">
          Heavy-duty corrugated boxes, stretch films, strapping, industrial degreasers, sanitizers, and facility supplies.
        </p>
      </div>

      {isCatalogCompletelyEmpty ? (
        <EmptyState
          icon="box"
          title="Catalog Stocking in Progress"
          description="Our wholesale catalog is currently being updated with new corrugated packaging and facility maintenance inventory. Contact our dispatch desk directly for immediate pricing."
          actionText="Request Commercial Quote"
          actionHref="/contact"
          secondaryActionText="Return to Homepage"
          secondaryActionHref="/"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
          <CatalogFilters
            categories={categories}
            totalProductsCount={totalProductsCount}
            filteredCount={products.length}
            categoryParam={categoryParam}
            search={search}
            sort={sort}
            inStockOnly={inStockOnly}
            ecommerceMode={ecommerceMode}
          />

          {/* Right Main Content Area */}
          <div className="lg:col-span-9 xl:col-span-10 space-y-5">
            {/* Desktop Toolbar: Count & Sort */}
            <div className="hidden lg:flex bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs items-center justify-between gap-4">
              <div className="text-xs text-slate-500 font-medium tabular-nums">
                Showing <strong className="text-slate-900 font-semibold">{products.length}</strong> products
                {search && (
                  <span>
                    {" "}
                    for &quot;<span className="text-slate-900 font-semibold">{search}</span>&quot;
                  </span>
                )}
              </div>

              {/* Sort Pills */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-400 font-medium mr-0.5">Sort:</span>
                <Link
                  href={`/products?${new URLSearchParams({
                    ...(categoryParam ? { category: categoryParam } : {}),
                    ...(search ? { search } : {}),
                    ...(inStockOnly ? { inStock: "true" } : {}),
                    sort: "popular",
                  }).toString()}`}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    sort === "popular"
                      ? "bg-[#0B1E36] text-white font-semibold"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Most Popular
                </Link>
                <Link
                  href={`/products?${new URLSearchParams({
                    ...(categoryParam ? { category: categoryParam } : {}),
                    ...(search ? { search } : {}),
                    ...(inStockOnly ? { inStock: "true" } : {}),
                    sort: "newest",
                  }).toString()}`}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    sort === "newest"
                      ? "bg-[#0B1E36] text-white font-semibold"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Newest
                </Link>
                {ecommerceMode && (
                  <>
                    <Link
                      href={`/products?${new URLSearchParams({
                        ...(categoryParam ? { category: categoryParam } : {}),
                        ...(search ? { search } : {}),
                        ...(inStockOnly ? { inStock: "true" } : {}),
                        sort: "price-asc",
                      }).toString()}`}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        sort === "price-asc"
                          ? "bg-[#0B1E36] text-white font-semibold"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      Price: Low–High
                    </Link>
                    <Link
                      href={`/products?${new URLSearchParams({
                        ...(categoryParam ? { category: categoryParam } : {}),
                        ...(search ? { search } : {}),
                        ...(inStockOnly ? { inStock: "true" } : {}),
                        sort: "price-desc",
                      }).toString()}`}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        sort === "price-desc"
                          ? "bg-[#0B1E36] text-white font-semibold"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      Price: High–Low
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Products Grid or Filter Empty State */}
            {products.length === 0 ? (
              <EmptyState
                icon="search"
                title="No matching products found"
                description="No industrial items matched your filter or search query. Try broadening your keywords or removing active filters."
                actionText="Reset All Filters"
                actionHref="/products"
                secondaryActionText="View All Categories"
                secondaryActionHref="/categories"
              />
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-5">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
