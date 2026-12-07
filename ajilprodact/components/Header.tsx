// components/Header.tsx
// نوار بالای سایت

import Link from 'next/link';
import { getCategoryTree } from '@/lib/queries/categories';
import { getBusinessInfo } from '@/lib/cms/content';
import { CartIcon, PhoneIcon } from '@/components/icons';
import MobileMenu from '@/components/MobileMenu';
import CartCountBadge from '@/components/CartCountBadge';
import CustomerMenuButton from '@/components/CustomerMenuButton';

export default async function Header() {
  const [categories, business] = await Promise.all([
    getCategoryTree(),
    getBusinessInfo(),
  ]);
  const contactPhone = business.business_phone || business.mobile_number;

  return (
    <header className="sticky top-0 z-50 border-b border-coffee-200/80 bg-cream-50/80 backdrop-blur-xl shadow-[0_8px_30px_rgba(52,38,26,0.04)]">
      <div className="bg-gradient-to-r from-coffee-900 via-coffee-800 to-coffee-900 text-cream-100">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-[10px] text-cream-100 sm:justify-between sm:px-6 sm:text-xs">
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
            آجیل و خشکبار برای لحظه‌های خوش‌مزه
          </span>
          {contactPhone && (
            <a href={`tel:${contactPhone}`} className="hidden items-center gap-2 text-cream-100 transition hover:text-gold-300 sm:inline-flex">
              <PhoneIcon className="h-3.5 w-3.5 text-gold-400" />
              <span className="fa-num" dir="ltr">{contactPhone}</span>
            </a>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-2 sm:h-[76px] sm:gap-3">
          <Link href="/" className="flex min-w-0 shrink items-center gap-2 sm:gap-3" aria-label="خانه">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 via-gold-500 to-gold-600 text-base font-black text-coffee-900 shadow-[0_8px_18px_rgba(245,158,11,0.28)] sm:h-10 sm:w-10 sm:text-lg">
              آ
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-black leading-tight text-coffee-900 sm:text-base">
                {business.business_name || 'آجیل و خشکبار'}
              </div>
              <div className="mt-1 hidden text-[9px] font-medium tracking-[0.06em] text-coffee-500 sm:block">
                انتخاب خوش‌طعم شما
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-0.5 xl:flex">
            <Link
              href="/products"
              className="rounded-full px-2.5 py-2 text-xs font-medium text-coffee-700 transition-colors hover:bg-gold-50 hover:text-gold-700 2xl:px-3 2xl:text-sm"
            >
              محصولات
            </Link>

            {categories.slice(0, 4).map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="max-w-28 truncate rounded-full px-2.5 py-2 text-xs font-medium text-coffee-700 transition-colors hover:bg-gold-50 hover:text-gold-700 2xl:px-3 2xl:text-sm"
              >
                {cat.name}
              </Link>
            ))}
            <Link href="/about" className="rounded-full px-2.5 py-2 text-xs font-medium text-coffee-700 transition-colors hover:bg-gold-50 hover:text-gold-700 2xl:px-3 2xl:text-sm">درباره ما</Link>
            <Link href="/contact" className="rounded-full px-2.5 py-2 text-xs font-medium text-coffee-700 transition-colors hover:bg-gold-50 hover:text-gold-700 2xl:px-3 2xl:text-sm">تماس</Link>
          </nav>

          <div className="flex items-center gap-1.5">
            <Link
              href="/cart"
              className="relative rounded-full p-2.5 text-coffee-700 transition-colors hover:bg-coffee-100 hover:text-gold-700"
              aria-label="سبد خرید"
            >
              <CartIcon className="h-5 w-5" />
              <CartCountBadge />
            </Link>

            <CustomerMenuButton />
            <MobileMenu categories={categories} />
          </div>
        </div>
      </div>
    </header>
  );
}