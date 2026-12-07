import type { Metadata } from 'next';
import Container from '@/components/Container';
import { MapPinIcon, PhoneIcon } from '@/components/icons';
import SupportForm from '@/app/contact/SupportForm';
import CmsPublicPage from '@/components/CmsPublicPage';
import { getBusinessInfo, getCmsPublicState } from '@/lib/cms/content';
import { getCmsMetadata } from '@/lib/cms/metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
    return getCmsMetadata('contact', 'تماس با ما');
}

export default async function ContactPage() {
    const [result, business] = await Promise.all([
        getCmsPublicState('contact'),
        getBusinessInfo(),
    ]);

    if (result.state === 'published') {
        return (
            <>
                <CmsPublicPage page={result.page} sections={result.sections} />
                <ContactDetails business={business} />
            </>
        );
    }

    return (
        <main className="min-h-screen bg-cream-50">
            <section className="py-12 sm:py-16">
                <Container className="grid gap-8 lg:grid-cols-2">
                    <div className="rounded-3xl border border-coffee-200 bg-white p-6 sm:p-8">
                        <h1 className="text-3xl font-bold text-coffee-900">تماس با ما</h1>
                        <p className="mt-3 text-sm leading-7 text-coffee-600">برای پیگیری سفارش یا ارسال پیام به پشتیبانی از فرم زیر استفاده کنید.</p>
                        <SupportForm />
                    </div>
                    <BusinessDetails business={business} />
                </Container>
            </section>
        </main>
    );
}

async function ContactDetails({ business }: { business: Awaited<ReturnType<typeof getBusinessInfo>> }) {
    return (
        <section className="bg-cream-50 py-8">
            <Container><BusinessDetails business={business} /></Container>
        </section>
    );
}

function BusinessDetails({ business }: { business: Awaited<ReturnType<typeof getBusinessInfo>> }) {
    const fields = [
        { label: 'تلفن', value: business.business_phone, href: business.business_phone ? `tel:${business.business_phone}` : '', icon: <PhoneIcon className="h-4 w-4" /> },
        { label: 'شماره همراه', value: business.mobile_number, href: business.mobile_number ? `tel:${business.mobile_number}` : '', icon: <PhoneIcon className="h-4 w-4" /> },
        { label: 'نشانی', value: business.business_address, href: business.google_maps_url, icon: <MapPinIcon className="h-4 w-4" /> },
        { label: 'ایمیل', value: business.business_email, href: business.business_email ? `mailto:${business.business_email}` : '', icon: <span aria-hidden="true">@</span> },
        { label: 'ساعات پاسخ‌گویی', value: business.support_hours, href: '', icon: <span aria-hidden="true">◷</span> },
    ].filter((field) => field.value);

    return (
        <aside className="rounded-3xl border border-coffee-200 bg-white p-6 sm:p-8">
            <h2 className="text-xl font-bold text-coffee-900">اطلاعات تماس</h2>
            <dl className="mt-5 space-y-4">
                {fields.map((field) => (
                    <div key={field.label} className="flex items-start gap-3 text-coffee-700">
                        <span className="mt-1 text-gold-700">{field.icon}</span>
                        <div><dt className="text-xs text-coffee-500">{field.label}</dt><dd className="text-sm leading-7">
                            {field.href ? <a href={field.href} className="break-all hover:text-gold-700">{field.value}</a> : field.value}
                        </dd></div>
                    </div>
                ))}
            </dl>
            {business.postal_code && <p className="mt-4 text-xs text-coffee-500">کد پستی: {business.postal_code}</p>}
            {!fields.length && !business.postal_code && <p className="mt-4 text-sm text-coffee-500">اطلاعات تماس هنوز ثبت نشده است.</p>}
        </aside>
    );
}
