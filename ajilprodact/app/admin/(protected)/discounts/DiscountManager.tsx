'use client';

import { useState, useTransition } from 'react';
import {
  deleteDiscountAction,
  saveDiscountAction,
  toggleDiscountAction,
} from './actions';

export interface DiscountRow {
  id: number;
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  minimum_subtotal: number;
  maximum_discount: number | null;
  usage_limit: number | null;
  per_customer_limit: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: number;
  usage_count: number;
}

function formatDateTime(value: string | null): string {
  if (!value) return '';
  return value.slice(0, 16);
}

export default function DiscountManager({ discounts }: { discounts: DiscountRow[] }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DiscountRow | null>(null);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  function newDiscount() {
    setEditing(null);
    setError('');
    setOpen(true);
  }

  function editDiscount(row: DiscountRow) {
    setEditing(row);
    setError('');
    setOpen(true);
  }

  function submit(formData: FormData) {
    setError('');
    startTransition(async () => {
      const result = await saveDiscountAction(formData);
      if (!result.ok) setError(result.error);
      else setOpen(false);
    });
  }

  function toggle(row: DiscountRow) {
    setError('');
    startTransition(async () => {
      const result = await toggleDiscountAction(row.id, row.is_active !== 1);
      if (!result.ok) setError(result.error);
    });
  }

  function remove(row: DiscountRow) {
    if (!confirm(`کد ${row.code} حذف شود؟`)) return;
    setError('');
    startTransition(async () => {
      const result = await deleteDiscountAction(row.id);
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="mb-1 text-lg font-bold text-coffee-900">کدهای تخفیف</h1>
          <p className="text-xs text-coffee-500">ساخت کمپین و افزایش نرخ تبدیل فروش</p>
        </div>
        <button type="button" onClick={newDiscount} className="btn-gold rounded-xl px-4 py-2.5 text-xs">
          + کد جدید
        </button>
      </div>

      {open && (
        <form action={submit} className="grid gap-3 rounded-2xl border border-gold-200 bg-gold-50/40 p-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={editing?.id ?? 0} />
          <Field label="کد تخفیف" name="code" defaultValue={editing?.code ?? ''} placeholder="NOORUZ20" dir="ltr" />
          <label className="text-xs font-bold text-coffee-700">
            نوع تخفیف
            <select name="type" defaultValue={editing?.type ?? 'PERCENT'} className="mt-2 w-full rounded-xl border border-coffee-200 bg-white px-3 py-2.5 text-sm">
              <option value="PERCENT">درصدی</option>
              <option value="FIXED">مبلغ ثابت</option>
            </select>
          </label>
          <Field label="مقدار (تومان یا درصد)" name="value" type="number" defaultValue={editing?.value ?? 10} />
          <Field label="حداقل مبلغ سفارش" name="minimumSubtotal" type="number" defaultValue={editing?.minimum_subtotal ?? 0} />
          <Field label="سقف تخفیف تومان" name="maximumDiscount" type="number" defaultValue={editing?.maximum_discount ?? 0} />
          <Field label="سقف کل استفاده" name="usageLimit" type="number" defaultValue={editing?.usage_limit ?? 0} />
          <Field label="سقف هر مشتری" name="perCustomerLimit" type="number" defaultValue={editing?.per_customer_limit ?? 1} />
          <Field label="شروع" name="startsAt" type="datetime-local" defaultValue={formatDateTime(editing?.starts_at ?? null)} />
          <Field label="پایان" name="endsAt" type="datetime-local" defaultValue={formatDateTime(editing?.ends_at ?? null)} />
          <label className="flex items-center gap-2 text-xs font-bold text-coffee-700">
            <input type="checkbox" name="isActive" defaultChecked={editing ? editing.is_active === 1 : true} />
            فعال
          </label>
          {error && <div className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700 sm:col-span-2">{error}</div>}
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={pending} className="btn-gold rounded-xl px-5 py-2.5 text-xs">{pending ? 'در حال ذخیره...' : 'ذخیره کد'}</button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-coffee-200 px-5 py-2.5 text-xs text-coffee-700">انصراف</button>
          </div>
        </form>
      )}
      {error && !open && <div role="alert" className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>}

      <div className="overflow-hidden rounded-2xl border border-coffee-200 bg-white">
        {discounts.length === 0 ? (
          <div className="p-10 text-center text-sm text-coffee-500">هنوز کد تخفیفی ساخته نشده است.</div>
        ) : (
          <div className="divide-y divide-coffee-100">
            {discounts.map((row) => (
              <div key={row.id} className="grid gap-3 p-4 sm:grid-cols-[1fr_auto]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="fa-num rounded-lg bg-coffee-900 px-2.5 py-1 text-xs font-bold text-gold-300" dir="ltr">{row.code}</span>
                    <span className={`rounded-full px-2 py-1 text-[10px] ${row.is_active ? 'bg-green-50 text-green-700' : 'bg-coffee-100 text-coffee-600'}`}>
                      {row.is_active ? 'فعال' : 'غیرفعال'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-coffee-600">
                    {row.type === 'PERCENT' ? `${row.value}% درصدی` : `${row.value.toLocaleString('fa-IR')} تومان ثابت`} — {row.usage_count} بار استفاده
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => toggle(row)} className="rounded-lg border border-coffee-200 px-3 py-2 text-[11px]">{row.is_active ? 'غیرفعال کن' : 'فعال کن'}</button>
                  <button type="button" onClick={() => editDiscount(row)} className="rounded-lg border border-gold-300 px-3 py-2 text-[11px] text-gold-700">ویرایش</button>
                  <button type="button" onClick={() => remove(row)} className="rounded-lg border border-red-200 px-3 py-2 text-[11px] text-red-600">حذف</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  name,
  type = 'text',
  defaultValue,
  placeholder,
  dir,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number;
  placeholder?: string;
  dir?: 'ltr' | 'rtl';
}) {
  return (
    <label className="text-xs font-bold text-coffee-700">
      {label}
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        dir={dir}
        required={name === 'code' || name === 'value'}
        className="mt-2 w-full rounded-xl border border-coffee-200 bg-white px-3 py-2.5 text-sm"
      />
    </label>
  );
}
