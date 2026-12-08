"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useCart } from "@/context/CartContext";

export interface NavbarProps {
  companyName?: string;
  phone?: string;
  categories?: { name: string; slug: string }[];
  session?: any;
}

export function Navbar({
  companyName = "Pinnacle Distributing",
  phone = "+1 (800) 555-0199",
  categories = [],
  session,
}: NavbarProps) {
  const router = useRouter();
  const { totalItems, openCart } = useCart();
  const [searchQuery, setSearchQuery] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    if (searchQuery.trim()) {
      router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/products");
    }
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    try {
      await fetch("/api/auth/signout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callbackUrl: "/login?signedOut=true" }),
      });
    } catch {
      // Proceed to clear client state
    }
    try {
      await signOut({ redirect: false });
    } catch {
      // Ignore
    }
    window.location.assign("/login?signedOut=true");
  };

  const firstName =
    session?.user?.name?.trim()?.split(" ")[0] ||
    session?.user?.email?.split("@")[0] ||
    "Account";
  const telHref = `tel:${phone.replace(/[^0-9+]/g, "")}`;

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 font-sans">
        {/* Compact Mobile Header (56px) */}
        <div className="lg:hidden px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                setMobileMenuOpen(true);
              }}
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <Link href="/" className="flex items-center shrink-0">
              <div className="relative h-9 w-36">
                <Image
                  src="/logo.png"
                  alt={companyName}
                  fill
                  sizes="144px"
                  className="object-contain object-left"
                  priority
                />
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              aria-label={mobileSearchOpen ? "Close search" : "Search catalog"}
              aria-expanded={mobileSearchOpen}
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors ${
                mobileSearchOpen
                  ? "bg-slate-100 text-[#0B1E36]"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Open cart (${totalItems} items)`}
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.85}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
              {totalItems > 0 && (
                <span
                  className="absolute top-1.5 right-1 bg-[#0B1E36] text-white text-[10px] font-bold px-1.5 min-w-[18px] h-[18px] rounded-full flex items-center justify-center border-2 border-white tabular-nums"
                  data-testid="mobile-cart-badge"
                >
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Expandable Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="lg:hidden px-4 pb-3 pt-1 border-t border-slate-100 bg-white">
            <form
              action="/products"
              onSubmit={handleSearch}
              className="flex items-center gap-2 bg-slate-100 border border-slate-200 focus-within:bg-white focus-within:border-[#0F4288] rounded-xl px-3 py-1.5"
            >
              <svg
                className="w-4 h-4 text-slate-400 shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                ref={mobileSearchInputRef}
                type="search"
                name="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search boxes, films, SKUs..."
                className="flex-1 bg-transparent py-1.5 text-base text-slate-900 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#0B1E36] text-white text-xs font-semibold shrink-0"
              >
                Go
              </button>
            </form>
          </div>
        )}

        {/* Desktop Tier 1: Brand, Unified Search & Actions */}
        <div className="hidden lg:flex h-16 w-full px-4 sm:px-6 lg:px-10 xl:px-12 2xl:px-16 items-center justify-between gap-6">
          <Link href="/" className="flex items-center shrink-0">
            <div className="relative h-11 w-48">
              <Image
                src="/logo.png"
                alt={companyName}
                fill
                sizes="192px"
                className="object-contain object-left"
                priority
              />
            </div>
          </Link>

          <form
            action="/products"
            onSubmit={handleSearch}
            className="flex-1 max-w-2xl xl:max-w-3xl flex items-center gap-2 bg-slate-100/90 hover:bg-slate-100 focus-within:bg-white border border-slate-200 focus-within:border-[#0F4288] focus-within:ring-2 focus-within:ring-[#0F4288]/15 rounded-xl pl-3.5 pr-1.5 py-1.5 transition-[background-color,border-color,box-shadow]"
          >
            <svg
              className="w-4 h-4 text-slate-400 shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="search"
              name="search"
              placeholder="Search products, box dimensions, SKUs, categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="text-slate-400 hover:text-slate-700 px-1.5 text-sm font-semibold"
              >
                ×
              </button>
            )}
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-[#0B1E36] hover:bg-[#0F4288] text-white text-xs font-semibold transition-colors shrink-0"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-3 xl:gap-5 shrink-0">
            <a
              href={telHref}
              className="hidden xl:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B1E36] transition-colors tabular-nums"
            >
              <svg className="w-3.5 h-3.5 text-slate-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.036 11.036 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
              </svg>
              <span>{phone}</span>
            </a>

            {session?.user ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-expanded={userMenuOpen}
                  className="flex items-center gap-2 cursor-pointer rounded-lg px-2.5 py-1.5 hover:bg-slate-100 transition-colors text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-[#0F4288] text-white font-semibold text-xs flex items-center justify-center shrink-0">
                    {firstName.slice(0, 1).toUpperCase()}
                  </div>
                  <span className="text-sm font-semibold text-slate-800 max-w-[110px] truncate flex items-center gap-1">
                    {firstName}
                    <svg className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </span>
                </button>

                {userMenuOpen && (
                  <div className="dropdown-enter absolute right-0 top-full mt-2 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {session.user?.name || "Wholesale User"}
                      </p>
                      <p className="text-xs text-slate-500 font-mono truncate">
                        {session.user?.email}
                      </p>
                      {session.user?.role && (
                        <span className="inline-block mt-1.5 px-2 py-0.5 text-[11px] font-semibold rounded bg-slate-100 text-slate-700">
                          {session.user.role}
                        </span>
                      )}
                    </div>

                    <Link
                      href="/account"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F4288] transition-colors"
                    >
                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      My Account &amp; Orders
                    </Link>

                    {session.user?.role === "ADMIN" && (
                      <Link
                        href="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F4288] transition-colors"
                      >
                        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                        </svg>
                        Admin Dashboard
                      </Link>
                    )}

                    {session.user?.role === "MARKETING" && (
                      <Link
                        href="/admin/marketing"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F4288] transition-colors"
                      >
                        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6" />
                        </svg>
                        Marketing Portal
                      </Link>
                    )}

                    <div className="border-t border-slate-100 my-1" />

                    <button
                      type="button"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors text-left disabled:opacity-50"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      {signingOut ? "Signing out..." : "Sign out"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.85} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Sign in</span>
              </Link>
            )}

            <Link
              href="/cart"
              id="header-cart-btn"
              onClick={(e) => {
                e.preventDefault();
                openCart();
              }}
              className="inline-flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm font-semibold text-slate-800 hover:bg-slate-100 transition-colors"
            >
              <div className="relative">
                <svg className="w-5 h-5 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.85}
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
                <span
                  className="cart-badge absolute -top-2 -right-2 bg-[#0B1E36] text-white text-[10px] font-bold px-1.5 min-w-[1.15rem] h-[18px] rounded-full flex items-center justify-center border-2 border-white tabular-nums"
                  data-testid="cart-badge"
                >
                  {totalItems}
                </span>
              </div>
              <span>Cart</span>
            </Link>

            <Link
              href="/contact"
              className="btn-tactile inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#0B1E36] hover:bg-[#0F4288] text-white text-sm font-semibold shrink-0 whitespace-nowrap"
            >
              Request Quote
            </Link>
          </div>
        </div>

        {/* Desktop Tier 2: Quiet Category & Utility Strip */}
        <nav
          aria-label="Main Navigation"
          className="hidden lg:block bg-slate-50/90 border-t border-slate-200/70 w-full"
        >
          <div className="w-full h-11 px-4 sm:px-6 lg:px-10 xl:px-12 2xl:px-16 flex items-center justify-between gap-6">
            <div className="flex-1 min-w-0 flex items-center gap-3 overflow-hidden">
              <Link
                href="/categories"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-[13px] font-semibold transition-colors shrink-0 whitespace-nowrap"
              >
                <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <span>All Categories</span>
              </Link>

              <Link
                href="/products"
                className="text-[13px] font-semibold text-slate-800 hover:text-[#0F4288] transition-colors shrink-0 whitespace-nowrap px-1.5 py-1"
              >
                All Products
              </Link>

              <span className="h-4 w-px bg-slate-200 shrink-0" aria-hidden="true" />

              <div className="flex items-center gap-1 min-w-0">
                {categories.slice(0, 6).map((cat, idx) => (
                  <Link
                    key={cat.slug}
                    href={`/categories/${cat.slug}`}
                    className={`${
                      idx === 4
                        ? "hidden xl:inline-flex"
                        : idx >= 5
                          ? "hidden 2xl:inline-flex"
                          : "inline-flex"
                    } px-2.5 py-1 rounded-md text-[13px] font-medium text-slate-600 hover:text-slate-900 hover:bg-white/80 transition-colors shrink-0 whitespace-nowrap`}
                  >
                    {cat.name}
                  </Link>
                ))}
                {categories.length > 4 && (
                  <Link
                    href="/categories"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[13px] font-medium text-slate-500 hover:text-[#0F4288] transition-colors shrink-0 whitespace-nowrap"
                  >
                    <span>More</span>
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                )}
              </div>
            </div>

            <div className="flex items-center gap-5 shrink-0 text-[13px] font-medium text-slate-500">
              <Link href="/about" className="hover:text-slate-900 transition-colors whitespace-nowrap">
                About Us
              </Link>
              <Link
                href={session ? "/account" : "/login?callbackUrl=/account"}
                className="hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                Order History
              </Link>
            </div>
          </div>
        </nav>
      </header>

      {/* Fixed Slide-Over Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />

          <div className="drawer-slide-left relative z-10 w-[86vw] max-w-[320px] h-dvh bg-white shadow-2xl flex flex-col scroll-contain">
            {/* Drawer Header */}
            <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="relative h-8 w-32 block"
              >
                <Image
                  src="/logo.png"
                  alt={companyName}
                  fill
                  sizes="128px"
                  className="object-contain object-left"
                />
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 scroll-contain">
              {/* Primary Action Pair */}
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] flex items-center justify-center px-3 rounded-lg bg-[#0B1E36] text-white text-xs font-semibold text-center"
                >
                  Request Quote
                </Link>
                <a
                  href={telHref}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-xs font-semibold tabular-nums"
                >
                  <svg className="w-3.5 h-3.5 text-slate-500" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.036 11.036 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                  </svg>
                  <span>Call Sales</span>
                </a>
              </div>

              {/* Main Pages */}
              <div className="space-y-1">
                <Link
                  href="/products"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-900 hover:bg-slate-100"
                >
                  <span>All Products</span>
                  <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
                <Link
                  href="/categories"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-900 hover:bg-slate-100"
                >
                  <span>All Categories</span>
                  <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
                <Link
                  href="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  About Us
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Contact &amp; Dispatch Hours
                </Link>
              </div>

              {/* Shop by Category */}
              {categories.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <p className="px-3 mb-2 text-xs font-semibold text-slate-400">
                    Shop by category
                  </p>
                  <div className="space-y-0.5">
                    {categories.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/categories/${cat.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="block px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100 hover:text-[#0B1E36]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Account Section */}
            <div className="border-t border-slate-200 bg-slate-50 px-4 pt-3 pb-safe shrink-0">
              {session?.user ? (
                <div className="space-y-1">
                  <Link
                    href="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2 rounded-lg text-sm font-semibold text-[#0F4288] hover:bg-white"
                  >
                    My Account ({firstName})
                  </Link>
                  {session.user?.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-white"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  {session.user?.role === "MARKETING" && (
                    <Link
                      href="/admin/marketing"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-white"
                    >
                      Marketing Portal
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-white"
                  >
                    {signingOut ? "Signing out..." : "Sign out"}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[42px] flex items-center justify-center rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-800"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="min-h-[42px] flex items-center justify-center rounded-lg bg-[#0B1E36] text-sm font-semibold text-white"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
