"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export interface CatalogCategoryItem {
  id: string;
  name: string;
  slug: string;
  _count?: { products: number };
}

interface CatalogFiltersProps {
  categories: CatalogCategoryItem[];
  totalProductsCount: number;
  filteredCount: number;
  categoryParam: string;
  search: string;
  sort: string;
  inStockOnly: boolean;
  ecommerceMode: boolean;
}

function buildProductsHref(params: {
  category?: string;
  search?: string;
  sort?: string;
  inStock?: boolean;
}) {
  const qs = new URLSearchParams();
  if (params.category) qs.set("category", params.category);
  if (params.search) qs.set("search", params.search);
  if (params.sort && params.sort !== "popular") qs.set("sort", params.sort);
  if (params.inStock) qs.set("inStock", "true");
  const str = qs.toString();
  return str ? `/products?${str}` : "/products";
}

export function CatalogFilters({
  categories,
  totalProductsCount,
  filteredCount,
  categoryParam,
  search,
  sort,
  inStockOnly,
  ecommerceMode,
}: CatalogFiltersProps) {
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (sheetOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheetOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const activeFilterCount =
    (categoryParam ? 1 : 0) + (search ? 1 : 0) + (inStockOnly ? 1 : 0);
  const hasAnyModification = activeFilterCount > 0 || (sort && sort !== "popular");

  const handleSortSelect = (nextSort: string) => {
    router.push(
      buildProductsHref({
        category: categoryParam,
        search,
        sort: nextSort,
        inStock: inStockOnly,
      })
    );
  };

  return (
    <>
      {/* Mobile Compact Filter Controls (< lg) */}
      <div className="lg:hidden space-y-3">
        {/* Horizontal Scrollable Category Chip Rail */}
        <div
          className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 py-0.5"
          role="navigation"
          aria-label="Category filter strip"
        >
          <Link
            href={buildProductsHref({ search, sort, inStock: inStockOnly })}
            className={`whitespace-nowrap shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
              !categoryParam
                ? "bg-[#0B1E36] text-white shadow-2xs"
                : "bg-white text-slate-700 border border-slate-200 hover:border-slate-300"
            }`}
          >
            All ({totalProductsCount})
          </Link>
          {categories.map((cat) => {
            const isSelected = categoryParam === cat.id || categoryParam === cat.slug;
            return (
              <Link
                key={cat.id}
                href={buildProductsHref({
                  category: cat.slug || cat.id,
                  search,
                  sort,
                  inStock: inStockOnly,
                })}
                className={`whitespace-nowrap shrink-0 px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
                  isSelected
                    ? "bg-[#0B1E36] text-white shadow-2xs"
                    : "bg-white text-slate-700 border border-slate-200 hover:border-slate-300"
                }`}
              >
                {cat.name}
              </Link>
            );
          })}
        </div>

        {/* Single Compact Filter Button + Sort Row */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="min-h-[42px] px-3.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs font-semibold inline-flex items-center gap-2 shrink-0 hover:bg-slate-50 transition-colors"
          >
            <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
              />
            </svg>
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#0F4288] text-white text-[10px] font-bold tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="flex-1 relative">
            <label htmlFor="mobile-catalog-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="mobile-catalog-sort"
              value={sort}
              onChange={(e) => handleSortSelect(e.target.value)}
              className="w-full min-h-[42px] px-3 pr-8 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="popular">Sort: Most Popular</option>
              <option value="newest">Sort: Newest</option>
              {ecommerceMode && (
                <>
                  <option value="price-asc">Sort: Price Low to High</option>
                  <option value="price-desc">Sort: Price High to Low</option>
                </>
              )}
            </select>
          </div>
        </div>

        {/* Minimal Active Meta Row */}
        <div className="flex items-center justify-between text-xs text-slate-500 px-0.5">
          <span className="tabular-nums">
            <strong className="text-slate-900 font-semibold">{filteredCount}</strong> items
            {search ? (
              <>
                {" "}
                matching &ldquo;<span className="text-slate-800 font-medium">{search}</span>&rdquo;
              </>
            ) : null}
          </span>
          {hasAnyModification && (
            <Link
              href="/products"
              className="text-xs font-semibold text-[#0F4288] hover:underline"
            >
              Reset filters
            </Link>
          )}
        </div>
      </div>

      {/* Desktop Left Filter Sidebar (>= lg) */}
      <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 sticky top-32 bg-white rounded-xl border border-slate-200/90 p-5 shadow-2xs space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Filter catalog</h2>
          {hasAnyModification && (
            <Link
              href="/products"
              className="text-xs font-semibold text-[#0F4288] hover:underline"
            >
              Reset
            </Link>
          )}
        </div>

        {/* Keyword Search */}
        <div>
          <label
            htmlFor="desktop-catalog-search"
            className="block text-xs font-semibold text-slate-700 mb-2"
          >
            Keyword or SKU
          </label>
          <form action="/products" method="GET">
            {categoryParam && <input type="hidden" name="category" value={categoryParam} />}
            {sort && sort !== "popular" && <input type="hidden" name="sort" value={sort} />}
            {inStockOnly && <input type="hidden" name="inStock" value="true" />}
            <div className="relative">
              <input
                id="desktop-catalog-search"
                type="search"
                name="search"
                defaultValue={search}
                placeholder="Search SKU or item..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F4288] focus:bg-white"
              />
              <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            </div>
          </form>
        </div>

        {/* Category Filter List */}
        <div>
          <p className="text-xs font-semibold text-slate-700 mb-2">Categories</p>
          <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
            <Link
              href={buildProductsHref({ search, sort, inStock: inStockOnly })}
              className={`flex items-center justify-between text-xs px-2.5 py-2 rounded-lg transition-colors ${
                !categoryParam
                  ? "bg-sky-50 text-[#0F4288] font-semibold border border-sky-200"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <span>All Categories</span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {totalProductsCount}
              </span>
            </Link>

            {categories.map((cat) => {
              const isSelected = categoryParam === cat.id || categoryParam === cat.slug;
              return (
                <Link
                  key={cat.id}
                  href={buildProductsHref({
                    category: cat.slug || cat.id,
                    search,
                    sort,
                    inStock: inStockOnly,
                  })}
                  className={`flex items-center justify-between text-xs px-2.5 py-2 rounded-lg transition-colors ${
                    isSelected
                      ? "bg-sky-50 text-[#0F4288] font-semibold border border-sky-200"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <span className="text-[11px] text-slate-400 ml-2 tabular-nums">
                    {cat._count?.products ?? 0}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* In-Stock Filter Toggle (only meaningful when ecommerceMode is on) */}
        {ecommerceMode && (
          <div className="pt-3 border-t border-slate-100">
            <Link
              href={buildProductsHref({
                category: categoryParam,
                search,
                sort,
                inStock: !inStockOnly,
              })}
              className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none"
            >
              <input
                type="checkbox"
                readOnly
                checked={inStockOnly}
                className="rounded border-slate-300 text-[#0F4288] focus:ring-sky-500 cursor-pointer"
              />
              <span className="font-medium">Show in-stock only</span>
            </Link>
          </div>
        )}
      </aside>

      {/* Mobile Bottom Sheet Filter Drawer */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Filter catalog"
        >
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setSheetOpen(false)}
          />

          <div className="sheet-slide-up relative z-10 w-full max-h-[85dvh] rounded-t-2xl bg-white shadow-2xl flex flex-col scroll-contain">
            {/* Sheet Header */}
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-base font-bold text-slate-900">Filter catalog</h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close filters"
                className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Scrollable Filter Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 scroll-contain">
              {/* Keyword Search */}
              <div>
                <label
                  htmlFor="mobile-sheet-search"
                  className="block text-xs font-semibold text-slate-700 mb-2"
                >
                  Search by product or SKU
                </label>
                <form
                  action="/products"
                  method="GET"
                  onSubmit={() => setSheetOpen(false)}
                  className="flex gap-2"
                >
                  {categoryParam && <input type="hidden" name="category" value={categoryParam} />}
                  {sort && sort !== "popular" && <input type="hidden" name="sort" value={sort} />}
                  {inStockOnly && <input type="hidden" name="inStock" value="true" />}
                  <input
                    id="mobile-sheet-search"
                    type="search"
                    name="search"
                    defaultValue={search}
                    placeholder="e.g. 12x12, stretch film, tape..."
                    className="flex-1 px-3.5 py-2.5 text-base bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F4288] focus:bg-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-lg bg-[#0B1E36] text-white text-xs font-semibold shrink-0"
                  >
                    Apply
                  </button>
                </form>
              </div>

              {/* Categories */}
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Categories</p>
                <div className="grid grid-cols-1 gap-1.5">
                  <Link
                    href={buildProductsHref({ search, sort, inStock: inStockOnly })}
                    onClick={() => setSheetOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      !categoryParam
                        ? "bg-sky-50 text-[#0F4288] font-semibold border border-sky-200"
                        : "bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span>All Categories</span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {totalProductsCount}
                    </span>
                  </Link>

                  {categories.map((cat) => {
                    const isSelected = categoryParam === cat.id || categoryParam === cat.slug;
                    return (
                      <Link
                        key={cat.id}
                        href={buildProductsHref({
                          category: cat.slug || cat.id,
                          search,
                          sort,
                          inStock: inStockOnly,
                        })}
                        onClick={() => setSheetOpen(false)}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                          isSelected
                            ? "bg-sky-50 text-[#0F4288] font-semibold border border-sky-200"
                            : "bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span className="truncate">{cat.name}</span>
                        <span className="text-xs text-slate-400 ml-2 tabular-nums">
                          {cat._count?.products ?? 0}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {ecommerceMode && (
                <div className="pt-3 border-t border-slate-100">
                  <Link
                    href={buildProductsHref({
                      category: categoryParam,
                      search,
                      sort,
                      inStock: !inStockOnly,
                    })}
                    onClick={() => setSheetOpen(false)}
                    className="flex items-center justify-between px-3 py-3 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-800"
                  >
                    <span>Show in-stock only</span>
                    <input
                      type="checkbox"
                      readOnly
                      checked={inStockOnly}
                      className="rounded border-slate-300 text-[#0F4288]"
                    />
                  </Link>
                </div>
              )}
            </div>

            {/* Bottom Action Bar */}
            <div className="px-4 pt-3 pb-safe border-t border-slate-200 bg-slate-50 grid grid-cols-2 gap-3 shrink-0">
              <Link
                href="/products"
                onClick={() => setSheetOpen(false)}
                className="min-h-[44px] flex items-center justify-center rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-800"
              >
                Reset all
              </Link>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="min-h-[44px] flex items-center justify-center rounded-lg bg-[#0B1E36] text-sm font-semibold text-white tabular-nums"
              >
                View {filteredCount} items
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
