"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useSettings } from "@/context/SettingsContext";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { formatUSD } from "@/lib/currency";

interface PopularBoxSize {
  sku: string;
  dimensions: string;
  label: string;
  spec: string;
  priceCents: number;
  href: string;
  image: string;
}

const POPULAR_BOX_SIZES: PopularBoxSize[] = [
  {
    sku: "CB060-060060E3S",
    dimensions: '6" × 6" × 6"',
    label: "Small Parcel Cube",
    spec: "32 ECT • Kraft Single-Wall",
    priceCents: 40,
    href: "/products/shipping-boxes-3-9",
    image: "/images/catalog/corrugated-boxes.png",
  },
  {
    sku: "CB080-080080E3S",
    dimensions: '8" × 8" × 8"',
    label: "Standard Parts Box",
    spec: "32 ECT • Kraft Single-Wall",
    priceCents: 58,
    href: "/products/shipping-boxes-3-9",
    image: "/images/catalog/corrugated-boxes.png",
  },
  {
    sku: "CB100-100100E3S",
    dimensions: '10" × 10" × 10"',
    label: "E-Commerce Cube",
    spec: "32 ECT • Kraft Single-Wall",
    priceCents: 71,
    href: "/products/shipping-boxes-10-11",
    image: "/images/catalog/corrugated-boxes.png",
  },
  {
    sku: "CB120-120120E3S",
    dimensions: '12" × 12" × 12"',
    label: "Mid-Size Fulfillment",
    spec: "32 ECT • Kraft Single-Wall",
    priceCents: 99,
    href: "/products/shipping-boxes-12-13",
    image: "/images/catalog/corrugated-boxes.png",
  },
  {
    sku: "CB140-140140E3S",
    dimensions: '14" × 14" × 14"',
    label: "Case & Pack Carton",
    spec: "32 ECT • Kraft Single-Wall",
    priceCents: 154,
    href: "/products/shipping-boxes-14-15",
    image: "/images/catalog/corrugated-boxes.png",
  },
  {
    sku: "CB160-120120E3S",
    dimensions: '16" × 12" × 12"',
    label: "Long Freight Carton",
    spec: "32 ECT • Kraft Single-Wall",
    priceCents: 132,
    href: "/products/shipping-boxes-16-17",
    image: "/images/catalog/corrugated-boxes.png",
  },
  {
    sku: "CB180-180180E3S",
    dimensions: '18" × 18" × 18"',
    label: "Bulk Master Carton",
    spec: "32 ECT • Kraft Single-Wall",
    priceCents: 238,
    href: "/products/shipping-boxes-18-19",
    image: "/images/catalog/corrugated-boxes.png",
  },
  {
    sku: "CB240-180180E3S",
    dimensions: '24" × 18" × 18"',
    label: "Warehouse Oversize",
    spec: "32 ECT • Kraft Single-Wall",
    priceCents: 298,
    href: "/products/shipping-boxes-24-27",
    image: "/images/catalog/corrugated-boxes.png",
  },
];

export function PopularBoxesWhatsAppSection() {
  const { whatsappNumber, ecommerceMode } = useSettings();

  return (
    <section
      aria-labelledby="popular-boxes-heading"
      className="w-full bg-slate-50/80 border-t border-slate-100"
    >
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 2xl:px-16 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-4 border-b border-slate-200/80">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
              Fast-Moving Corrugated Stock
            </p>
            <h2
              id="popular-boxes-heading"
              className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight"
            >
              Popular Box Sizes — Direct WhatsApp Inquiry
            </h2>
            <p className="mt-1.5 text-sm text-slate-500 max-w-2xl">
              Select a standard carton footprint below to message our warehouse desk directly on WhatsApp for bundle counts, pallet tiers, and volume pricing.
            </p>
          </div>
          <Link
            href="/categories/corrugated-boxes-pads"
            className="text-xs font-bold text-[#0F4288] hover:text-sky-600 transition-colors shrink-0 inline-flex items-center gap-1 group"
          >
            All Corrugated Boxes{" "}
            <span className="transition-transform group-hover:translate-x-0.5">→</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {POPULAR_BOX_SIZES.map((box) => {
            const whatsappHref = buildWhatsAppUrl(
              whatsappNumber,
              `${box.dimensions} Corrugated Shipping Box (${box.label})`,
              box.sku
            );

            return (
              <div
                key={box.sku}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between shadow-2xs card-interactive"
              >
                <div className="p-4 flex items-center gap-4 border-b border-slate-100">
                  <Link
                    href={box.href}
                    className="w-20 h-20 rounded-lg bg-slate-50 border border-slate-100 shrink-0 relative overflow-hidden p-2 block"
                  >
                    <Image
                      src={box.image}
                      alt={`${box.dimensions} Corrugated Box`}
                      fill
                      sizes="80px"
                      className="object-contain p-1.5"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-mono font-semibold text-slate-400 block truncate">
                      SKU: {box.sku}
                    </span>
                    <Link
                      href={box.href}
                      className="text-lg font-extrabold text-slate-900 hover:text-[#0F4288] transition-colors leading-tight block mt-0.5 tabular-nums"
                    >
                      {box.dimensions}
                    </Link>
                    <p className="text-xs font-semibold text-slate-700 mt-0.5 truncate">
                      {box.label}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{box.spec}</p>
                  </div>
                </div>

                <div className="p-4 bg-white flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Bundle Unit Rate
                    </span>
                    <span className="text-base font-extrabold text-slate-900 tabular-nums">
                      {ecommerceMode
                        ? `${formatUSD(box.priceCents)} / ea`
                        : "Request Bulk Quote"}
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    <Link
                      href={box.href}
                      className="col-span-2 inline-flex items-center justify-center min-h-[40px] px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-colors text-center"
                    >
                      Specs
                    </Link>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Inquire on WhatsApp about ${box.dimensions} box SKU ${box.sku}`}
                      className="col-span-3 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition-colors shadow-2xs"
                    >
                      <svg
                        className="w-4 h-4 shrink-0"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.391c1.469.797 3.125 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.531.078-1.203.109-1.938-.125-.453-.141-1.047-.344-1.781-.656-3.109-1.344-5.141-4.484-5.297-4.688-.156-.203-1.266-1.688-1.266-3.219s.797-2.281 1.078-2.594c.281-.313.609-.391.813-.391.203 0 .406.016.594.016.188 0 .438-.078.688.516.25.609.859 2.109.938 2.266.078.156.125.344.016.547-.109.203-.156.344-.313.516-.156.188-.328.406-.469.547-.156.156-.313.328-.141.625.172.313.781 1.297 1.672 2.094 1.156 1.031 2.125 1.344 2.438 1.5.313.156.484.125.672-.078.188-.203.781-.906.984-1.219.203-.313.422-.266.703-.156.281.109 1.797.844 2.109 1 .313.156.516.234.594.359.078.141.078.797-.172 1.5z" />
                      </svg>
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
