"use client";

import React, { useState } from "react";
import Link from "next/link";
import { formatUSD } from "@/lib/currency";
import { QuickAddButton } from "@/components/storefront/QuickAddButton";
import { useSettings } from "@/context/SettingsContext";

export interface ProductCardProps {
  product: {
    id: string;
    name: string;
    slug: string;
    price: number; // in cents
    sku?: string | null;
    inventory?: number;
    images?: string;
    featured?: boolean;
    category?: {
      id: string;
      name: string;
      slug: string;
    } | null;
    _count?: {
      variants?: number;
    };
  };
}

export function ProductCard({ product }: ProductCardProps) {
  const { ecommerceMode } = useSettings();
  const [imgError, setImgError] = useState(false);

  let displayImage = "";
  if (product.images) {
    try {
      if (product.images.startsWith("[")) {
        const parsed = JSON.parse(product.images);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]) {
          displayImage = String(parsed[0]).trim();
        }
      } else if (product.images.trim().length > 0) {
        displayImage = product.images.trim();
      }
    } catch {
      if (product.images.trim().length > 0) {
        displayImage = product.images.trim();
      }
    }
  }

  const hasValidImage =
    !imgError &&
    Boolean(displayImage) &&
    (displayImage.startsWith("http") || displayImage.startsWith("/"));

  const inventory = typeof product.inventory === "number" ? product.inventory : undefined;
  const variantCount = product._count?.variants ?? 0;
  const hasMultipleVariants = variantCount > 1;
  const isOutOfStock = inventory !== undefined && inventory <= 0;
  const isLowStock = inventory !== undefined && inventory > 0 && inventory <= 10;
  const productHref = `/products/${product.slug || product.id}`;

  return (
    <div className="card-interactive group relative flex flex-col rounded-xl border border-slate-200/90 bg-white shadow-2xs hover:shadow-md hover:border-slate-300 overflow-hidden min-w-0">
      {/* Product Image Container */}
      <Link
        href={productHref}
        className="relative aspect-square w-full overflow-hidden bg-white p-2.5 sm:p-3.5 flex items-center justify-center border-b border-slate-100"
      >
        {/* Real Data Badges Only (Featured / Low Stock / Variants Count) */}
        {(product.featured || (ecommerceMode && isLowStock) || variantCount > 0) && (
          <div className="absolute top-2 left-2 right-2 sm:top-2.5 sm:left-2.5 sm:right-2.5 flex flex-wrap items-center gap-1 z-10 pointer-events-none">
            {product.featured && (
              <span className="bg-[#0F4288] text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow-2xs">
                Featured
              </span>
            )}
            {variantCount > 0 && (
              <span className="bg-sky-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow-2xs tabular-nums">
                {variantCount} {variantCount === 1 ? "size" : "sizes"}
              </span>
            )}
            {ecommerceMode && isLowStock && (
              <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-semibold px-2 py-0.5 rounded tabular-nums">
                Low stock ({inventory})
              </span>
            )}
          </div>
        )}

        {/* Product Visual */}
        <div className="w-full h-full flex items-center justify-center">
          {hasValidImage ? (
            <img
              src={displayImage}
              alt={product.name}
              className="img-zoom-hover w-full h-full object-contain block"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 p-4">
              <svg
                className="w-10 h-10"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.25}
                  d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                />
              </svg>
              <span className="text-[10px] text-slate-400 mt-1.5 font-mono truncate max-w-full">
                {product.category?.name || "Catalog Supply"}
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Product Content */}
      <div className="flex flex-1 flex-col p-3 sm:p-4 justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
            {product.sku ? (
              <p className="font-mono text-[10px] sm:text-[11px] font-medium text-slate-400 truncate">
                {product.sku}
              </p>
            ) : (
              <span />
            )}
            {!ecommerceMode ? (
              <span className="text-[10px] font-semibold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded shrink-0">
                Available to order
              </span>
            ) : (
              inventory !== undefined &&
              inventory > 10 && (
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded shrink-0">
                  In stock
                </span>
              )
            )}
          </div>

          <Link href={productHref}>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-snug hover:text-[#0F4288] transition-colors">
              {product.name}
            </h3>
          </Link>

          {product.category?.name && (
            <p className="text-[11px] sm:text-xs text-slate-500 mt-1 truncate">
              {product.category.name}
            </p>
          )}
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div>
            {ecommerceMode ? (
              product.price > 0 ? (
                <div className="flex items-baseline gap-1.5">
                  {hasMultipleVariants && (
                    <span className="text-[11px] font-medium text-slate-400">
                      From
                    </span>
                  )}
                  <span className="text-lg sm:text-xl font-extrabold text-[#0B1E36] tracking-tight tabular-nums">
                    {formatUSD(product.price)}
                  </span>
                </div>
              ) : (
                <span className="text-xs font-semibold text-amber-700">
                  Quote for price
                </span>
              )
            ) : (
              <span className="text-xs font-medium text-slate-500">
                Quote on request
              </span>
            )}
          </div>

          {hasMultipleVariants ? (
            <Link
              href={productHref}
              className="btn-tactile w-full min-h-[38px] sm:min-h-[40px] flex items-center justify-center text-center font-semibold px-3 text-xs rounded-lg bg-[#0B1E36] hover:bg-[#0F4288] text-white"
            >
              Select size ({variantCount})
            </Link>
          ) : ecommerceMode && product.price <= 0 ? (
            <Link
              href={productHref}
              className="btn-tactile w-full min-h-[38px] sm:min-h-[40px] flex items-center justify-center text-center font-semibold px-3 text-xs rounded-lg bg-amber-600 hover:bg-amber-700 text-white"
            >
              Request quote
            </Link>
          ) : (
            <QuickAddButton
              product={{
                ...product,
                image: hasValidImage ? displayImage : undefined,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
