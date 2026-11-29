import type { Metadata } from 'next';
import { getCurrentUserId } from '@/lib/auth/session';
import { queryRows } from '@/lib/db';
import AdminManager, { type AdminRow } from './AdminManager';

export const metadata: Metadata = {
  title: 'مدیریت ادمین‌ها',
  robots: { index: false, follow: false },
};

export default async function AdminsPage() {
  const currentId = await getCurrentUserId();
  const admins = await queryRows<AdminRow>(
    `SELECT id, username, full_name, role, is_active, last_login_at
     FROM admin_users ORDER BY role='SUPER_ADMIN' DESC, created_at DESC`
  );
  return <AdminManager admins={admins} currentId={currentId ?? 0} />;
}
