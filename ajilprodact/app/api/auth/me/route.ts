// app/api/auth/me/route.ts
// API برای خواندن اطلاعات مشتری فعلی

import { NextResponse } from 'next/server';
import { queryRows } from '@/lib/db';
import { getCurrentCustomerId } from '@/lib/auth/customer-session';
import type { CustomerRow } from '@/lib/types';

export async function GET() {
  const id = await getCurrentCustomerId();
  if (!id) {
    return NextResponse.json({ ok: false, error: 'وارد نشده‌اید' }, { status: 401 });
  }

  const rows = await queryRows<CustomerRow>(
    `SELECT id, phone, full_name, email, order_count
     FROM customers WHERE id = ? AND is_active = 1 LIMIT 1`,
    [id]
  );

  const list = rows;
  const customer = list[0];

  if (!customer) {
    return NextResponse.json({ ok: false, error: 'حساب یافت نشد' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, customer });
}