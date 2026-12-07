// app/admin/settings/page.tsx
// تنظیمات فروشگاه

import type { Metadata } from 'next';
import { isMissingTableError, queryRows } from '@/lib/db';
import SettingsManager, { type SettingsMap } from './SettingsManager';

export const metadata: Metadata = {
  title: 'تنظیمات',
  robots: { index: false, follow: false },
};

export default async function SettingsPage() {
  const settings: Record<string, string> = {};
  try {
    const rows = await queryRows<{ setting_key: string; setting_value: string | null }>(
      'SELECT setting_key, setting_value FROM store_settings'
    );
    for (const row of rows) settings[row.setting_key] = row.setting_value ?? '';
  } catch (error) {
    if (!isMissingTableError(error)) throw error;
  }
  return <SettingsManager settings={settings} />;
}