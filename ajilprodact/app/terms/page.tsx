import type { Metadata } from 'next';
import Link from 'next/link';
import Container from '@/components/Container';

export const metadata: Metadata = {
  title: 'قوانین و شرایط استفاده',
  description: 'شرایط خرید، ارسال، پرداخت و مرجوعی در فروشگاه آجیل و خشکبار.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-cream-50">
      <section className="border-b border-coffee-200 bg-cream-100">
        <Container className="py-10">
          <h1 className="text-3xl font-bold text-coffee-900">قوانین و شرایط استفاده</h1>
          <p className="mt-3 text-sm text-coffee-600">آخرین به‌روزرسانی: ۱۴۰۴</p>
        </Container>
      </section>
      <Container className="py-10">
        <article className="max-w-3xl space-y-7 text-sm leading-8 text-coffee-700">
          <Policy title="ثبت و تأیید سفارش">
            سفارش پس از انتخاب محصول، تأیید اطلاعات و پرداخت موفق ثبت نهایی می‌شود. قیمت‌ها و موجودی تا پایان فرآیند پرداخت قابل تغییر هستند.
          </Policy>
          <Policy title="قیمت، موجودی و وزن">
            تمامی قیمت‌ها به تومان و به‌روز هستند. وزن انتخاب‌شده در سفارش هنگام بسته‌بندی کنترل و تفاوت وزن مجاز مطابق قوانین فروشگاه اعمال می‌شود.
          </Policy>
          <Policy title="ارسال و تحویل">
            زمان تحویل پس از تأیید سفارش اعلام می‌شود. هزینه ارسال مطابق روش انتخاب‌شده محاسبه و پیش از پرداخت به‌طور شفاف نمایش داده می‌شود.
          </Policy>
          <Policy title="بازگشت و مرجوعی مواد غذایی">
            بسته‌بندی سالم مواد غذایی پس از تحویل، طبق قوانین مصرف‌کننده و بهداشتی قابل مرجوعی است؛ خرابی ناشی از نگهداری یا باز شدن بسته‌ها توسط مشتری مشمول ضمانت نیست.
          </Policy>
          <Policy title="کدهای تخفیف">
            هر کد تخفیف برای مدت، سقف استفاده و حداقل مبلغ مشخص معتبر است. تخفیف قابل انتقال، نقدکردن یا استفاده همزمان با محدودیت‌های اعلام‌شده نیست.
          </Policy>
          <Policy title="حریم خصوصی">
            اطلاعات برای پردازش سفارش، ارسال، پشتیبانی و بهبود تجربه خرید استفاده می‌شود. جزئیات بیشتر در <Link href="/privacy" className="font-bold text-gold-700">سیاست حریم خصوصی</Link> آمده است.
          </Policy>
        </article>
      </Container>
    </main>
  );
}

function Policy({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-coffee-200 bg-white p-5 sm:p-6">
      <h2 className="mb-2 text-lg font-bold text-coffee-900">{title}</h2>
      <p>{children}</p>
    </section>
  );
}
