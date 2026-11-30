'use client';

import { useState, useTransition } from 'react';
import type { BusinessInfo } from '@/lib/cms/content';
import { saveBusinessInfoAction } from '../actions';

export default function BusinessInfoEditor({ info }: { info: BusinessInfo }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function submit(formData: FormData) {
    setMessage('');
    setError('');
    startTransition(async () => {
      const result = await saveBusinessInfoAction(formData);
      if (result.ok) setMessage('اطلاعات کسب‌وکار ذخیره شد.');
      else setError(result.error);
    });
  }

  return (
    <form action={submit} className="space-y-5">
      <div>
        <h1 className="text-xl font-black text-coffee-900">اطلاعات کسب‌وکار</h1>
        <p className="mt-1 text-xs leading-6 text-coffee-500">اطلاعات را دقیقاً مطابق مدارک رسمی ثبت کنید. این سامانه نشان یا مجوز تأییدشده ایجاد نمی‌کند.</p>
      </div>
      {message && <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-700">{message}</div>}
      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}
      <div className="grid gap-4 rounded-2xl border border-coffee-200 bg-white p-5 md:grid-cols-2">
        <Field name="business_name" label="نام برند / کسب‌وکار" value={info.business_name} />
        <Field name="legal_owner_name" label="نام مالک یا شخصیت حقوقی" value={info.legal_owner_name} />
        <Field name="business_phone" label="تلفن ثابت" value={info.business_phone} dir="ltr" />
        <Field name="mobile_number" label="تلفن همراه پشتیبانی" value={info.mobile_number} dir="ltr" />
        <Field name="business_email" label="ایمیل" value={info.business_email} dir="ltr" />
        <Field name="postal_code" label="کد پستی (۱۰ رقم)" value={info.postal_code} dir="ltr" />
        <Textarea name="business_address" label="نشانی کامل" value={info.business_address} />
        <Textarea name="business_description" label="معرفی کسب‌وکار" value={info.business_description} />
        <Field name="support_hours" label="ساعات پاسخگویی" value={info.support_hours} />
        <Field name="instagram_url" label="اینستاگرام" value={info.instagram_url} dir="ltr" />
        <Field name="telegram_url" label="تلگرام" value={info.telegram_url} dir="ltr" />
        <Field name="whatsapp_url" label="واتس‌اپ" value={info.whatsapp_url} dir="ltr" />
        <Field name="google_maps_url" label="لینک نقشه" value={info.google_maps_url} dir="ltr" />
        <div className="md:col-span-2">
          <button type="submit" disabled={pending} className="btn-gold rounded-xl px-6 py-3 text-sm font-bold">
            {pending ? 'در حال ذخیره...' : 'ذخیره اطلاعات'}
          </button>
        </div>
      </div>
    </form>
  );
}

function Field({ name, label, value, dir }: { name: string; label: string; value: string; dir?: 'ltr' }) {
  return (
    <label className="text-xs font-bold text-coffee-700">
      {label}
      <input name={name} defaultValue={value} dir={dir} className="mt-2 w-full rounded-xl border border-coffee-200 px-3 py-2.5 text-sm" />
    </label>
  );
}

function Textarea({ name, label, value }: { name: string; label: string; value: string }) {
  return (
    <label className="text-xs font-bold text-coffee-700">
      {label}
      <textarea name={name} defaultValue={value} rows={3} className="mt-2 w-full rounded-xl border border-coffee-200 px-3 py-2.5 text-sm leading-7" />
    </label>
  );
}
