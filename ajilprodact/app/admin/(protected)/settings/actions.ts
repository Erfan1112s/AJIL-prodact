'use server';

import { revalidatePath } from 'next/cache';
import { execute, transaction } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth/session';

export type SettingsResult =
  | { ok: true }
  | { ok: false; error: string };

const ALLOWED_KEYS = [
  'store_name',
  'store_phone',
  'store_address',
  'store_email',
  'instagram_url',
  'telegram_url',
  'support_hours',
  'announcement',
] as const;

export async function saveStoreSettingsAction(
  formData: FormData
): Promise<SettingsResult> {
  const adminId = await getCurrentUserId();
  if (!adminId) return { ok: false, error: 'دسترسی غیرمجاز' };

  const entries: Array<[string, string]> = [];
  for (const key of ALLOWED_KEYS) {
    const value = String(formData.get(key) ?? '').trim();
    if (value.length > 500) {
      return { ok: false, error: `مقدار «${key}» بیش از حد طولانی است` };
    }
    entries.push([key, value]);
  }

  await transaction(async (conn) => {
    for (const [key, value] of entries) {
      await conn.query(
        `INSERT INTO store_settings (setting_key, setting_value, updated_by)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value),
         updated_by=VALUES(updated_by)`,
        [key, value, adminId]
      );
    }
  });

  revalidatePath('/admin/settings');
  revalidatePath('/');
  revalidatePath('/contact');
  revalidatePath('/terms');
  return { ok: true };
}
