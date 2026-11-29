'use client';

import { useState, useTransition } from 'react';
import { deleteAdminAction, saveAdminAction, toggleAdminAction } from './actions';

export interface AdminRow {
  id: number;
  username: string;
  full_name: string | null;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR';
  is_active: number;
  last_login_at: string | null;
}

export default function AdminManager({ admins, currentId }: { admins: AdminRow[]; currentId: number }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminRow | null>(null);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  function submit(formData: FormData) {
    setError('');
    startTransition(async () => {
      const result = await saveAdminAction(formData);
      if (!result.ok) setError(result.error);
      else setOpen(false);
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-coffee-900">مدیریت ادمین‌ها</h1>
          <p className="mt-1 text-xs text-coffee-500">مدیریت حساب و سطح دسترسی تیم فروشگاه</p>
        </div>
        <button type="button" onClick={() => { setEditing(null); setError(''); setOpen(true); }} className="btn-gold rounded-xl px-4 py-2.5 text-xs">+ ادمین جدید</button>
      </div>

      {open && (
        <form action={submit} className="grid gap-3 rounded-2xl border border-gold-200 bg-gold-50/40 p-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={editing?.id ?? 0} />
          <Field label="نام کاربری" name="username" defaultValue={editing?.username} dir="ltr" />
          <Field label="نام و نام خانوادگی" name="fullName" defaultValue={editing?.full_name ?? ''} />
          <label className="text-xs font-bold text-coffee-700">نقش
            <select name="role" defaultValue={editing?.role ?? 'ADMIN'} className="mt-2 w-full rounded-xl border border-coffee-200 bg-white px-3 py-2.5 text-sm">
              <option value="SUPER_ADMIN">مالک سیستم</option>
              <option value="ADMIN">مدیر فروشگاه</option>
              <option value="EDITOR">ویرایشگر محتوا</option>
            </select>
          </label>
          <Field label={editing ? 'رمز عبور جدید (اختیاری)' : 'رمز عبور'} name="password" type="password" dir="ltr" />
          <label className="flex items-center gap-2 text-xs font-bold text-coffee-700">
            <input type="checkbox" name="isActive" defaultChecked={editing ? editing.is_active === 1 : true} />
            حساب فعال
          </label>
          {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700 sm:col-span-2">{error}</div>}
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={pending} className="btn-gold rounded-xl px-5 py-2.5 text-xs">{pending ? 'در حال ذخیره...' : 'ذخیره'}</button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-coffee-200 px-5 py-2.5 text-xs">انصراف</button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-coffee-200 bg-white">
        {admins.map((admin) => (
          <div key={admin.id} className="grid gap-3 border-b border-coffee-100 p-4 last:border-0 sm:grid-cols-[1fr_auto]">
            <div>
              <div className="flex items-center gap-2">
                <strong className="text-sm text-coffee-900">{admin.full_name || admin.username}</strong>
                <span className="rounded-full bg-coffee-100 px-2 py-1 text-[9px] text-coffee-600">{roleLabel(admin.role)}</span>
                {!admin.is_active && <span className="rounded-full bg-red-50 px-2 py-1 text-[9px] text-red-600">غیرفعال</span>}
              </div>
              <p className="mt-1 text-xs text-coffee-500" dir="ltr">{admin.username}</p>
            </div>
            <div className="flex items-center gap-2">
              {admin.id !== currentId && (
                <button type="button" onClick={() => startTransition(async () => { await toggleAdminAction(admin.id, admin.is_active !== 1); })} className="rounded-lg border border-coffee-200 px-3 py-2 text-[11px]">
                  {admin.is_active ? 'غیرفعال کن' : 'فعال کن'}
                </button>
              )}
              <button type="button" onClick={() => { setEditing(admin); setError(''); setOpen(true); }} className="rounded-lg border border-gold-300 px-3 py-2 text-[11px] text-gold-700">ویرایش</button>
              {admin.id !== currentId && (
                <button type="button" onClick={() => { if (confirm('این کاربر حذف شود؟')) startTransition(async () => { await deleteAdminAction(admin.id); }); }} className="rounded-lg border border-red-200 px-3 py-2 text-[11px] text-red-600">حذف</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function roleLabel(role: AdminRow['role']) {
  if (role === 'SUPER_ADMIN') return 'مالک';
  if (role === 'ADMIN') return 'مدیر';
  return 'ویرایشگر';
}

function Field({ label, name, type = 'text', defaultValue, dir }: { label: string; name: string; type?: string; defaultValue?: string; dir?: 'ltr' }) {
  return (
    <label className="text-xs font-bold text-coffee-700">
      {label}
      <input name={name} type={type} defaultValue={defaultValue} dir={dir} required={name !== 'password'} className="mt-2 w-full rounded-xl border border-coffee-200 bg-white px-3 py-2.5 text-sm" />
    </label>
  );
}
