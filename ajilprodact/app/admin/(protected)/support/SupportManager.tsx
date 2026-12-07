'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  getSupportTicketMessagesAction,
  replySupportTicketAction,
  updateSupportTicketAction,
  type SupportMessage,
} from './actions';

export interface TicketRow {
  id: number;
  ticket_number: string;
  full_name: string;
  phone: string;
  email: string | null;
  subject: string;
  department: string;
  status: string;
  priority: string;
  created_at: string;
  message_count: number;
}

export default function SupportManager({ tickets }: { tickets: TicketRow[] }) {
  const [selectedId, setSelectedId] = useState<number | null>(tickets[0]?.id ?? null);
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const [thread, setThread] = useState<{ ticketId: number; messages: SupportMessage[] } | null>(null);
  const router = useRouter();
  const selected = tickets.find((ticket) => ticket.id === selectedId) ?? null;

  useEffect(() => {
    if (selectedId === null) return;
    getSupportTicketMessagesAction(selectedId).then((result) => {
      if (result.ok) setThread({ ticketId: selectedId, messages: result.messages });
      else setError(result.error);
    });
  }, [selectedId]);

  function sendReply() {
    if (!selected) return;
    setError('');
    startTransition(async () => {
      const result = await replySupportTicketAction(selected.id, reply);
      if (!result.ok) setError(result.error);
      else {
        setReply('');
        const messages = await getSupportTicketMessagesAction(selected.id);
        if (messages.ok) setThread({ ticketId: selected.id, messages: messages.messages });
        router.refresh();
      }
    });
  }

  function update(status: string, priority: string) {
    if (!selected) return;
    startTransition(async () => {
      const result = await updateSupportTicketAction(selected.id, status, priority);
      if (!result.ok) setError(result.error);
      else router.refresh();
    });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <div className="rounded-2xl border border-coffee-200 bg-white">
        <div className="border-b border-coffee-100 p-4">
          <h1 className="font-bold text-coffee-900">تیکت‌های پشتیبانی</h1>
        </div>
        <div className="max-h-[520px] divide-y divide-coffee-100 overflow-y-auto">
          {tickets.length === 0 ? (
            <div className="p-8 text-center text-xs text-coffee-500">تیکت جدیدی وجود ندارد.</div>
          ) : tickets.map((ticket) => (
            <button
              type="button"
              key={ticket.id}
              onClick={() => setSelectedId(ticket.id)}
              className={`w-full p-4 text-right transition-colors ${selectedId === ticket.id ? 'bg-gold-50' : 'hover:bg-cream-50'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-xs text-coffee-900">{ticket.full_name}</strong>
                <span className="rounded-full bg-coffee-100 px-2 py-1 text-[9px] text-coffee-600">{ticket.ticket_number}</span>
              </div>
              <p className="mt-2 line-clamp-1 text-xs text-coffee-600">{ticket.subject}</p>
              <div className="mt-2 text-[10px] text-coffee-400">{ticket.phone} — {ticket.department}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-coffee-200 bg-white p-5">
        {!selected ? (
          <div className="p-10 text-center text-sm text-coffee-500">یک تیکت را انتخاب کنید.</div>
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-coffee-900">{selected.subject}</h2>
              <p className="mt-1 text-xs text-coffee-500">{selected.full_name} — {selected.phone}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-coffee-700">وضعیت
                <select value={selected.status} onChange={(e) => update(e.target.value, selected.priority)} className="mt-2 w-full rounded-xl border border-coffee-200 px-3 py-2.5 text-xs">
                  <option value="OPEN">باز</option>
                  <option value="IN_PROGRESS">در حال پیگیری</option>
                  <option value="WAITING_CUSTOMER">منتظر مشتری</option>
                  <option value="RESOLVED">حل‌شده</option>
                  <option value="CLOSED">بسته‌شده</option>
                </select>
              </label>
              <label className="text-xs text-coffee-700">اولویت
                <select value={selected.priority} onChange={(e) => update(selected.status, e.target.value)} className="mt-2 w-full rounded-xl border border-coffee-200 px-3 py-2.5 text-xs">
                  <option value="LOW">کم</option>
                  <option value="NORMAL">عادی</option>
                  <option value="HIGH">زیاد</option>
                  <option value="URGENT">فوری</option>
                </select>
              </label>
            </div>
            {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>}
            <div className="max-h-72 space-y-3 overflow-y-auto rounded-xl border border-coffee-100 bg-cream-50 p-3">
              {thread?.ticketId === selected.id ? thread.messages.map((item) => (
                <article key={item.id} className={`rounded-lg p-3 text-sm leading-7 ${item.sender_type === 'ADMIN' ? 'bg-gold-50 text-coffee-800' : 'bg-white text-coffee-700'}`}>
                  <div className="mb-1 flex justify-between gap-3 text-[10px] text-coffee-400">
                    <span>{item.sender_type === 'ADMIN' ? 'پشتیبانی' : item.sender_type === 'CUSTOMER' ? 'مشتری' : 'سیستم'}</span>
                    <time>{new Date(item.created_at).toLocaleString('fa-IR')}</time>
                  </div>
                  <p className="whitespace-pre-wrap">{item.message}</p>
                </article>
              )) : <p className="text-xs text-coffee-500">در حال بارگذاری پیام‌ها...</p>}
            </div>
            <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={5} placeholder="پاسخ به مشتری..." className="w-full rounded-xl border border-coffee-200 px-3 py-3 text-sm" />
            <button type="button" onClick={sendReply} disabled={pending || reply.trim().length < 2} className="btn-gold rounded-xl px-5 py-2.5 text-xs">
              ارسال پاسخ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
