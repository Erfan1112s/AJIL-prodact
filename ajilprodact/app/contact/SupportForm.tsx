'use client';

import { useRef, useState, useTransition } from 'react';
import { submitSupportTicketAction } from './actions';

export default function SupportForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [ticketNumber, setTicketNumber] = useState('');

  function submit(formData: FormData) {
    setError('');
    setTicketNumber('');
    startTransition(async () => {
      const result = await submitSupportTicketAction(formData);
      if (result.ok) {
        setTicketNumber(result.ticketNumber);
        formRef.current?.reset();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <form ref={formRef} action={submit} className="mt-6 space-y-3">
      {ticketNumber && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-800">
          درخواست شما ثبت شد. شماره پیگیری: <strong dir="ltr" className="fa-num">{ticketNumber}</strong>
        </div>
      )}
      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="fullName" required placeholder="نام و نام خانوادگی" className="rounded-xl border border-coffee-200 px-3 py-3 text-sm" />
        <input name="phone" required inputMode="numeric" dir="ltr" placeholder="شماره موبایل" className="rounded-xl border border-coffee-200 px-3 py-3 text-sm" />
        <input name="email" type="email" placeholder="ایمیل (اختیاری)" dir="ltr" className="rounded-xl border border-coffee-200 px-3 py-3 text-sm" />
        <select name="department" className="rounded-xl border border-coffee-200 px-3 py-3 text-sm">
          <option value="ORDERS">پیگیری سفارش</option>
          <option value="RETURNS">مرجوعی و تعویض</option>
          <option value="SALES">مشاوره خرید</option>
          <option value="TECHNICAL">مشکل سایت</option>
          <option value="OTHER">سایر موضوعات</option>
        </select>
      </div>
      <input name="subject" required placeholder="عنوان درخواست" className="w-full rounded-xl border border-coffee-200 px-3 py-3 text-sm" />
      <textarea name="message" required rows={5} placeholder="شرح درخواست..." className="w-full resize-y rounded-xl border border-coffee-200 px-3 py-3 text-sm" />
      <button type="submit" disabled={pending} className="btn-gold w-full rounded-xl px-5 py-3 text-sm">
        {pending ? 'در حال ثبت...' : 'ثبت درخواست پشتیبانی'}
      </button>
    </form>
  );
}
