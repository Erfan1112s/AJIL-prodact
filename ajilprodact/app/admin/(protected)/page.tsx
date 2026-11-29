// app/admin/(protected)/page.tsx
// داشبورد پنل ادمین

import Link from 'next/link';
import { isMissingTableError, queryRows } from '@/lib/db';

interface Stats {
  products: number;
  categories: number;
  branches: number;
  customers: number;
  orders: number;
  reviews: number;
  paidRevenue: number;
  todayOrders: number;
  openTickets: number;
  activeDiscounts: number;
}

async function getStats(): Promise<Stats> {
  const [p] = await queryRows<{ c: number }>('SELECT COUNT(*) AS c FROM products');
  const [c] = await queryRows<{ c: number }>('SELECT COUNT(*) AS c FROM categories');
  const [b] = await queryRows<{ c: number }>('SELECT COUNT(*) AS c FROM branches');
  const [cu] = await queryRows<{ c: number }>('SELECT COUNT(*) AS c FROM customers');
  const [o] = await queryRows<{ c: number }>('SELECT COUNT(*) AS c FROM orders');
  const [r] = await queryRows<{ c: number }>(
    `SELECT COUNT(*) AS c FROM product_reviews WHERE is_approved = 0`
  );
  const [revenue] = await queryRows<{ c: number }>(
    `SELECT COALESCE(SUM(total_amount),0) AS c
     FROM orders WHERE status IN ('PAID','PROCESSING','SHIPPED','DELIVERED')`
  );
  const [today] = await queryRows<{ c: number }>(
    `SELECT COUNT(*) AS c FROM orders
     WHERE created_at >= CURDATE()`
  );

  let openTickets = 0;
  let activeDiscounts = 0;
  try {
    const [tickets] = await queryRows<{ c: number }>(
      `SELECT COUNT(*) AS c FROM support_tickets
       WHERE status IN ('OPEN','IN_PROGRESS','WAITING_CUSTOMER')`
    );
    openTickets = Number(tickets?.c ?? 0);
  } catch (error) {
    if (!isMissingTableError(error)) throw error;
  }
  try {
    const [discounts] = await queryRows<{ c: number }>(
      `SELECT COUNT(*) AS c FROM discount_codes WHERE is_active=1`
    );
    activeDiscounts = Number(discounts?.c ?? 0);
  } catch (error) {
    if (!isMissingTableError(error)) throw error;
  }

  return {
    products: Number(p?.c ?? 0),
    categories: Number(c?.c ?? 0),
    branches: Number(b?.c ?? 0),
    customers: Number(cu?.c ?? 0),
    orders: Number(o?.c ?? 0),
    reviews: Number(r?.c ?? 0),
    paidRevenue: Number(revenue?.c ?? 0),
    todayOrders: Number(today?.c ?? 0),
    openTickets,
    activeDiscounts,
  };
}

export default async function AdminDashboardPage() {
  const stats = await getStats();

  const cards = [
    { label: 'محصولات', value: stats.products, href: '/admin/products', color: 'bg-blue-50 text-blue-700' },
    { label: 'دسته‌بندی‌ها', value: stats.categories, href: '/admin/categories', color: 'bg-purple-50 text-purple-700' },
    { label: 'شعبات', value: stats.branches, href: '/admin/branches', color: 'bg-green-50 text-green-700' },
    { label: 'مشتریان', value: stats.customers, href: '/admin/customers', color: 'bg-orange-50 text-orange-700' },
    { label: 'سفارشات', value: stats.orders, href: '/admin/orders', color: 'bg-pink-50 text-pink-700' },
    { label: 'نظرات در انتظار', value: stats.reviews, href: '/admin/reviews', color: 'bg-yellow-50 text-yellow-700' },
    { label: 'سفارش‌های امروز', value: stats.todayOrders, href: '/admin/orders', color: 'bg-emerald-50 text-emerald-700' },
    { label: 'تیکت‌های باز', value: stats.openTickets, href: '/admin/support', color: 'bg-red-50 text-red-700' },
    { label: 'کدهای فعال', value: stats.activeDiscounts, href: '/admin/discounts', color: 'bg-gold-50 text-gold-700' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-coffee-900">داشبورد</h1>
        <p className="text-sm text-coffee-600 mt-1">خلاصهٔ وضعیت فروشگاه</p>
      </div>

      <div className="rounded-2xl bg-gradient-to-l from-coffee-900 to-coffee-800 p-6 text-cream-50">
        <p className="text-xs text-coffee-300">فروش تأییدشده</p>
        <p className="mt-2 text-3xl font-black fa-num">
          {stats.paidRevenue.toLocaleString('fa-IR')} <span className="text-sm font-medium">تومان</span>
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className={`rounded-xl p-5 ${card.color} hover:shadow-md transition-shadow`}
          >
            <div className="text-3xl font-bold">{card.value.toLocaleString('fa-IR')}</div>
            <div className="text-sm mt-1 opacity-80">{card.label}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}