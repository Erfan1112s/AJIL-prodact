'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import type { CmsPage } from '@/lib/cms/content';
import { saveCmsPageAction } from '../actions';

export interface EditableSection {
  sectionKey: string;
  title: string;
  body: string;
  imageUrl: string;
  buttonText: string;
  buttonUrl: string;
  relatedIds: number[];
  displayOrder: number;
  isEnabled: boolean;
}

export default function CmsPageEditor({
  page,
  sections: initialSections,
}: {
  page: CmsPage;
  sections: EditableSection[];
}) {
  const [sections, setSections] = useState(initialSections);
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const bodyRefs = useRef<Array<HTMLTextAreaElement | null>>([]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function updateSection(index: number, patch: Partial<EditableSection>) {
    setSections((current) =>
      current.map((section, i) => (i === index ? { ...section, ...patch } : section))
    );
    setDirty(true);
  }

  function addSection(keyPrefix = 'section') {
    const sectionKey = keyPrefix === 'promo'
      ? `promo_${Date.now().toString(36)}`
      : `section_${Date.now().toString(36)}`;
    setSections((current) => [
      ...current,
      {
        sectionKey,
        title: '',
        body: '',
        imageUrl: '',
        buttonText: '',
        buttonUrl: '',
        relatedIds: [],
        displayOrder: current.length * 10 + 10,
        isEnabled: true,
      },
    ]);
    setDirty(true);
  }

  function removeSection(index: number) {
    if (!confirm('این بخش از صفحه حذف شود؟')) return;
    setSections((current) =>
      current
        .filter((_, i) => i !== index)
        .map((section, i) => ({ ...section, displayOrder: (i + 1) * 10 }))
    );
    setDirty(true);
  }

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const reordered = [...sections];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setSections(reordered.map((section, i) => ({ ...section, displayOrder: (i + 1) * 10 })));
    setDirty(true);
  }

  function insertFormatting(index: number, before: string, after = '') {
    const textarea = bodyRefs.current[index];
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = sectionText(index).slice(start, end) || 'متن';
    const updated =
      sectionText(index).slice(0, start) +
      before +
      selected +
      after +
      sectionText(index).slice(end);
    updateSection(index, { body: updated });
    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + before.length + selected.length + after.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  }

  function sectionText(index: number): string {
    return sections[index]?.body ?? '';
  }

  async function uploadImage(index: number, file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      setError('فقط تصویر معتبر با حجم حداکثر ۵ مگابایت مجاز است');
      return;
    }
    setError('');
    const formData = new FormData();
    formData.set('file', file);
    try {
      const response = await fetch('/api/admin/upload', { method: 'POST', body: formData });
      const result = await response.json() as { ok: boolean; url?: string; error?: string };
      if (!response.ok || !result.ok || !result.url) {
        setError(result.error ?? 'آپلود تصویر انجام نشد');
        return;
      }
      updateSection(index, { imageUrl: result.url });
    } catch {
      setError('ارتباط با سرور برای آپلود تصویر برقرار نشد');
    }
  }

  function save(formData: FormData) {
    setError('');
    setMessage('');
    const status = String(formData.get('status') ?? 'DRAFT');
    startTransition(async () => {
      const result = await saveCmsPageAction(page.slug, formData, sections);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDirty(false);
      setMessage(status === 'PUBLISHED' ? 'محتوا ذخیره و منتشر شد.' : 'پیش‌نویس ذخیره شد.');
    });
  }

  return (
    <form action={save} className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/content" className="text-xs text-gold-700 hover:text-gold-900">مدیریت محتوا ←</Link>
          <h1 className="mt-2 text-xl font-black text-coffee-900">ویرایش {page.title}</h1>
          <p className="mt-1 text-xs text-coffee-500">آخرین تغییر: {new Date(page.updated_at).toLocaleString('fa-IR')}</p>
        </div>
        <Link href={`/admin/content/preview/${page.slug}`} className="rounded-xl border border-coffee-200 bg-white px-4 py-2.5 text-xs font-bold text-coffee-700">پیش‌نمایش</Link>
      </header>

      {message && <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-700">{message}</div>}
      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}

      <section className="grid gap-4 rounded-2xl border border-coffee-200 bg-white p-5 md:grid-cols-2">
        <h2 className="text-sm font-bold text-coffee-900 md:col-span-2">محتوای اصلی</h2>
        <Field label="عنوان صفحه" name="title" defaultValue={page.title} required />
        <label className="text-xs font-bold text-coffee-700">
          وضعیت انتشار
          <select name="status" defaultValue={page.status} onChange={() => setDirty(true)} className="mt-2 w-full rounded-xl border border-coffee-200 bg-white px-3 py-2.5 text-sm">
            <option value="DRAFT">پیش‌نویس (فقط مدیران می‌بینند)</option>
            <option value="PUBLISHED">منتشرشده</option>
          </select>
        </label>
        <label className="text-xs font-bold text-coffee-700 md:col-span-2">
          مقدمه
          <textarea name="introduction" defaultValue={page.introduction ?? ''} rows={3} onChange={() => setDirty(true)} className="mt-2 w-full rounded-xl border border-coffee-200 px-3 py-2.5 text-sm leading-7" />
        </label>
        <label className="flex items-center gap-2 text-xs text-coffee-700">
          <input type="checkbox" name="isEnabled" defaultChecked={page.is_enabled === 1} onChange={() => setDirty(true)} />
          صفحه فعال باشد
        </label>
      </section>

      <section className="space-y-4 rounded-2xl border border-coffee-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-coffee-900">بخش‌های صفحه</h2>
            <p className="mt-1 text-[11px] text-coffee-500">متن به‌صورت امن و بدون اجرای HTML نمایش داده می‌شود.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {page.slug === 'home' && <button type="button" onClick={() => addSection('promo')} className="rounded-xl border border-gold-300 px-3 py-2 text-xs font-bold text-gold-800">+ بنر تبلیغاتی</button>}
            <button type="button" onClick={() => addSection()} className="rounded-xl bg-gold-50 px-3 py-2 text-xs font-bold text-gold-800">+ افزودن بخش</button>
          </div>
        </div>
        {sections.length === 0 && <p className="rounded-xl bg-cream-50 p-4 text-xs text-coffee-500">هنوز بخشی ثبت نشده است.</p>}
        {sections.map((section, index) => (
          <article key={section.sectionKey} className="space-y-3 rounded-xl border border-coffee-100 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-coffee-700">بخش {index + 1}</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => moveSection(index, -1)} className="rounded-lg border border-coffee-200 px-2.5 py-1.5 text-xs" aria-label="انتقال به بالا">↑</button>
                <button type="button" onClick={() => moveSection(index, 1)} className="rounded-lg border border-coffee-200 px-2.5 py-1.5 text-xs" aria-label="انتقال به پایین">↓</button>
                <label className="flex items-center gap-1 text-[11px] text-coffee-600">
                  <input type="checkbox" checked={section.isEnabled} onChange={(e) => updateSection(index, { isEnabled: e.target.checked })} />
                  فعال
                </label>
                <button type="button" onClick={() => removeSection(index)} className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-600">حذف</button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="کلید داخلی (انگلیسی)" defaultValue={section.sectionKey} dir="ltr" onChange={(value) => updateSection(index, { sectionKey: value.toLowerCase().replace(/[^a-z0-9_-]/g, '_') })} />
              <Field label="عنوان بخش" defaultValue={section.title} onChange={(value) => updateSection(index, { title: value })} />
              <label className="text-xs font-bold text-coffee-700 sm:col-span-2">
                متن
                <div className="mt-2 flex flex-wrap gap-1 rounded-t-xl border border-b-0 border-coffee-200 bg-cream-50 p-2">
                  <ToolbarButton onClick={() => insertFormatting(index, '## ', '')}>عنوان</ToolbarButton>
                  <ToolbarButton onClick={() => insertFormatting(index, '**', '**')}>پررنگ</ToolbarButton>
                  <ToolbarButton onClick={() => insertFormatting(index, '*', '*')}>کج</ToolbarButton>
                  <ToolbarButton onClick={() => insertFormatting(index, '- ', '')}>فهرست</ToolbarButton>
                  <ToolbarButton onClick={() => insertFormatting(index, '[', '](https://)')}>لینک</ToolbarButton>
                </div>
                <textarea
                  ref={(element) => { bodyRefs.current[index] = element; }}
                  value={section.body}
                  onChange={(e) => updateSection(index, { body: e.target.value })}
                  rows={5}
                  dir="rtl"
                  className="w-full rounded-b-xl border border-coffee-200 px-3 py-2.5 text-sm leading-7"
                />
                <span className="mt-1 block font-normal text-[10px] text-coffee-500">قالب ساده: ## عنوان، - مورد فهرست، **پررنگ** و [پیوند](https://...)</span>
              </label>
              <Field label="متن دکمه" defaultValue={section.buttonText} onChange={(value) => updateSection(index, { buttonText: value })} />
              <Field label="لینک دکمه" defaultValue={section.buttonUrl} dir="ltr" onChange={(value) => updateSection(index, { buttonUrl: value })} />
              <Field label="شناسه محصولات/دسته‌ها (با کاما)" defaultValue={section.relatedIds.join(',')} dir="ltr" onChange={(value) => updateSection(index, { relatedIds: parseIds(value) })} />
              <label className="text-xs font-bold text-coffee-700">
                تصویر بخش
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={pending} onChange={(e) => void uploadImage(index, e.target.files?.[0])} className="mt-2 block w-full text-xs" />
              </label>
              {section.imageUrl && (
                <div className="flex items-center gap-3 sm:col-span-2">
                  <Image src={section.imageUrl} alt={section.title || 'تصویر بخش'} width={120} height={80} unoptimized className="h-20 w-28 rounded-lg object-cover" />
                  <button type="button" onClick={() => updateSection(index, { imageUrl: '' })} className="text-xs text-red-600">حذف تصویر</button>
                </div>
              )}
            </div>
          </article>
        ))}
      </section>

      <section className="grid gap-4 rounded-2xl border border-coffee-200 bg-white p-5 md:grid-cols-2">
        <h2 className="text-sm font-bold text-coffee-900 md:col-span-2">تنظیمات SEO و اشتراک‌گذاری</h2>
        <Field label="عنوان SEO" name="seoTitle" defaultValue={page.seo_title ?? ''} onChange={() => setDirty(true)} />
        <Field label="نشانی canonical" name="canonicalUrl" defaultValue={page.canonical_url ?? ''} dir="ltr" onChange={() => setDirty(true)} />
        <label className="text-xs font-bold text-coffee-700 md:col-span-2">
          توضیحات SEO (حداکثر ۳۲۰ کاراکتر)
          <textarea name="seoDescription" defaultValue={page.seo_description ?? ''} maxLength={320} rows={2} onChange={() => setDirty(true)} className="mt-2 w-full rounded-xl border border-coffee-200 px-3 py-2.5 text-sm" />
        </label>
        <Field label="تصویر Open Graph" name="ogImageUrl" defaultValue={page.og_image_url ?? ''} dir="ltr" onChange={() => setDirty(true)} />
        <label className="flex items-center gap-2 text-xs text-coffee-700">
          <input type="checkbox" name="robotsIndex" defaultChecked={page.robots_index === 1} onChange={() => setDirty(true)} />
          اجازه ایندکس در موتورهای جست‌وجو
        </label>
      </section>

      <div className="sticky bottom-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-coffee-200 bg-white/95 p-3 shadow-xl backdrop-blur">
        <span className="text-xs text-coffee-500">{dirty ? 'تغییرات ذخیره‌نشده دارید' : 'همه تغییرات ذخیره شده‌اند'}</span>
        <button type="submit" disabled={pending} className="btn-gold rounded-xl px-6 py-3 text-sm font-bold">
          {pending ? 'در حال ذخیره...' : 'ذخیره وضعیت و محتوا'}
        </button>
      </div>
    </form>
  );
}

function ToolbarButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="rounded-lg border border-coffee-200 bg-white px-2.5 py-1.5 text-[10px] font-medium text-coffee-700 hover:border-gold-400">
      {children}
    </button>
  );
}

function Field({
  label,
  name,
  defaultValue,
  dir,
  required,
  onChange,
}: {
  label: string;
  name?: string;
  defaultValue: string;
  dir?: 'ltr';
  required?: boolean;
  onChange?: (value: string) => void;
}) {
  return (
    <label className="text-xs font-bold text-coffee-700">
      {label}
      <input
        name={name}
        defaultValue={defaultValue}
        dir={dir}
        required={required}
        onChange={(event) => onChange?.(event.target.value)}
        className="mt-2 w-full rounded-xl border border-coffee-200 px-3 py-2.5 text-sm"
      />
    </label>
  );
}

function parseIds(value: string): number[] {
  return value
    .split(',')
    .map((item) => Number(item.trim()))
    .filter((item) => Number.isSafeInteger(item) && item > 0);
}
