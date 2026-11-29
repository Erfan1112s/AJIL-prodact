'use server';

import { revalidatePath } from 'next/cache';
import { execute, queryRows, transaction } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth/session';

export type SupportAdminResult =
  | { ok: true }
  | { ok: false; error: string };

export async function replySupportTicketAction(
  ticketId: number,
  message: string
): Promise<SupportAdminResult> {
  const adminId = await getCurrentUserId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };
  const cleanMessage = message.trim();
  if (cleanMessage.length < 2 || cleanMessage.length > 3000) {
    return { ok: false, error: 'متن پاسخ نامعتبر است' };
  }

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
  const adminId = await getCurrentUserId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };
  if (!['OPEN','IN_PROGRESS','WAITING_CUSTOMER','RESOLVED','CLOSED'].includes(status)) {
    return { ok: false, error: 'وضعیت نامعتبر است' };
  }
  if (!['LOW','NORMAL','HIGH','URGENT'].includes(priority)) {
    return { ok: false, error: 'اولویت نامعتبر است' };
  }

  await execute(
    `UPDATE support_tickets SET status=?, priority=?,
     assigned_admin_id=COALESCE(assigned_admin_id, ?) WHERE id=?`,
    [status, priority, adminId, ticketId]
  );
  revalidatePath('/admin/support');
  return { ok: true };
}
