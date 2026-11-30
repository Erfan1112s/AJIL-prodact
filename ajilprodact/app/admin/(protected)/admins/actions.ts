'use server';

import { revalidatePath } from 'next/cache';
import { execute, queryRows } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth/session';
import { hashPassword } from '@/lib/auth/password';

export type AdminActionResult =
  | { ok: true }
  | { ok: false; error: string };

async function getSuperAdminId(): Promise<number | null> {
  const id = await getCurrentUserId();
  if (!id) return null;
  const rows = await queryRows<{ id: number }>(
    `SELECT id FROM admin_users
     WHERE id=? AND is_active=1 AND role='SUPER_ADMIN' LIMIT 1`,
    [id]
  );
  return rows[0]?.id ?? null;
}

export async function saveAdminAction(formData: FormData): Promise<AdminActionResult> {
  const currentId = await getSuperAdminId();
  if (!currentId) return { ok: false, error: 'دسترسی غیرمجاز' };

  const id = Number(formData.get('id') ?? 0);
  const username = String(formData.get('username') ?? '').trim();
  const fullName = String(formData.get('fullName') ?? '').trim();
  const role = String(formData.get('role') ?? 'ADMIN');
  const password = String(formData.get('password') ?? '');
  const active = formData.get('isActive') === 'on';

  if (!Number.isSafeInteger(id) || id < 0) {
    return { ok: false, error: 'شناسه مدیر نامعتبر است' };
  }
  if (!/^[a-zA-Z][a-zA-Z0-9_.-]{2,49}$/.test(username)) {
    return { ok: false, error: 'نام کاربری نامعتبر است' };
  }
  if (fullName.length < 3 || fullName.length > 100) {
    return { ok: false, error: 'نام و نام خانوادگی نامعتبر است' };
  }
  if (!['SUPER_ADMIN','ADMIN','EDITOR'].includes(role)) {
    return { ok: false, error: 'نقش نامعتبر است' };
  }
  if (id === 0 && password.length < 8) {
    return { ok: false, error: 'رمز عبور حداقل ۸ کاراکتر باشد' };
  }
  if (password && password.length < 8) {
    return { ok: false, error: 'رمز عبور حداقل ۸ کاراکتر باشد' };
  }

  try {
    if (id > 0) {
      const [existing] = await queryRows<{ role: string; is_active: number }>(
        'SELECT role, is_active FROM admin_users WHERE id=? LIMIT 1',
        [id]
      );
      if (!existing) return { ok: false, error: 'حساب مدیر یافت نشد' };
      if (
        existing.role === 'SUPER_ADMIN' &&
        existing.is_active === 1 &&
        (role !== 'SUPER_ADMIN' || !active)
      ) {
        const [activeOwners] = await queryRows<{ c: number }>(
          `SELECT COUNT(*) AS c FROM admin_users
           WHERE role='SUPER_ADMIN' AND is_active=1`
        );
        if (Number(activeOwners?.c ?? 0) <= 1) {
          return { ok: false, error: 'آخرین مالک فعال سیستم را نمی‌توان غیرفعال یا تنزل رتبه داد' };
        }
      }
      if (password) {
        await execute(
          `UPDATE admin_users SET username=?, full_name=?, role=?, is_active=?, password_hash=? WHERE id=?`,
          [username, fullName, role, active ? 1 : 0, await hashPassword(password), id]
        );
      } else {
        await execute(
          `UPDATE admin_users SET username=?, full_name=?, role=?, is_active=? WHERE id=?`,
          [username, fullName, role, active ? 1 : 0, id]
        );
      }
    } else {
      await execute(
        `INSERT INTO admin_users (username,password_hash,full_name,role,is_active)
         VALUES (?, ?, ?, ?, ?)`,
        [username, await hashPassword(password), fullName, role, active ? 1 : 0]
      );
    }
    revalidatePath('/admin/admins');
    return { ok: true };
  } catch (error) {
    const duplicate =
      typeof error === 'object' && error !== null &&
      'code' in error && error.code === 'ER_DUP_ENTRY';
    return { ok: false, error: duplicate ? 'این نام کاربری قبلاً استفاده شده است' : 'ذخیره کاربر انجام نشد' };
  }
}

export async function toggleAdminAction(id: number, active: boolean): Promise<AdminActionResult> {
  const currentId = await getSuperAdminId();
  if (!currentId) return { ok: false, error: 'دسترسی غیرمجاز' };
  if (id === currentId) return { ok: false, error: 'حساب فعلی را نمی‌توانید غیرفعال کنید' };
  if (!active) {
    const [target] = await queryRows<{ role: string }>(
      'SELECT role FROM admin_users WHERE id=? LIMIT 1',
      [id]
    );
    if (target?.role === 'SUPER_ADMIN') {
      const owners = await queryRows<{ c: number }>(
        `SELECT COUNT(*) AS c FROM admin_users WHERE role='SUPER_ADMIN' AND is_active=1`
      );
      if (Number(owners[0]?.c ?? 0) <= 1) {
        return { ok: false, error: 'آخرین مالک فعال سیستم را نمی‌توان غیرفعال کرد' };
      }
    }
  }

  await execute('UPDATE admin_users SET is_active=? WHERE id=?', [active ? 1 : 0, id]);
  revalidatePath('/admin/admins');
  return { ok: true };
}

export async function deleteAdminAction(id: number): Promise<AdminActionResult> {
  const currentId = await getSuperAdminId();
  if (!currentId) return { ok: false, error: 'دسترسی غیرمجاز' };
  if (id === currentId) return { ok: false, error: 'حساب فعلی قابل حذف نیست' };

  const superAdmins = await queryRows<{ c: number }>(
    `SELECT COUNT(*) AS c FROM admin_users WHERE role='SUPER_ADMIN' AND is_active=1`
  );

  const [target] = await queryRows<{ role: string }>(
    `SELECT role FROM admin_users WHERE id=? LIMIT 1`,
    [id]
  );
  if (target?.role === 'SUPER_ADMIN' && Number(superAdmins[0]?.c ?? 0) <= 1) {
    return { ok: false, error: 'آخرین مالک سیستم قابل حذف نیست' };
  }

  await execute('DELETE FROM admin_users WHERE id=?', [id]);
  revalidatePath('/admin/admins');
  return { ok: true };
}
