// app/admin/discounts/page.tsx
// کدهای تخفیف

import type { Metadata } from 'next';
import { queryRows, isMissingTableError } from '@/lib/db';
import DiscountManager, { type DiscountRow } from './DiscountManager';

export const metadata: Metadata = {
  title: 'تخفیف‌ها',
  robots: { index: false, follow: false },
};

export default async function DiscountsPage() {
  let discounts: DiscountRow[] = [];
  try {
    discounts = await queryRows<DiscountRow>(
      `SELECT d.*, (SELECT COUNT(*) FROM discount_usages u WHERE u.discount_code_id=d.id) AS usage_count
       FROM discount_codes d
       ORDER BY d.created_at DESC`
    );
  } catch (error) {
    if (!isMissingTableError(error)) throw error;
  }

  return (
    <DiscountManager discounts={discounts} />
  );
}