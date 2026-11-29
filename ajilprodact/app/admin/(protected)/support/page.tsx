import type { Metadata } from 'next';
import { isMissingTableError, queryRows } from '@/lib/db';
import SupportManager, { type TicketRow } from './SupportManager';

export const metadata: Metadata = {
  title: 'پشتیبانی',
  robots: { index: false, follow: false },
};

export default async function SupportPage() {
  let tickets: TicketRow[] = [];
  try {
    tickets = await queryRows<TicketRow>(
      `SELECT t.*, (SELECT COUNT(*) FROM support_messages m WHERE m.ticket_id=t.id) AS message_count
       FROM support_tickets t
       ORDER BY
         CASE t.status WHEN 'OPEN' THEN 1 WHEN 'IN_PROGRESS' THEN 2 WHEN 'WAITING_CUSTOMER' THEN 3 ELSE 4 END,
         t.created_at DESC`
    );
  } catch (error) {
    if (!isMissingTableError(error)) throw error;
  }

  return <SupportManager tickets={tickets} />;
}
