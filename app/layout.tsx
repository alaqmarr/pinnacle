import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import { getGlobalSettings } from '@/lib/settings';
import { MarketingHeadScripts } from '@/components/MarketingHeadScripts';
import { getSiteUrl } from '@/lib/seo';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  fallback: ['system-ui', 'sans-serif'],
});

export const viewport: Viewport = {
  themeColor: '#0b1e36',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  applicationName: 'Pinnacle Distributing',
  title: {
    template: '%s | Pinnacle Distributing',
    default: 'Pinnacle Distributing | Industrial Packaging & Janitorial Supplies',
  },
  description:
    'Wholesale distributor of heavy-duty corrugated shipping cartons, stretch films, strapping, industrial degreasers, sanitizers, and commercial janitorial essentials.',
  keywords: [
    'industrial packaging',
    'janitorial supplies',
    'corrugated boxes',
    'stretch wrap',
    'commercial cleaning chemicals',
    'Pinnacle Distributing',
  ],
  openGraph: {
    siteName: 'Pinnacle Distributing',
    locale: 'en_US',
    type: 'website',
    title: 'Pinnacle Distributing | Industrial Packaging & Janitorial Supplies',
    description:
      'Wholesale distributor of heavy-duty corrugated shipping cartons, stretch films, strapping, industrial degreasers, sanitizers, and commercial janitorial essentials.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Pinnacle Distributing — Industrial Packaging & Janitorial Supplies',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pinnacle Distributing | Industrial Packaging & Janitorial Supplies',
    description:
      'Wholesale distributor of heavy-duty corrugated shipping cartons, stretch films, strapping, and commercial janitorial essentials.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getGlobalSettings();

  return (
    <html lang="en" className={`${inter.variable} h-full`} suppressHydrationWarning>
      <head>
        <MarketingHeadScripts scripts={settings?.headScripts} />
      </head>
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900 antialiased font-sans">
        {settings?.bodyTopScripts && (
          settings.bodyTopScripts.trim().startsWith("<") ? (
            <div
              id="marketing-body-top-scripts"
              suppressHydrationWarning
              dangerouslySetInnerHTML={{ __html: settings.bodyTopScripts }}
            />
          ) : (
            <script
              id="marketing-body-top-scripts"
              type="text/javascript"
              dangerouslySetInnerHTML={{ __html: settings.bodyTopScripts }}
            />
          )
        )}
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
