"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Storefront Error Boundary]:", error);
  }, [error]);

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-slate-50 px-4 py-16 text-center">
      <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 shadow-xs space-y-6">
        <div className="w-14 h-14 mx-auto rounded-full bg-red-50 text-red-600 flex items-center justify-center">
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Something went wrong
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            An unexpected error interrupted this page. You can retry loading right away or navigate back to the storefront.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="btn-tactile inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#0F4288] hover:bg-[#0B3066] text-white text-sm font-bold"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="btn-tactile inline-flex items-center justify-center px-5 py-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-bold"
          >
            Return Home
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-100 text-xs font-semibold text-slate-600">
          <Link href="/contact" className="hover:text-sky-700 transition-colors">
            Contact Commercial Support
          </Link>
        </div>
      </div>
    </div>
  );
}
