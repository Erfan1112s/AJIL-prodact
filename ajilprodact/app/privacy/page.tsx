import type { Metadata } from 'next';
import Container from '@/components/Container';

export const metadata: Metadata = {
  title: 'حریم خصوصی',
  description: 'شیوه جمع‌آوری، استفاده و محافظت از اطلاعات کاربران در فروشگاه آجیل و خشکبار.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-cream-50">
      <section className="border-b border-coffee-200 bg-cream-100">
        <Container className="py-10">
          <h1 className="text-3xl font-bold text-coffee-900">سیاست حریم خصوصی</h1>
          <p className="mt-3 text-sm text-coffee-600">آخرین به‌روزرسانی: ۱۴۰۴</p>
        </Container>
      </section>
      <Container className="py-10">
        <article className="max-w-3xl space-y-5 text-sm leading-8 text-coffee-700">
          <section className="rounded-2xl border border-coffee-200 bg-white p-6">
            <h2 className="mb-2 text-lg font-bold text-coffee-900">اطلاعات جمع‌آوری‌شده</h2>
            <p>برای ثبت سفارش ممکن است نام، شماره موبایل، نشانی، ایمیل، اطلاعات پرداخت و شناسه فروشگاه جمع‌آوری شود.</p>
          </section>
          <section className="rounded-2xl border border-coffee-200 bg-white p-6">
            <h2 className="mb-2 text-lg font-bold text-coffee-900">کاربرد اطلاعات</h2>
            <p>اطلاعات صرفاً برای تأیید هویت، پردازش پرداخت، ارسال سفارش، پشتیبانی، حسابداری و بهبود کیفیت خدمات استفاده می‌شود.</p>
          </section>
          <section className="rounded-2xl border border-coffee-200 bg-white p-6">
            <h2 className="mb-2 text-lg font-bold text-coffee-900">نگهداری و اشتراک‌گذاری</h2>
            <p>اطلاعات به تأمین‌کنندگان پرداخت یا ارسال برای انجام خدمات موردنیاز ارائه می‌شود و فروش یا اجاره داده‌های شخصی انجام نمی‌گیرد.</p>
          </section>
          <section className="rounded-2xl border border-coffee-200 bg-white p-6">
            <h2 className="mb-2 text-lg font-bold text-coffee-900">حقوق کاربر</h2>
            <p>کاربر می‌تواند درخواست مشاهده، اصلاح یا حذف اطلاعات حساب خود را با پشتیبانی مطرح کند، مگر داده‌هایی که نگهداری آن‌ها طبق قانون الزامی باشد.</p>
          </section>
        </article>
      </Container>
    </main>
  );
}
