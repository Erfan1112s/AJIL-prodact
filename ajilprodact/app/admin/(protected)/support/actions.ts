'use server';

import { revalidatePath } from 'next/cache';
import { execute, queryRows, transaction } from '@/lib/db';
import { getActiveAdminId } from '@/lib/auth/admin';

export type SupportAdminResult =
  | { ok: true }
  | { ok: false; error: string };

export interface SupportMessage {
  id: number;
  sender_type: 'CUSTOMER' | 'ADMIN' | 'SYSTEM';
  message: string;
  created_at: string;
}

export async function getSupportTicketMessagesAction(
  ticketId: number
): Promise<
  | { ok: true; messages: SupportMessage[] }
  | { ok: false; error: string }
> {
  const adminId = await getActiveAdminId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };
  if (!Number.isSafeInteger(ticketId) || ticketId <= 0) {
    return { ok: false, error: 'شناسه درخواست نامعتبر است' };
  }
  const [ticket] = await queryRows<{ id: number }>(
    'SELECT id FROM support_tickets WHERE id=? LIMIT 1',
    [ticketId]
  );
  if (!ticket) return { ok: false, error: 'درخواست پشتیبانی پیدا نشد' };
  const messages = await queryRows<SupportMessage>(
    `SELECT id, sender_type, message, created_at
     FROM support_messages WHERE ticket_id=? ORDER BY created_at, id`,
    [ticketId]
  );
  return { ok: true, messages };
}

export async function replySupportTicketAction(
  ticketId: number,
  message: string
): Promise<SupportAdminResult> {
  const adminId = await getActiveAdminId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };
  if (!Number.isSafeInteger(ticketId) || ticketId <= 0 || typeof message !== 'string') {
    return { ok: false, error: 'درخواست نامعتبر است' };
  }
  const cleanMessage = message.trim();
  if (cleanMessage.length < 2 || cleanMessage.length > 3000) {
    return { ok: false, error: 'متن پاسخ نامعتبر است' };
  }
  const [ticket] = await queryRows<{ id: number }>(
    'SELECT id FROM support_tickets WHERE id=? LIMIT 1',
    [ticketId]
  );
  if (!ticket) return { ok: false, error: 'درخواست پشتیبانی پیدا نشد' };

  await transaction(async (conn) => {
    await conn.query(
      `INSERT INTO support_messages
       (ticket_id, sender_type, sender_admin_id, message)
       VALUES (?, 'ADMIN', ?, ?)`,
      [ticketId, adminId, cleanMessage]
    );
    await conn.query(
      `UPDATE support_tickets SET status='WAITING_CUSTOMER',
       assigned_admin_id=COALESCE(assigned_admin_id, ?),
       last_message_at=CURRENT_TIMESTAMP WHERE id=?`,
      [adminId, ticketId]
    );
  });
  revalidatePath('/admin/support');
  return { ok: true };
}

export async function updateSupportTicketAction(
  ticketId: number,
  status: string,
  priority: string
): Promise<SupportAdminResult> {
  const adminId = await getActiveAdminId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };
  if (!Number.isSafeInteger(ticketId) || ticketId <= 0) {
    return { ok: false, error: 'شناسه درخواست نامعتبر است' };
  }
  if (typeof status !== 'string' || !['OPEN','IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED'].includes(status)) {
    return { ok: false, error: 'وضعیت نامعتبر است' };
  }
  if (typeof priority !== 'string' || !['LOW','NORMAL','HIGH','URGENT'].includes(priority)) {
    return { ok: false, error: 'اولویت نامعتبر است' };
  }
  const [ticket] = await queryRows<{ id: number }>(
    'SELECT id FROM support_tickets WHERE id=? LIMIT 1',
    [ticketId]
  );
  if (!ticket) return { ok: false, error: 'درخواست پشتیبانی پیدا نشد' };

  await execute(
    `UPDATE support_tickets SET status=?, priority=?,
     assigned_admin_id=COALESCE(assigned_admin_id, ?) WHERE id=?`,
    [status, priority, adminId, ticketId]
  );
  revalidatePath('/admin/support');
  return { ok: true };
}
