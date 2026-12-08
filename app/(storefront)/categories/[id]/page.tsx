import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductCard } from "@/components/storefront/ProductCard";
import { EmptyState } from "@/components/storefront/EmptyState";
import { Badge } from "@/components/ui/Badge";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbJsonLd, buildCategoryCollectionJsonLd } from "@/lib/seo";

export const revalidate = 3600; // 1-hour ISR revalidation

export async function generateStaticParams() {
  const categories = await prisma.category.findMany({
    select: { slug: true, id: true },
    take: 50, // Pre-render top 50 categories at build time
  });

  return categories.map((category) => ({
    id: category.slug || category.id,
  }));
}

const CATEGORY_SLUG_FALLBACKS: Record<string, string> = {
  "stretch-films": "stretch-wrap-dispensers",
  "stretch-wrap": "stretch-wrap-dispensers",
};

interface CategoryPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { id } = await params;
  const rawCategory = await prisma.category.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
    },
    include: {
      _count: { select: { products: true } },
    },
  });

  const fallbackSlug = CATEGORY_SLUG_FALLBACKS[id];
  const category =
    (!rawCategory || rawCategory._count.products === 0) && fallbackSlug
      ? (await prisma.category.findUnique({ where: { slug: fallbackSlug } })) || rawCategory
      : rawCategory;

  if (!category) {
    return {
      title: "Category Not Found",
      description: "The requested category could not be located in our catalog.",
    };
  }

  const title = `${category.name} — Wholesale Packaging & Facility Supplies`;
  const description =
    category.description ||
    `Browse commercial ${category.name} available for wholesale dispatch from Pinnacle Distributing.`;

  return {
    title: category.name,
    description,
    alternates: {
      canonical: `/categories/${category.slug || category.id}`,
    },
    openGraph: {
      title,
      description,
      type: "website",
      images: category.image ? [{ url: category.image }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function CategoryDetailPage({ params }: CategoryPageProps) {
  const { id } = await params;

  const category = await prisma.category.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
    },
    include: {
      products: {
        orderBy: { createdAt: "desc" },
        include: {
          category: true,
          _count: { select: { variants: true } },
        },
      },
      _count: {
        select: { products: true },
      },
    },
  });

  const fallbackSlug = CATEGORY_SLUG_FALLBACKS[id];
  if ((!category || category.products.length === 0) && fallbackSlug) {
    const fallbackCategory = await prisma.category.findUnique({
      where: { slug: fallbackSlug },
      include: {
        _count: { select: { products: true } },
      },
    });
    if (fallbackCategory && fallbackCategory._count.products > 0) {
      redirect(`/categories/${fallbackSlug}`);
    }
  }

  if (!category) {
    return notFound();
  }

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-10 xl:px-12 2xl:px-16 w-full">
      <JsonLd data={buildCategoryCollectionJsonLd(category)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Categories", path: "/categories" },
          {
            name: category.name,
            path: `/categories/${category.slug || category.id}`,
          },
        ])}
      />
      {/* Breadcrumbs */}
      <nav className="flex items-center space-x-2 text-xs text-slate-500 mb-6">
        <Link href="/" className="hover:text-slate-900 transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link href="/categories" className="hover:text-slate-900 transition-colors">
          Categories
        </Link>
        <span>/</span>
        <span className="font-semibold text-slate-900">{category.name}</span>
      </nav>

      {/* Category Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 mb-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {category.name}
              </h1>
              <Badge variant="category">
                {category.products.length} {category.products.length === 1 ? "Product" : "Products"}
              </Badge>
            </div>
            {category.description && (
              <p className="mt-2 text-sm text-slate-600 max-w-3xl leading-relaxed">
                {category.description}
              </p>
            )}
          </div>

          <Link
            href="/products"
            className="text-xs font-bold text-sky-600 hover:text-sky-700 whitespace-nowrap"
          >
            ← Back to All Products
          </Link>
        </div>
      </div>

      {/* Tagged Products Grid or Empty State */}
      {category.products.length === 0 ? (
        <EmptyState
          icon="search"
          title="No products found in this category"
          description="There are currently no items cataloged under this category. Check back soon or view our complete product inventory."
          actionText="Browse All Products"
          actionHref="/products"
          secondaryActionText="View Other Categories"
          secondaryActionHref="/categories"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6">
          {category.products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
