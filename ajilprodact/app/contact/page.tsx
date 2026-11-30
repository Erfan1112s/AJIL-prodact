import type { Metadata } from 'next';
import Link from 'next/link';
import Container from '@/components/Container';
import { ArrowLeftIcon, MapPinIcon, PhoneIcon, TruckIcon } from '@/components/icons';
import SupportForm from './SupportForm';
import CmsRouteContent from '@/components/CmsRouteContent';
import { getBusinessInfo, getCmsPublicState } from '@/lib/cms/content';
import { getCmsMetadata } from '@/lib/cms/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    return getCmsMetadata('contact', 'تماس با ما');
}

export default async function ContactPage() {
    const [cms, business] = await Promise.all([
        getCmsPublicState('contact'),
        getBusinessInfo(),
    ]);
    if (cms.state !== 'missing') {
        return (
            <>
                <CmsRouteContent slug="contact" fallbackTitle="تماس با ما" />
                {(business.business_phone || business.mobile_number || business.business_email || business.business_address || business.support_hours || business.telegram_url || business.instagram_url || business.whatsapp_url || business.google_maps_url) && (
                    <section className="pb-12">
                        <Container className="grid gap-4 sm:grid-cols-2">
                            {business.business_phone && <ContactItem title="تلفن ثابت" value={business.business_phone} href={`tel:${business.business_phone}`} />}
                            {business.mobile_number && <ContactItem title="تلفن همراه" value={business.mobile_number} href={`tel:${business.mobile_number}`} />}
                            {business.business_email && <ContactItem title="ایمیل" value={business.business_email} href={`mailto:${business.business_email}`} />}
                            {business.business_address && <ContactItem title="نشانی" value={business.business_address} />}
                            {business.postal_code && <ContactItem title="کد پستی" value={business.postal_code} />}
                            {business.support_hours && <ContactItem title="ساعات پاسخگویی" value={business.support_hours} />}
                            {business.google_maps_url && <ContactItem title="موقعیت روی نقشه" value="مشاهده نقشه" href={business.google_maps_url} />}
                            {business.telegram_url && <ContactItem title="تلگرام" value="ارتباط در تلگرام" href={business.telegram_url} />}
                            {business.instagram_url && <ContactItem title="اینستاگرام" value="مشاهده صفحه" href={business.instagram_url} />}
                            {business.whatsapp_url && <ContactItem title="واتس‌اپ" value="پیام در واتس‌اپ" href={business.whatsapp_url} />}
                        </Container>
                    </section>
                )}
                <section className="pb-14">
                    <Container>
                        <div className="rounded-3xl border border-coffee-200 bg-white p-6 sm:p-8">
                            <h2 className="text-xl font-bold text-coffee-900">ارسال درخواست پشتیبانی</h2>
                            <SupportForm />
                        </div>
                    </Container>
                </section>
            </>
        );
    }

    function ContactItem({
        title,
        value,
        href,
    }: {
        title: string;
        value: string;
        href?: string;
    }) {
        return (
            <div className="rounded-2xl border border-coffee-200 bg-white p-5">
                <div className="text-xs text-coffee-500">{title}</div>
                {href ? (
                    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel={href.startsWith('http') ? 'noopener noreferrer' : undefined} className="mt-2 inline-block text-sm font-bold text-gold-800">
                        {value}
                    </a>
                ) : (
                    <div className="mt-2 whitespace-pre-line text-sm font-bold leading-7 text-coffee-900">
                        {value}
                    </div>
                )}
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-cream-50">
            <div className="bg-cream-100 border-b border-coffee-200">
                <Container className="py-3 text-sm text-coffee-600">
                    <Link href="/" className="hover:text-gold-700 transition-colors">
                        خانه
                    </Link>
                    <span className="mx-2 text-coffee-400">/</span>
                    <span className="text-coffee-900">تماس با ما</span>
                </Container>
            </div>

            <section className="py-12 sm:py-16">
                <Container className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
                    <div className="rounded-3xl border border-coffee-200 bg-white p-6 sm:p-8 shadow-sm">
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gold-50 border border-gold-200 text-gold-700 text-xs font-medium mb-4">
                            <PhoneIcon className="w-3.5 h-3.5" />
                            تماس سریع
                        </div>
                        <h1 className="text-3xl sm:text-4xl font-bold text-coffee-900 mb-4">
                            آماده‌ی پاسخ‌گویی به سوالات شما هستیم
                        </h1>
                        <p className="text-base leading-8 text-coffee-600 max-w-xl">
                            برای پیگیری سفارش، مشاوره خرید یا گزارش مشکل، درخواست خود را ثبت کنید یا از اطلاعات تماس ثبت‌شده کسب‌وکار استفاده کنید.
                        </p>
                        <SupportForm />

                        <div className="mt-8 space-y-5 text-coffee-700">
                            {business.business_phone && <div className="flex items-start gap-3">
                                <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-700 border border-gold-200">
                                    <PhoneIcon className="w-4 h-4" />
                                </div>
                                <div>
                                    <p className="text-sm text-coffee-500">تلفن</p>
                                    <a href={`tel:${business.business_phone}`} className="text-lg font-semibold fa-num hover:text-gold-700 transition-colors">
                                        {business.business_phone}
                                    </a>
                                </div>
                            </div>}

                            {business.business_address && <div className="flex items-start gap-3">
                                <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-700 border border-gold-200">
                                    <MapPinIcon className="w-4 h-4" />
                                </div>
                                <div>
                                    <p className="text-sm text-coffee-500">آدرس</p>
                                    <p className="text-lg font-semibold text-coffee-900">
                                        {business.business_address}
                                    </p>
                                </div>
                            </div>}

                            {(business.support_hours || business.business_email || business.mobile_number) && <div className="flex items-start gap-3">
                                <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-700 border border-gold-200">
                                    <TruckIcon className="w-4 h-4" />
                                </div>
                                <div>
                                    <p className="text-sm text-coffee-500">پاسخگویی</p>
                                    {business.support_hours && <p className="text-lg font-semibold text-coffee-900">{business.support_hours}</p>}
                                    {business.mobile_number && <a href={`tel:${business.mobile_number}`} className="block text-sm text-gold-800">{business.mobile_number}</a>}
                                    {business.business_email && <a href={`mailto:${business.business_email}`} className="block text-sm text-gold-800">{business.business_email}</a>}
                                </div>
                            </div>}
                        </div>
                    </div>

                    <div className="rounded-3xl bg-gradient-to-br from-coffee-800 to-coffee-900 p-6 text-cream-100 shadow-sm">
                        <h2 className="text-2xl font-bold mb-4">سفارش سریع</h2>
                        <p className="text-coffee-200 leading-7">
                            برای خرید سریع، محصولات را از صفحه اصلی و دسته‌بندی‌ها انتخاب کنید
                            و در کوتاه‌ترین زمان سفارش خود را ثبت نمایید.
                        </p>
                        <Link
                            href="/products"
                            className="mt-6 inline-flex items-center gap-2 btn-gold px-5 py-3 rounded-xl"
                        >
                            مشاهده محصولات
                            <ArrowLeftIcon className="w-4 h-4" />
                        </Link>
                    </div>
                </Container>
            </section>
        </main>
    );
}
