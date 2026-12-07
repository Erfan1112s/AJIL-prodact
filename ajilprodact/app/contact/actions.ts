'use server';

import { randomBytes } from 'node:crypto';
import { transaction } from '@/lib/db';
import { getCurrentCustomerId } from '@/lib/auth/customer-session';

export type SupportResult =
  | { ok: true; ticketNumber: string }
  | { ok: false; error: string };

export async function submitSupportTicketAction(
  formData: FormData
): Promise<SupportResult> {
  const fullName = String(formData.get('fullName') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const subject = String(formData.get('subject') ?? '').trim();
  const department = String(formData.get('department') ?? 'OTHER');
  const message = String(formData.get('message') ?? '').trim();

  if (fullName.length < 3 || fullName.length > 100) {
    return { ok: false, error: 'نام و نام خانوادگی را به‌درستی وارد کنید' };
  }
  if (!/^09\d{9}$/.test(phone)) {
    return { ok: false, error: 'شماره موبایل نامعتبر است' };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'نشانی ایمیل نامعتبر است' };
  }
  if (subject.length < 3 || subject.length > 150) {
    return { ok: false, error: 'عنوان درخواست باید بین ۳ تا ۱۵۰ کاراکتر باشد' };
  }
  if (message.length < 10 || message.length > 3000) {
    return { ok: false, error: 'متن درخواست باید حداقل ۱۰ و حداکثر 3000 کاراکتر باشد' };
  }
  if (!['SALES','ORDERS','RETURNS','TECHNICAL','OTHER'].includes(department)) {
    return { ok: false, error: 'بخش پشتیبانی نامعتبر است' };
  }

  const customerId = await getCurrentCustomerId();
  const ticketNumber = `AJ-${Date.now().toString().slice(-8)}-${randomBytes(2).toString('hex').toUpperCase()}`;

  try {
    await transaction(async (conn) => {
      const [ticketResult] = await conn.query(
        `INSERT INTO support_tickets
         (ticket_number, customer_id, full_name, phone, email, subject, department, status, priority, last_message_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN', 'NORMAL', CURRENT_TIMESTAMP)`,
        [
          ticketNumber,
          customerId,
          fullName,
          phone,
          email || null,
          subject,
          department,
        ]
      );
      const ticketId = (ticketResult as { insertId: number }).insertId;
      await conn.query(
        `INSERT INTO support_messages
         (ticket_id, sender_type, message) VALUES (?, 'CUSTOMER', ?)`,
        [ticketId, message]
      );
    });
    return { ok: true, ticketNumber };
  } catch (error) {
    console.error('Creating support ticket failed:', error);
    return { ok: false, error: 'ثبت درخواست پشتیبانی با خطا مواجه شد. لطفاً دوباره تلاش کنید' };
  }
}
