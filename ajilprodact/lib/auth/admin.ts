import { getCurrentUserId } from '@/lib/auth/session';
import { queryRows } from '@/lib/db';

export async function getActiveAdminId(): Promise<number | null> {
  const id = await getCurrentUserId();
  if (!id) return null;
  const admins = await queryRows<{ id: number }>(
    'SELECT id FROM admin_users WHERE id=? AND is_active=1 LIMIT 1',
    [id]
  );
  return admins[0]?.id ?? null;
}

export async function getSuperAdminId(): Promise<number | null> {
  const id = await getActiveAdminId();
  if (!id) return null;
  const admins = await queryRows<{ id: number }>(
    `SELECT id FROM admin_users
     WHERE id=? AND role='SUPER_ADMIN' AND is_active=1 LIMIT 1`,
    [id]
  );
  return admins[0]?.id ?? null;
}
