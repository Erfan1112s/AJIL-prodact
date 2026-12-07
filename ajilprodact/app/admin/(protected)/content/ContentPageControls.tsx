'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { setCmsPageEnabledAction } from './actions';

export default function ContentPageControls({
  slug,
  enabled,
}: {
  slug: string;
  enabled: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  function toggle() {
    setError('');
    startTransition(async () => {
      const result = await setCmsPageEnabledAction(slug, !enabled);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className="rounded-lg border border-coffee-200 px-3 py-2 text-xs text-coffee-700 disabled:opacity-50"
      >
        {pending ? 'در حال ذخیره...' : enabled ? 'غیرفعال‌کردن صفحه' : 'فعال‌کردن صفحه'}
      </button>
      {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
