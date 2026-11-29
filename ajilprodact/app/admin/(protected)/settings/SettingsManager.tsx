'use client';

import { useState, useTransition } from 'react';
import { saveStoreSettingsAction } from './actions';

export interface SettingsMap {
  [key: string]: string;
}

export default function SettingsManager({ settings }: { settings: SettingsMap }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function submit(formData: FormData) {
    setMessage('');
    setError('');
    startTransition(async () => {
      const result = await saveStoreSettingsAction(formData);
      if (!result.ok) setError(result.error);
      else setMessage('تنظیمات با موفقیت ذخیره شد');
    });
  }

  return (
    <form action={submit} className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-coffee-900">تنظیمات فروشگاه</h1>
        <p className="mt-1 text-xs text-coffee-500">اطلاعات عمومی و کانال‌های ارتباطی سایت</p>
      </div>
      {message && <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-700">{message}</div>}
      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}
      <div className="grid gap-4 rounded-2xl border border-coffee-200 bg-white p-5 sm:grid-cols-2">
        <Field label="نام فروشگاه" name="store_name" value={settings.store_name} />
        <Field label="تلفن پشتیبانی" name="store_phone" value={settings.store_phone} dir="ltr" />
        <Field label="ایمیل" name="store_email" value={settings.store_email} dir="ltr" />
        <Field label="ساعات پاسخگویی" name="support_hours" value={settings.support_hours} />
        <Field label="آدرس اینستاگرام" name="instagram_url" value={settings.instagram_url} dir="ltr" />
        <Field label="آدرس تلگرام" name="telegram_url" value={settings.telegram_url} dir="ltr" />
        <div className="sm:col-span-2">
          <label className="text-xs font-bold text-coffee-700">آدرس فروشگاه
            <textarea name="store_address" defaultValue={settings.store_address} rows={3} className="mt-2 w-full rounded-xl border border-coffee-200 px-3 py-2.5 text-sm" />
          </label>
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs font-bold text-coffee-700">اعلان عمومی سایت
            <textarea name="announcement" defaultValue={settings.announcement} rows={2} placeholder="مثلاً ارسال امروز برای تهران" className="mt-2 w-full rounded-xl border border-coffee-200 px-3 py-2.5 text-sm" />
          </label>
        </div>
        <div className="sm:col-span-2">
          <button type="submit" disabled={pending} className="btn-gold rounded-xl px-6 py-3 text-sm">{pending ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</button>
        </div>
      </div>
    </form>
  );
}

function Field({ label, name, value, dir }: { label: string; name: string; value?: string; dir?: 'ltr' }) {
  return (
    <label className="text-xs font-bold text-coffee-700">
      {label}
      <input name={name} defaultValue={value} dir={dir} className="mt-2 w-full rounded-xl border border-coffee-200 px-3 py-2.5 text-sm" />
    </label>
  );
}
