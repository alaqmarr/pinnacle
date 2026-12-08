import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The requested page or product could not be located at Pinnacle Distributing.",
  robots: { index: false, follow: true },
};

export default function NotFoundPage() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-slate-50 px-4 py-16 text-center">
      <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 shadow-xs space-y-6">
        <div className="w-14 h-14 mx-auto rounded-full bg-slate-100 text-[#0B1E36] flex items-center justify-center">
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
            />
          </svg>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-mono font-bold text-slate-500">404 — Route Not Found</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            We could not find that item or page
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            The SKU, category, or page URL may have moved. Browse our full wholesale catalog or contact our dispatch team for assistance.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <Link
            href="/products"
            className="btn-tactile inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#0F4288] hover:bg-[#0B3066] text-white text-sm font-bold"
          >
            Browse Catalog
          </Link>
          <Link
            href="/categories"
            className="btn-tactile inline-flex items-center justify-center px-5 py-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-bold"
          >
            View Categories
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-center gap-6 text-xs font-semibold text-slate-600">
          <Link href="/" className="hover:text-sky-700 transition-colors">
            Return Home
          </Link>
          <Link href="/contact" className="hover:text-sky-700 transition-colors">
            Contact Dispatch
          </Link>
        </div>
      </div>
    </div>
  );
}
