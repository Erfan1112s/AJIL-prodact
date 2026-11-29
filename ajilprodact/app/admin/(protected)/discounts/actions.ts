'use server';

import { revalidatePath } from 'next/cache';
import { execute, queryRows } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth/session';

export type DiscountActionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function saveDiscountAction(
  formData: FormData
): Promise<DiscountActionResult> {
  const adminId = await getCurrentUserId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };

  const id = Number(formData.get('id') ?? 0);
  const code = String(formData.get('code') ?? '').trim().toUpperCase();
  const type = String(formData.get('type') ?? 'PERCENT');
  const value = Number(formData.get('value'));
  const minimumSubtotal = Number(formData.get('minimumSubtotal') ?? 0);
  const maximumDiscount = Number(formData.get('maximumDiscount') ?? 0);
  const usageLimit = Number(formData.get('usageLimit') ?? 0);
  const perCustomerLimit = Number(formData.get('perCustomerLimit') ?? 1);
  const startsAt = String(formData.get('startsAt') ?? '').trim();
  const endsAt = String(formData.get('endsAt') ?? '').trim();
  const isActive = formData.get('isActive') === 'on';

  if (!/^[A-Z0-9][A-Z0-9_-]{2,49}$/.test(code)) {
    return { ok: false, error: 'کد تخفیف فقط باید ۳ تا ۵۰ حرف انگلیسی، عدد یا خط تیره باشد' };
  }
  if (!['PERCENT', 'FIXED'].includes(type)) {
    return { ok: false, error: 'نوع تخفیف نامعتبر است' };
  }
  if (!Number.isSafeInteger(value) || value <= 0) {
    return { ok: false, error: 'مقدار تخفیف نامعتبر است' };
  }
  if (type === 'PERCENT' && value > 100) {
    return { ok: false, error: 'درصد تخفیف نمی‌تواند بیش از 100 باشد' };
  }
  if (!Number.isSafeInteger(minimumSubtotal) || minimumSubtotal < 0) {
    return { ok: false, error: 'حداقل سفارش نامعتبر است' };
  }
  if (!Number.isSafeInteger(perCustomerLimit) || perCustomerLimit < 1) {
    return { ok: false, error: 'سقف استفاده هر مشتری نامعتبر است' };
  }

  try {
    const params = [
      code,
      type,
      value,
      minimumSubtotal,
      maximumDiscount > 0 ? maximumDiscount : null,
      usageLimit > 0 ? usageLimit : null,
      perCustomerLimit,
      startsAt || null,
      endsAt || null,
      isActive ? 1 : 0,
    ];

    if (id > 0) {
      await execute(
        `UPDATE discount_codes SET code=?, type=?, value=?, minimum_subtotal=?,
         maximum_discount=?, usage_limit=?, per_customer_limit=?, starts_at=?,
         ends_at=?, is_active=? WHERE id=?`,
        [...params, id]
      );
    } else {
      await execute(
        `INSERT INTO discount_codes
         (code,type,value,minimum_subtotal,maximum_discount,usage_limit,
          per_customer_limit,starts_at,ends_at,is_active,created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...params, adminId]
      );
    }

    revalidatePath('/admin/discounts');
    revalidatePath('/checkout');
    return { ok: true };
  } catch (error) {
    const duplicate =
      typeof error === 'object' && error !== null &&
      'code' in error && error.code === 'ER_DUP_ENTRY';
    return {
      ok: false,
      error: duplicate ? 'این کد تخفیف قبلاً ثبت شده است' : 'ثبت تخفیف انجام نشد',
    };
  }
}

export async function toggleDiscountAction(
  id: number,
  active: boolean
): Promise<DiscountActionResult> {
  const adminId = await getCurrentUserId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };

  await execute('UPDATE discount_codes SET is_active=? WHERE id=?', [active ? 1 : 0, id]);
  revalidatePath('/admin/discounts');
  return { ok: true };
}

export async function deleteDiscountAction(id: number): Promise<DiscountActionResult> {
  const adminId = await getCurrentUserId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };

  await execute('DELETE FROM discount_codes WHERE id=?', [id]);
  revalidatePath('/admin/discounts');
  return { ok: true };
}
