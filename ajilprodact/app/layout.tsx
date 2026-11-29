// app/layout.tsx
// لایوت ریشه — فقط html/body و Provider

import type { Metadata, Viewport } from 'next';
import { Vazirmatn } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/lib/cart/CartContext';

const vazirmatn = Vazirmatn({
  subsets: ['arabic'],
  display: 'swap',
  variable: '--font-vazirmatn',
  weight: ['400', '500', '600', '700'],
  preload: true,
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'
  ),
  title: {
    default: 'خرید آنلاین آجیل و خشکبار تازه',
    template: '%s | آجیل و خشکبار',
  },
  description:
    'خرید آنلاین آجیل و خشکبار با امکان انتخاب وزن و بسته‌بندی متناسب با نیاز شما.',
  applicationName: 'آجیل و خشکبار',
  keywords: ['آجیل', 'خشکبار', 'پسته', 'بادام', 'خرید آجیل آنلاین'],
  openGraph: {
    type: 'website',
    locale: 'fa_IR',
    siteName: 'کاتالوگ آجیل',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#F59E0B',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body className="font-sans antialiased bg-cream-50 text-coffee-900 min-h-screen flex flex-col">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}