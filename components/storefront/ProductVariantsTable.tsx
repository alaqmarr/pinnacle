"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { formatUSD } from "@/lib/currency";
import { useCart } from "@/context/CartContext";
import { useSettings } from "@/context/SettingsContext";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { sanitizeCatalogText } from "@/lib/sanitize";

export interface ProductVariantDTO {
  id: string;
  sku: string;
  legacySku?: string | null;
  size: string;
  style?: string | null;
  price: number;
  priceUnit?: string | null;
  inventory: number;
  specs?: string | null;
}

interface ProductVariantsTableProps {
  product: {
    id: string;
    name: string;
    slug: string;
    image?: string;
  };
  variants: ProductVariantDTO[];
  selectedVariantId?: string | null;
  onSelectVariant?: (variant: ProductVariantDTO) => void;
}

type SortDirection = "asc" | "desc";
type SortColumn =
  | "default"
  | "sku"
  | "legacySku"
  | "style"
  | "size"
  | "price"
  | `spec:${string}`;

interface ParsedVariant extends ProductVariantDTO {
  cleanSize: string;
  cleanStyle: string;
  cleanPriceUnit: string;
  parsedSpecs: Record<string, string>;
}

function parseSpecs(raw?: string | null): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (v !== undefined && v !== null) {
          const val = sanitizeCatalogText(String(v));
          if (val !== "") {
            clean[k] = val;
          }
        }
      }
      return clean;
    }
  } catch {
    // ignore malformed specs
  }
  return {};
}

/**
 * Extracts leading/embedded numbers (including decimals/fractions like 8.5)
 * so dimension strings like `8 x 8 x 6"` sort before `10 x 4 x 4"` naturally.
 */
function extractNumericVector(value: string): number[] {
  const matches = value.replace(/,/g, "").match(/\d+(?:\.\d+)?/g);
  return matches ? matches.map(Number) : [];
}

function compareNatural(aVal: string, bVal: string): number {
  const aNums = extractNumericVector(aVal);
  const bNums = extractNumericVector(bVal);

  if (aNums.length > 0 && bNums.length > 0) {
    const len = Math.min(aNums.length, bNums.length);
    for (let i = 0; i < len; i++) {
      if (aNums[i] !== bNums[i]) {
        return aNums[i] - bNums[i];
      }
    }
    if (aNums.length !== bNums.length) {
      return aNums.length - bNums.length;
    }
  }

  return aVal.localeCompare(bVal, undefined, { numeric: true, sensitivity: "base" });
}

function buildPageRange(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDirection }) {
  if (!active) {
    return (
      <span className="ml-1 inline-block text-slate-400/70 text-[10px]" aria-hidden="true">
        ↕
      </span>
    );
  }
  return (
    <span className="ml-1 inline-block text-sky-300 text-[10px]" aria-hidden="true">
      {dir === "asc" ? "↑" : "↓"}
    </span>
  );
}

export function ProductVariantsTable({
  product,
  variants,
  selectedVariantId,
  onSelectVariant,
}: ProductVariantsTableProps) {
  const { addToCart } = useCart();
  const { ecommerceMode, whatsappNumber } = useSettings();

  const [searchTerm, setSearchTerm] = useState("");
  const [activeStyle, setActiveStyle] = useState<string>("ALL");
  const [specFilters, setSpecFilters] = useState<Record<string, string>>({});
  const [sortCol, setSortCol] = useState<SortColumn>("default");
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [pageSize, setPageSize] = useState<number>(() => (variants.length > 15 ? 15 : 0));
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [rowQtys, setRowQtys] = useState<Record<string, number>>({});
  const [addedRowId, setAddedRowId] = useState<string | null>(null);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  const parsedVariants: ParsedVariant[] = useMemo(() => {
    return variants.map((v) => ({
      ...v,
      cleanSize: sanitizeCatalogText(v.size) || v.size,
      cleanStyle: sanitizeCatalogText(v.style),
      cleanPriceUnit: sanitizeCatalogText(v.priceUnit),
      parsedSpecs: parseSpecs(v.specs),
    }));
  }, [variants]);

  const hasLegacySku = useMemo(
    () => parsedVariants.some((v) => Boolean(v.legacySku && v.legacySku.trim())),
    [parsedVariants]
  );

  const distinctStyles = useMemo(() => {
    const styles: string[] = [];
    for (const v of parsedVariants) {
      if (v.cleanStyle && !styles.includes(v.cleanStyle)) {
        styles.push(v.cleanStyle);
      }
    }
    return styles;
  }, [parsedVariants]);

  const hasStyle = distinctStyles.length > 0;

  const specColumns = useMemo(() => {
    const cols: string[] = [];
    for (const v of parsedVariants) {
      for (const key of Object.keys(v.parsedSpecs)) {
        if (!cols.includes(key)) {
          cols.push(key);
        }
      }
    }
    return cols;
  }, [parsedVariants]);

  // Expose compact filter dropdowns for spec columns that have 2..12 distinct meaningful values
  const filterableSpecColumns = useMemo(() => {
    const result: { col: string; values: string[] }[] = [];
    for (const col of specColumns) {
      const vals = Array.from(
        new Set(
          parsedVariants
            .map((v) => v.parsedSpecs[col])
            .filter((val): val is string => Boolean(val && val !== "-" && val !== "—"))
        )
      );
      if (vals.length >= 2 && vals.length <= 12) {
        vals.sort(compareNatural);
        result.push({ col, values: vals });
      }
      if (result.length >= 3) break;
    }
    return result;
  }, [specColumns, parsedVariants]);

  const primaryPriceUnit = useMemo(() => {
    const units = Array.from(
      new Set(parsedVariants.map((v) => v.cleanPriceUnit).filter(Boolean))
    );
    return units.length === 1 ? units[0]! : "Price";
  }, [parsedVariants]);

  const filteredAndSortedVariants = useMemo(() => {
    const tokens = searchTerm
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    const filtered = parsedVariants.filter((v) => {
      if (activeStyle !== "ALL" && v.cleanStyle !== activeStyle) return false;

      for (const [col, selectedVal] of Object.entries(specFilters)) {
        if (selectedVal && selectedVal !== "ALL" && v.parsedSpecs[col] !== selectedVal) {
          return false;
        }
      }

      if (tokens.length > 0) {
        const haystack = [
          v.sku,
          v.legacySku || "",
          v.cleanSize,
          v.cleanStyle,
          ...Object.values(v.parsedSpecs),
        ]
          .join(" ")
          .toLowerCase();

        for (const token of tokens) {
          if (!haystack.includes(token)) return false;
        }
      }

      return true;
    });

    if (sortCol === "default") {
      return filtered;
    }

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortCol === "sku") {
        cmp = compareNatural(a.sku, b.sku);
      } else if (sortCol === "legacySku") {
        cmp = compareNatural(a.legacySku || "", b.legacySku || "");
      } else if (sortCol === "style") {
        cmp = a.cleanStyle.localeCompare(b.cleanStyle);
      } else if (sortCol === "size") {
        cmp = compareNatural(a.cleanSize, b.cleanSize);
      } else if (sortCol === "price") {
        // Keep quote-only items (0) at the bottom on ascending sort
        const aVal = a.price > 0 ? a.price : Number.MAX_SAFE_INTEGER;
        const bVal = b.price > 0 ? b.price : Number.MAX_SAFE_INTEGER;
        if (sortDir === "desc") {
          cmp = b.price - a.price;
          return cmp;
        }
        cmp = aVal - bVal;
        return cmp;
      } else if (sortCol.startsWith("spec:")) {
        const specKey = sortCol.slice(5);
        cmp = compareNatural(a.parsedSpecs[specKey] || "", b.parsedSpecs[specKey] || "");
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [parsedVariants, activeStyle, specFilters, searchTerm, sortCol, sortDir]);

  const effectivePageSize = pageSize === 0 ? filteredAndSortedVariants.length || 1 : pageSize;
  const totalPages = Math.max(1, Math.ceil(filteredAndSortedVariants.length / effectivePageSize));
  const safePage = Math.min(currentPage, totalPages);

  const visibleVariants = useMemo(() => {
    if (pageSize === 0) return filteredAndSortedVariants;
    const start = (safePage - 1) * pageSize;
    return filteredAndSortedVariants.slice(start, start + pageSize);
  }, [filteredAndSortedVariants, pageSize, safePage]);

  const rangeStart = filteredAndSortedVariants.length === 0 ? 0 : (safePage - 1) * effectivePageSize + 1;
  const rangeEnd = Math.min(safePage * effectivePageSize, filteredAndSortedVariants.length);

  const hasActiveFilters =
    searchTerm.trim() !== "" ||
    activeStyle !== "ALL" ||
    sortCol !== "default" ||
    Object.values(specFilters).some((v) => Boolean(v && v !== "ALL"));

  const mobileFilterBadgeCount =
    (activeStyle !== "ALL" ? 1 : 0) +
    (sortCol !== "default" ? 1 : 0) +
    Object.values(specFilters).filter((v) => Boolean(v && v !== "ALL")).length;

  if (!variants || variants.length === 0) {
    return null;
  }

  const toggleHeaderSort = (col: SortColumn) => {
    setCurrentPage(1);
    if (sortCol === col) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  const quickSortValue =
    sortCol === "default" ? "default" : `${sortCol}:${sortDir}`;

  const handleQuickSortChange = (val: string) => {
    setCurrentPage(1);
    if (val === "default") {
      setSortCol("default");
      setSortDir("asc");
      return;
    }
    const [col, dir] = val.split(":");
    setSortCol(col as SortColumn);
    setSortDir((dir as SortDirection) || "asc");
  };

  const resetAllFilters = () => {
    setSearchTerm("");
    setActiveStyle("ALL");
    setSpecFilters({});
    setSortCol("default");
    setSortDir("asc");
    setCurrentPage(1);
  };

  const handleRowAdd = (e: React.MouseEvent, variant: ParsedVariant) => {
    e.stopPropagation();
    const qty = Math.max(1, rowQtys[variant.id] || 1);
    addToCart(
      {
        id: product.id,
        variantId: variant.id,
        variantLabel: variant.cleanSize,
        name: product.name,
        slug: product.slug,
        price: variant.price,
        image: product.image || undefined,
        sku: variant.sku,
      },
      qty
    );
    if (onSelectVariant) {
      onSelectVariant(variant);
    }
    setAddedRowId(variant.id);
    setTimeout(() => {
      setAddedRowId((prev) => (prev === variant.id ? null : prev));
    }, 1800);
  };

  const pageNumbers = buildPageRange(safePage, totalPages);

  return (
    <div
      id="variants-table"
      className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden"
    >
      {/* DataTable Header & Toolbar */}
      <div className="p-4 sm:p-6 border-b border-slate-200 bg-slate-50/70 space-y-3.5 sm:space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Available Sizes &amp; Variants
              </h2>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-[#0F4288] border border-sky-200 tabular-nums">
                {variants.length} {variants.length === 1 ? "option" : "options"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Search in real time by dimensions, SKU, grade, or spec. Click column headers to sort on desktop.
            </p>
          </div>

          {variants.length > 1 && (
            <div className="flex items-center gap-2">
              {/* Realtime Multi-Token Search */}
              <div className="relative flex-1 sm:w-72">
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder='Search size, SKU, grade (e.g. "12x12" or "white")'
                  aria-label="Search table rows"
                  className="w-full pl-8 pr-7 py-2 text-base sm:text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <svg
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm("");
                      setCurrentPage(1);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-sm font-bold leading-none px-1"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Mobile Toggle for Filters & Sort */}
              <button
                type="button"
                onClick={() => setMobileControlsOpen((prev) => !prev)}
                aria-expanded={mobileControlsOpen}
                className="sm:hidden min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
              >
                <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                <span>Filters</span>
                {mobileFilterBadgeCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-[#0F4288] text-white text-[10px] font-bold tabular-nums">
                    {mobileFilterBadgeCount}
                  </span>
                )}
              </button>

              {/* Quick Sort Selector (desktop inline) */}
              <div className="hidden sm:flex items-center gap-1.5">
                <label
                  htmlFor="variant-quick-sort"
                  className="text-xs font-semibold text-slate-500 whitespace-nowrap"
                >
                  Sort:
                </label>
                <select
                  id="variant-quick-sort"
                  value={quickSortValue}
                  onChange={(e) => handleQuickSortChange(e.target.value)}
                  className="px-2.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="default">Catalog order</option>
                  <option value="size:asc">Size: Small to Large</option>
                  <option value="size:desc">Size: Large to Small</option>
                  {ecommerceMode && (
                    <>
                      <option value="price:asc">Price: Low to High</option>
                      <option value="price:desc">Price: High to Low</option>
                    </>
                  )}
                  <option value="sku:asc">Stock code: A to Z</option>
                  <option value="sku:desc">Stock code: Z to A</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Filter Controls Row: Expandable on mobile, inline on sm+ */}
        <div className={`${mobileControlsOpen ? "block" : "hidden sm:block"} space-y-3`}>
          {/* Mobile Sort Select inside expandable controls */}
          {variants.length > 1 && (
            <div className="sm:hidden flex items-center gap-2">
              <label htmlFor="variant-quick-sort-mobile" className="text-xs font-semibold text-slate-600 shrink-0">
                Sort by:
              </label>
              <select
                id="variant-quick-sort-mobile"
                value={quickSortValue}
                onChange={(e) => handleQuickSortChange(e.target.value)}
                className="flex-1 min-h-[40px] px-2.5 py-1.5 text-base bg-white border border-slate-300 rounded-lg text-slate-800"
              >
                <option value="default">Catalog order</option>
                <option value="size:asc">Size: Small to Large</option>
                <option value="size:desc">Size: Large to Small</option>
                {ecommerceMode && (
                  <>
                    <option value="price:asc">Price: Low to High</option>
                    <option value="price:desc">Price: High to Low</option>
                  </>
                )}
                <option value="sku:asc">Stock code: A to Z</option>
                <option value="sku:desc">Stock code: Z to A</option>
              </select>
            </div>
          )}

          {(distinctStyles.length >= 2 || filterableSpecColumns.length > 0) && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {distinctStyles.length >= 2 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-500 mr-0.5">
                    Style:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStyle("ALL");
                      setCurrentPage(1);
                    }}
                    className={`text-xs px-2.5 py-1.5 rounded-md font-semibold transition-colors ${
                      activeStyle === "ALL"
                        ? "bg-[#0B1E36] text-white"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    All ({variants.length})
                  </button>
                  {distinctStyles.map((st) => {
                    const count = parsedVariants.filter((v) => v.cleanStyle === st).length;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setActiveStyle(st);
                          setCurrentPage(1);
                        }}
                        className={`text-xs px-2.5 py-1.5 rounded-md font-semibold transition-colors ${
                          activeStyle === st
                            ? "bg-[#0B1E36] text-white"
                            : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {st} ({count})
                      </button>
                    );
                  })}
                </div>
              )}

              {filterableSpecColumns.map(({ col, values }) => (
                <div key={col} className="flex items-center gap-1.5">
                  <label
                    htmlFor={`spec-filter-${col}`}
                    className="text-xs font-semibold text-slate-500 whitespace-nowrap"
                  >
                    {col}:
                  </label>
                  <select
                    id={`spec-filter-${col}`}
                    value={specFilters[col] || "ALL"}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSpecFilters((prev) => ({ ...prev, [col]: val }));
                      setCurrentPage(1);
                    }}
                    className="px-2.5 py-1.5 text-base sm:text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="ALL">All</option>
                    {values.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Result Count & Page Size Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="tabular-nums">
              Showing{" "}
              <strong className="text-slate-900">
                {rangeStart}–{rangeEnd}
              </strong>{" "}
              of <strong className="text-slate-900">{filteredAndSortedVariants.length}</strong>{" "}
              {filteredAndSortedVariants.length === 1 ? "option" : "options"}
              {filteredAndSortedVariants.length !== variants.length && (
                <span> (filtered from {variants.length})</span>
              )}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-bold text-sky-600 hover:text-sky-700 underline"
              >
                Reset Filters
              </button>
            )}
          </div>

          {variants.length > 15 && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="table-page-size" className="text-slate-500 font-medium">
                Rows per page:
              </label>
              <select
                id="table-page-size"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 text-xs font-semibold bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500 tabular-nums"
              >
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={0}>All ({variants.length})</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Variant Cards (< md, zero horizontal table scrolling) */}
      <div className="md:hidden divide-y divide-slate-200">
        {visibleVariants.length === 0 ? (
          <div className="py-10 px-4 text-center text-slate-500 space-y-2">
            <p className="font-semibold text-slate-700 text-sm">No matching options found.</p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-xs font-semibold text-[#0F4288] underline"
            >
              Reset search and filters
            </button>
          </div>
        ) : (
          visibleVariants.map((variant) => {
            const isSelected = variant.id === selectedVariantId;
            const isJustAdded = addedRowId === variant.id;
            const qty = rowQtys[variant.id] || 1;
            const specEntries = specColumns
              .map((col) => [col, variant.parsedSpecs[col]] as const)
              .filter(([, val]) => Boolean(val && val !== "-" && val !== "—"));

            return (
              <div
                key={`m-${variant.id}`}
                onClick={() => onSelectVariant && onSelectVariant(variant)}
                className={`p-4 space-y-3 transition-colors ${
                  isSelected ? "bg-sky-50/70" : "bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-sky-600 shrink-0" />
                      )}
                      <span className="font-mono text-xs font-bold text-slate-500">
                        {variant.sku}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 mt-0.5 tabular-nums">
                      {variant.cleanSize}
                    </p>
                    {variant.cleanStyle && (
                      <p className="text-xs text-slate-500 mt-0.5">{variant.cleanStyle}</p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    {ecommerceMode ? (
                      variant.price > 0 ? (
                        <div>
                          <span className="font-extrabold text-[#0B1E36] text-base tabular-nums">
                            {formatUSD(variant.price)}
                          </span>
                          {variant.cleanPriceUnit && (
                            <span className="block text-[10px] text-slate-400">
                              {variant.cleanPriceUnit}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                          Call for quote
                        </span>
                      )
                    ) : (
                      <span className="inline-block text-xs font-medium text-slate-500">
                        Quote on request
                      </span>
                    )}
                  </div>
                </div>

                {specEntries.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {specEntries.map(([k, val]) => (
                      <span
                        key={k}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-[11px] text-slate-700 tabular-nums"
                      >
                        <span className="text-slate-400">{k}:</span>
                        <span className="font-medium">{val}</span>
                      </span>
                    ))}
                  </div>
                )}

                <div
                  className="flex items-center gap-2 pt-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  {ecommerceMode && variant.price > 0 ? (
                    <>
                      <input
                        type="number"
                        min={1}
                        max={9999}
                        value={qty}
                        onChange={(e) =>
                          setRowQtys((prev) => ({
                            ...prev,
                            [variant.id]: Math.max(1, parseInt(e.target.value, 10) || 1),
                          }))
                        }
                        aria-label={`Quantity for ${variant.sku}`}
                        className="w-16 min-h-[40px] px-2 text-center text-base font-mono border border-slate-300 rounded-lg bg-white tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={(e) => handleRowAdd(e, variant)}
                        className={`flex-1 min-h-[40px] px-3 rounded-lg font-semibold text-xs text-white transition-colors ${
                          isJustAdded
                            ? "bg-emerald-600"
                            : "bg-[#0B1E36] hover:bg-[#0F4288]"
                        }`}
                      >
                        {isJustAdded ? "Added" : "Add to cart"}
                      </button>
                    </>
                  ) : !ecommerceMode ? (
                    <>
                      <button
                        type="button"
                        onClick={(e) => handleRowAdd(e, variant)}
                        className={`flex-1 min-h-[40px] px-3 rounded-lg font-semibold text-xs text-white transition-colors ${
                          isJustAdded
                            ? "bg-emerald-600"
                            : "bg-[#0B1E36] hover:bg-[#0F4288]"
                        }`}
                      >
                        {isJustAdded ? "Added to quote" : "Add to quote"}
                      </button>
                      <a
                        href={buildWhatsAppUrl(
                          whatsappNumber,
                          `${product.name} (${variant.cleanSize})`,
                          variant.sku,
                          typeof window !== "undefined" ? window.location.href : undefined,
                          qty
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3.5 inline-flex items-center justify-center rounded-lg font-semibold text-xs bg-[#16A34A] hover:bg-[#15803D] text-white"
                      >
                        WhatsApp
                      </a>
                    </>
                  ) : (
                    <Link
                      href={`/contact?subject=${encodeURIComponent(
                        `Quote Inquiry: ${product.name} (${variant.sku} - ${variant.cleanSize})`
                      )}`}
                      className="w-full min-h-[40px] flex items-center justify-center rounded-lg font-semibold text-xs bg-amber-600 hover:bg-amber-700 text-white"
                    >
                      Request quote
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Matrix Table (>= md) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#0B1E36] text-white text-xs">
              <th
                className="py-3 px-4 font-semibold whitespace-nowrap"
                aria-sort={sortCol === "sku" ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
              >
                <button
                  type="button"
                  onClick={() => toggleHeaderSort("sku")}
                  className="inline-flex items-center font-semibold hover:text-sky-300 transition-colors cursor-pointer"
                >
                  Stock Code
                  <SortIcon active={sortCol === "sku"} dir={sortDir} />
                </button>
              </th>
              {hasLegacySku && (
                <th
                  className="py-3 px-4 font-semibold whitespace-nowrap"
                  aria-sort={
                    sortCol === "legacySku"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    type="button"
                    onClick={() => toggleHeaderSort("legacySku")}
                    className="inline-flex items-center font-semibold hover:text-sky-300 transition-colors cursor-pointer"
                  >
                    Legacy Code
                    <SortIcon active={sortCol === "legacySku"} dir={sortDir} />
                  </button>
                </th>
              )}
              {hasStyle && (
                <th
                  className="py-3 px-4 font-semibold whitespace-nowrap"
                  aria-sort={
                    sortCol === "style"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    type="button"
                    onClick={() => toggleHeaderSort("style")}
                    className="inline-flex items-center font-semibold hover:text-sky-300 transition-colors cursor-pointer"
                  >
                    Style / Grade
                    <SortIcon active={sortCol === "style"} dir={sortDir} />
                  </button>
                </th>
              )}
              <th
                className="py-3 px-4 font-semibold whitespace-nowrap"
                aria-sort={
                  sortCol === "size"
                    ? sortDir === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                }
              >
                <button
                  type="button"
                  onClick={() => toggleHeaderSort("size")}
                  className="inline-flex items-center font-semibold hover:text-sky-300 transition-colors cursor-pointer"
                >
                  Size / Description
                  <SortIcon active={sortCol === "size"} dir={sortDir} />
                </button>
              </th>
              {specColumns.map((col) => {
                const specSortKey: SortColumn = `spec:${col}`;
                return (
                  <th
                    key={col}
                    className="py-3 px-4 font-semibold whitespace-nowrap"
                    aria-sort={
                      sortCol === specSortKey
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => toggleHeaderSort(specSortKey)}
                      className="inline-flex items-center font-semibold hover:text-sky-300 transition-colors cursor-pointer"
                    >
                      {col}
                      <SortIcon active={sortCol === specSortKey} dir={sortDir} />
                    </button>
                  </th>
                );
              })}
              {ecommerceMode && (
                <th
                  className="py-3 px-4 font-semibold whitespace-nowrap text-right"
                  aria-sort={
                    sortCol === "price"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    type="button"
                    onClick={() => toggleHeaderSort("price")}
                    className="inline-flex items-center justify-end font-semibold hover:text-sky-300 transition-colors cursor-pointer ml-auto"
                  >
                    {primaryPriceUnit}
                    <SortIcon active={sortCol === "price"} dir={sortDir} />
                  </button>
                </th>
              )}
              <th className="py-3 px-4 font-semibold whitespace-nowrap text-right">
                {ecommerceMode ? "Order" : "Quote"}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {visibleVariants.length === 0 ? (
              <tr>
                <td
                  colSpan={
                    3 +
                    (hasLegacySku ? 1 : 0) +
                    (hasStyle ? 1 : 0) +
                    specColumns.length +
                    (ecommerceMode ? 1 : 0)
                  }
                  className="py-10 text-center text-slate-500 space-y-2"
                >
                  <p className="font-semibold text-slate-700">
                    No matching options found.
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="text-xs font-bold text-sky-600 hover:text-sky-700 underline"
                  >
                    Reset search and filters
                  </button>
                </td>
              </tr>
            ) : (
              visibleVariants.map((variant, idx) => {
                const isSelected = variant.id === selectedVariantId;
                const isJustAdded = addedRowId === variant.id;
                const qty = rowQtys[variant.id] || 1;

                return (
                  <tr
                    key={variant.id}
                    onClick={() => onSelectVariant && onSelectVariant(variant)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-sky-50/90 hover:bg-sky-50"
                        : idx % 2 === 0
                        ? "bg-white hover:bg-slate-50"
                        : "bg-slate-50/40 hover:bg-slate-100/60"
                    }`}
                  >
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {isSelected && (
                          <span
                            className="w-2 h-2 rounded-full bg-sky-600 shrink-0"
                            title="Selected Variant"
                          />
                        )}
                        <span>{variant.sku}</span>
                      </div>
                    </td>

                    {hasLegacySku && (
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {variant.legacySku || "—"}
                      </td>
                    )}

                    {hasStyle && (
                      <td className="py-3 px-4 text-slate-700 font-medium whitespace-nowrap">
                        {variant.cleanStyle || "—"}
                      </td>
                    )}

                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                      {variant.cleanSize}
                    </td>

                    {specColumns.map((col) => (
                      <td
                        key={col}
                        className="py-3 px-4 text-slate-600 whitespace-nowrap font-mono text-[11px] tabular-nums"
                      >
                        {variant.parsedSpecs[col] || "—"}
                      </td>
                    ))}

                    {ecommerceMode && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {variant.price > 0 ? (
                          <div>
                            <span className="font-extrabold text-slate-900 font-mono text-sm tabular-nums">
                              {formatUSD(variant.price)}
                            </span>
                            {variant.cleanPriceUnit && primaryPriceUnit === "Price" && (
                              <span className="block text-[10px] text-slate-400">
                                {variant.cleanPriceUnit}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-block px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase">
                            Call for Quote
                          </span>
                        )}
                      </td>
                    )}

                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {ecommerceMode && variant.price > 0 ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <input
                            type="number"
                            min={1}
                            max={9999}
                            value={qty}
                            onChange={(e) =>
                              setRowQtys((prev) => ({
                                ...prev,
                                [variant.id]: Math.max(1, parseInt(e.target.value, 10) || 1),
                              }))
                            }
                            aria-label={`Quantity for ${variant.sku}`}
                            className="w-14 px-2 py-1 text-center text-xs font-mono border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={(e) => handleRowAdd(e, variant)}
                            className={`px-3 py-1.5 rounded font-bold text-xs transition-colors ${
                              isJustAdded
                                ? "bg-emerald-600 text-white"
                                : "bg-sky-600 hover:bg-sky-700 text-white"
                            }`}
                          >
                            {isJustAdded ? "Added ✓" : "+ Add"}
                          </button>
                        </div>
                      ) : !ecommerceMode ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => handleRowAdd(e, variant)}
                            className={`px-3 py-1.5 rounded font-bold text-xs transition-colors ${
                              isJustAdded
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-800 hover:bg-slate-900 text-white"
                            }`}
                          >
                            {isJustAdded ? "Added ✓" : "+ Quote"}
                          </button>
                          <a
                            href={buildWhatsAppUrl(
                              whatsappNumber,
                              `${product.name} (${variant.cleanSize})`,
                              variant.sku,
                              typeof window !== "undefined" ? window.location.href : undefined,
                              qty
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded font-bold text-xs bg-[#25D366] hover:bg-[#1ebe5d] text-white"
                          >
                            WhatsApp
                          </a>
                        </div>
                      ) : (
                        <Link
                          href={`/contact?subject=${encodeURIComponent(
                            `Quote Inquiry: ${product.name} (${variant.sku} - ${variant.cleanSize})`
                          )}`}
                          className="inline-block px-3 py-1.5 rounded font-bold text-xs bg-amber-600 hover:bg-amber-700 text-white transition-colors"
                        >
                          Request Quote
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {pageSize > 0 && totalPages > 1 && (
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-500 tabular-nums">
            Page <strong className="text-slate-900">{safePage}</strong> of{" "}
            <strong className="text-slate-900">{totalPages}</strong>
          </p>

          <nav aria-label="Variants Table Pagination" className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Prev
            </button>

            {pageNumbers.map((item, idx) =>
              item === "ellipsis" ? (
                <span key={`e-${idx}`} className="px-2 text-xs text-slate-400">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCurrentPage(item)}
                  aria-current={item === safePage ? "page" : undefined}
                  className={`min-w-[32px] px-2.5 py-1.5 rounded border text-xs font-bold tabular-nums transition-colors ${
                    item === safePage
                      ? "bg-[#0B1E36] border-[#0B1E36] text-white"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
