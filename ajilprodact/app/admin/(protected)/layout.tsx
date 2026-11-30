// app/admin/(protected)/layout.tsx
// لایوت صفحات محافظت‌شده پنل ادمین
// چک auth + سایدبار + هدر

import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { queryRows } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth/session';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminHeader from '@/components/admin/AdminHeader';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

interface AdminUserRow {
  id: number;
  username: string;
  full_name: string | null;
  is_active: number;
}

export default async function AdminProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const adminId = await getCurrentUserId();

  if (!adminId) {
    redirect('/admin/login');
  }

  const admins = await queryRows<AdminUserRow>(
    `SELECT id, username, full_name, is_active
     FROM admin_users
     WHERE id = ? AND is_active = 1
     LIMIT 1`,
    [adminId]
  );

  const admin = admins[0];

  if (!admin) {
    redirect('/admin/login');
  }

  return (
    <div className="min-h-screen bg-cream-50">
      <AdminSidebar />

      <div className="lg:mr-64">
        <AdminHeader
          admin={{
            fullName: admin.full_name,
            username: admin.username,
          }}
        />
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}