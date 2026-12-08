import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getGlobalSettings, getPublicSettings } from "@/lib/settings";
import { ProductCard } from "@/components/storefront/ProductCard";
import { PopularBoxesWhatsAppSection } from "@/components/storefront/PopularBoxesWhatsAppSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildOrganizationAndWebsiteJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export const dynamic = "force-dynamic";

export default async function StorefrontHomePage() {
  let categories: any[] = [];
  let products: any[] = [];
  let publicSettings: Partial<ReturnType<typeof getPublicSettings>> = {
    companyName: "Pinnacle Distributing",
  };

  try {
    const [cats, prods, rawSettings] = await Promise.all([
      prisma.category.findMany({
        take: 12,
        orderBy: { createdAt: "asc" },
      }),
      prisma.product.findMany({
        take: 12,
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        include: {
          category: true,
          _count: { select: { variants: true } },
        },
      }),
      getGlobalSettings(),
    ]);
    categories = cats;
    products = prods;
    publicSettings = getPublicSettings(rawSettings);
  } catch (err) {
    console.error("[StorefrontHomePage] Error loading dynamic homepage data:", err);
  }

  return (
    <div className="flex flex-col w-full bg-white font-sans">
      <JsonLd data={buildOrganizationAndWebsiteJsonLd(publicSettings)} />

      {/* 1. Hero Section */}
      <section className="motion-enter relative w-full overflow-hidden">
        <Link href="/products" className="block w-full leading-none">
          <Image
            src="/hero.png"
            alt="Pinnacle Distributing — Industrial Packaging cartons, stretch wrap, and commercial janitorial supplies"
            width={1920}
            height={800}
            sizes="100vw"
            priority
            quality={100}
            className="w-full h-auto object-cover block"
          />
        </Link>
        <h1 className="sr-only">
          Industrial Packaging &amp; Janitorial Supplies — Pinnacle Distributing Wholesale Catalog
        </h1>
      </section>

      {/* 2. Categories Section */}
      <section className="py-8 sm:py-14 px-4 sm:px-6 lg:px-10 xl:px-12 2xl:px-16 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-8 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Packaging &amp; Facility Solutions
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-1 max-w-2xl">
              Commercial corrugated cartons, films, strapping, and facility maintenance lines ready for order.
            </p>
          </div>
          {categories.length > 0 && (
            <Link
              href="/categories"
              className="btn-tactile self-start sm:self-auto inline-flex items-center px-4 py-2 rounded-lg bg-[#0B1E36] hover:bg-[#0F4288] text-white font-semibold text-xs sm:text-sm shrink-0"
            >
              View All Categories
            </Link>
          )}
        </div>

        {categories.length === 0 ? (
          <div className="py-12 px-6 rounded-xl border border-dashed border-slate-300 text-center bg-slate-50">
            <svg className="w-10 h-10 text-slate-400 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <p className="text-base font-bold text-slate-700 mb-1">Catalog Categories Coming Soon</p>
            <p className="text-xs text-slate-500 mb-4">
              Need immediate bulk pricing on corrugated cartons, stretch wrap, or facility supplies? Contact our commercial sales desk.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center text-xs font-semibold text-sky-700 hover:underline"
            >
              Request Commercial Quote
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-5">
            {categories.map((cat) => {
              let displayImage = "";
              if (cat.image) {
                try {
                  if (cat.image.startsWith("[")) {
                    const parsed = JSON.parse(cat.image);
                    if (Array.isArray(parsed) && parsed.length > 0) displayImage = parsed[0];
                  } else {
                    displayImage = cat.image;
                  }
                } catch {
                  displayImage = cat.image;
                }
              }

              return (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug || cat.id}`}
                  className="card-interactive group relative bg-[#F8FAFC] rounded-xl flex flex-col justify-between overflow-hidden border border-slate-200 hover:border-slate-300 hover:shadow-md min-w-0"
                >
                  <div className="w-full aspect-square relative flex items-center justify-center overflow-hidden bg-white border-b border-slate-100 p-2.5">
                    {displayImage ? (
                      <img
                        src={displayImage}
                        alt={cat.name}
                        className="img-zoom-hover w-full h-full object-contain"
                      />
                    ) : (
                      <div className="w-16 h-16 text-slate-300">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 p-3 sm:p-4">
                    <h3 className="font-bold text-slate-900 text-xs sm:text-sm leading-snug group-hover:text-[#0F4288] transition-colors line-clamp-2">
                      {cat.name}
                    </h3>
                    <div className="hidden sm:flex w-7 h-7 rounded-full bg-white text-slate-600 items-center justify-center shrink-0 border border-slate-200 group-hover:text-[#0F4288] group-hover:border-sky-200 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 2.5. Popular Box Sizes Direct WhatsApp Inquiry */}
      <PopularBoxesWhatsAppSection />

      {/* 3. Catalog Products Section */}
      <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-10 xl:px-12 2xl:px-16 w-full border-t border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Quality Supplies for Every Business
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-1">
              Wholesale inventory ready for regional ground and LTL pallet freight.
            </p>
          </div>
          {products.length > 0 && (
            <Link
              href="/products"
              className="btn-tactile self-start sm:self-auto inline-flex items-center px-4 py-2 rounded-lg bg-[#0B1E36] hover:bg-[#0F4288] text-white font-semibold text-xs sm:text-sm shrink-0"
            >
              View All Products
            </Link>
          )}
        </div>

        {/* Category Quick Filters */}
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 mb-6 sm:mb-8">
            <Link
              href="/products"
              className="whitespace-nowrap shrink-0 px-3.5 py-2 rounded-full bg-[#0B1E36] text-white text-xs font-semibold hover:bg-[#0F4288] transition-colors"
            >
              All Products
            </Link>
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${encodeURIComponent(cat.slug || cat.id)}`}
                className="whitespace-nowrap shrink-0 px-3.5 py-2 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}

        {products.length === 0 ? (
          <div className="py-12 px-6 rounded-xl border border-dashed border-slate-300 text-center bg-slate-50">
            <svg className="w-10 h-10 text-slate-400 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            <p className="text-base font-bold text-slate-700 mb-1">Catalog Stocking in Progress</p>
            <p className="text-xs text-slate-500 mb-4">
              Contact our commercial dispatch team directly for current corrugated carton, stretch film, and janitorial inventory pricing.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center text-xs font-semibold text-sky-700 hover:underline"
            >
              Contact Sales &amp; Dispatch
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-5">
            {products.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
      </section>

      {/* 4. Who We Are Section */}
      <section className="w-full bg-[#FAFAFA] border-y border-slate-200">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 2xl:px-16 py-10 sm:py-14 lg:py-18 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#0B1E36] leading-[1.15]">
              Reliable Supplies. Stronger Operations.
            </h2>

            <p className="text-slate-600 leading-relaxed font-medium">
              <strong className="text-slate-900 font-bold">Pinnacle Distributing</strong> is built for operations that cannot afford supply chain interruptions. We deliver commercial-grade Industrial Packaging &amp; Janitorial Supplies that keep warehouses, fulfillment centers, and facilities running on schedule.
            </p>

            <p className="text-slate-600 leading-relaxed font-medium">
              Backed by the manufacturing and sourcing experience of <strong className="text-slate-900 font-bold">Aiman Trading &amp; Manufacturing Inc.</strong>, our distribution model focuses on speed, pallet availability, and consistent fulfillment.
            </p>

            <div className="border-l-4 border-[#1956A6] pl-5">
              <p className="text-[#0B1E36] font-extrabold text-base sm:text-lg leading-snug">
                When your core packaging and facility supplies stay stocked, everything else moves smoothly.
              </p>
            </div>

            <div className="pt-2">
              <Link
                href="/about"
                className="btn-tactile inline-flex items-center justify-center px-7 py-3.5 text-sm font-bold text-white bg-[#0F4288] hover:bg-[#0B3066] rounded-lg shadow-xs"
              >
                Learn More About Us
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center aspect-square shadow-xs overflow-hidden">
              <img
                src="/images/catalog/corrugated-boxes.png"
                alt="Corrugated shipping boxes"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center aspect-square shadow-xs overflow-hidden">
              <img
                src="/images/catalog/stretch-wrap.png"
                alt="Commercial pallet stretch film"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center aspect-square shadow-xs overflow-hidden">
              <img
                src="/images/catalog/strapping-coils.png"
                alt="Steel and polyester strapping coils"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center aspect-square shadow-xs overflow-hidden">
              <img
                src="/images/catalog/tissues-towels-seat-covers.png"
                alt="Commercial paper towels and janitorial supplies"
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5. Commercial Dispatch CTA Section */}
      <section className="w-full bg-[#0B1E36]">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 2xl:px-16 py-10 sm:py-14 lg:py-18 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-center">
          <div className="lg:col-span-6 text-left space-y-5">
            <h2 className="text-3xl lg:text-4xl font-bold text-white tracking-tight leading-tight">
              Need Supplies for Your Facility?
            </h2>
            <p className="text-slate-300 font-medium max-w-xl leading-relaxed">
              Connect with our commercial sales and dispatch team for pallet orders, custom carton dimensions, Net-30 terms, or recurring supply agreements.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
              <Link
                href="/contact"
                className="btn-tactile w-full sm:w-auto px-7 py-3.5 text-sm font-bold text-white bg-[#0F4288] hover:bg-[#1956A6] flex items-center justify-center rounded-lg"
              >
                Request a Quote
              </Link>
              <Link
                href="/products"
                className="btn-tactile w-full sm:w-auto px-7 py-3.5 text-sm font-bold text-white bg-transparent border border-white/50 hover:border-white hover:bg-white/10 flex items-center justify-center rounded-lg"
              >
                Browse Catalog
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 lg:border-l lg:border-slate-700/80 lg:pl-10">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="flex flex-col items-center text-center p-2">
                <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-white mb-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </div>
                <h3 className="font-bold text-white text-sm mb-1">Talk to Our Team</h3>
                <p className="text-slate-300 text-xs leading-relaxed">
                  Direct commercial support &amp; sourcing.
                </p>
              </div>

              <div className="flex flex-col items-center text-center p-2">
                <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-white mb-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="font-bold text-white text-sm mb-1">Volume Pricing</h3>
                <p className="text-slate-300 text-xs leading-relaxed">
                  Competitive case &amp; pallet rates.
                </p>
              </div>

              <div className="flex flex-col items-center text-center p-2">
                <div className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-white mb-3">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                </div>
                <h3 className="font-bold text-white text-sm mb-1">Reliable Partnership</h3>
                <p className="text-slate-300 text-xs leading-relaxed">
                  Consistent stock for growing facilities.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
