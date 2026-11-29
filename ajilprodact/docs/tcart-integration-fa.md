# وضعیت و راهنمای پرداخت تیکارت

## وضعیت فعلی

اتصال واقعی تیکارت در کد فعال نیست. مستندات رسمی API در ۲۰۲۶-۱۱-۲۸ قابل مشاهده بود؛ قرارداد منتشرشده شامل ایجاد فاکتور و callback امضاشده است. بااین‌حال، فرمت بایتی دقیق canonical JSON برای محاسبه HMAC را تعیین نمی‌کند و sandbox رسمی در مستندات عمومی مشخص نشده است. تا دریافت این جزئیات و تست sandbox، Provider باید غیرفعال بماند؛ هیچ callback یا پرداختی نباید بر اساس پیاده‌سازی حدسی تأیید شود.

### موارد تأییدشده در مستندات رسمی

- Base URL: `https://tcartt.com`
- احراز Partner API با API Key از بخش API پنل فروشنده؛ header مستندشده: `X-API-Key`
- ایجاد فاکتور: `POST /api/v1/invoices`
- ورودی مستندشده: `amount_toman`، `title`، `external_order_id`، `buyer_ref`، `return_url`، `callback_url` و `expires_minutes`
- حداقل مبلغ: ۱۰۰۰ تومان؛ حداکثر مبلغ در صفحه مستندات تعیین نشده است.
- پاسخ موفق ۲۰۱ شامل `invoice_id`، `tracking_code`، `payment_url`، `status`، `base_price_toman`، `unique_amount_toman` و `expires_at` است. مبلغ یکتا ممکن است از مبلغ پایه بیشتر باشد.
- استعلام فاکتور: `GET /api/v1/invoices/{invoice_id}`؛ مستندات می‌گوید پس از پرداخت `status=paid` و `paid_at` پر می‌شود.
- Callback موفق با `event=payment.confirmed` و فیلدهایی مانند `invoice_id`، `tracking_code`، `external_order_id`، `amount_toman` و `status=paid` فرستاده می‌شود.
- امضا: HMAC-SHA256 روی JSON مرتب‌شده با `sort_keys` و header برابر `X-Resid-Signature: sha256={hex}`؛ Secret از پنل فروشنده دریافت می‌شود.
- در صورت فعال بودن محدودیت اشتراک، ساخت فاکتور به پلن Business یا Max، اشتراک فعال و کارت ثبت‌شده نیاز دارد. نرخ اعلام‌شده ۱۲۰ درخواست در دقیقه برای هر کلید است.

### موارد نیازمند تأیید فروشنده

- ترتیب و encoding دقیق بایت‌های JSON امضاشده (از جمله فاصله‌ها، Unicode و قواعد serialization)
- نمونه callback خام و بردار تست امضا که با Secret آزمایشی ساخته شده باشد
- پاسخ کامل GET استعلام و روش Authentication دقیق آن
- خطاها، وضعیت‌های منفی/انقضا، retry و تضمین یکتایی `external_order_id`
- وجود sandbox/test credentials؛ هیچ تراکنش واقعی برای تست اجرا نشده است.

تا رفع موارد بالا، `TiKartGateway` عمداً درخواست و تأیید را رد می‌کند و `PAYMENT_TIKART_ENABLED=true` Provider را فعال نمی‌کند. این رفتار مانع استفاده از درخواست HTTP دستکاری‌شده برای عبور از گزینه خاموش Checkout می‌شود.

## اقدام لازم از تیکارت

از کانال پشتیبانی اعلام‌شده در درخواست پروژه [@tcart_support](https://t.me/tcart_support) بخواهید مستندات رسمی و نسخه‌دار API را ارائه کند. لازم است پاسخ کتبی برای موارد زیر دریافت شود:

1. احراز هویت، نگهداری و چرخش credentialها
2. درخواست ایجاد فاکتور: URL رسمی، method، headers، body، واحد پول و پاسخ نمونه
3. شناسه یکتای فاکتور، URL پرداخت و idempotency key (در صورت پشتیبانی)
4. callback/webhook: URL، method، payload، signature و جلوگیری از replay
5. endpoint استعلام server-to-server و تطبیق مبلغ/ارز/شناسه سفارش
6. معانی statusها، retryها، callbackهای تکراری، timeout، refund و پرداخت منقضی
7. sandbox/test credentials، محدودیت نرخ و الزام اشتراک/هزینه
8. نیاز احتمالی به Android/SMS receiver و محدودیت‌های استفاده تجاری

منابع رسمی: [مستندات API](https://tcartt.com/docs)، [مستندات API پلتفرم](https://tcartt.com/docs/platform)، [سوالات متداول](https://tcartt.com/faq). مستندات عمومی sandbox را تأیید نمی‌کند.

## راه‌اندازی فعلی زرین‌پال

1. از `.env.example` یک فایل محیطی امن بسازید؛ آن را به Git اضافه نکنید.
2. روی HTTPS، `NEXT_PUBLIC_BASE_URL` را برابر origin عمومی سایت بگذارید؛ مسیر callback برنامه به شکل `https://<domain>/api/payment/verify?order=<orderNumber>` ساخته می‌شود.
3. `PAYMENT_ZARINPAL_ENABLED=true`، `ZARINPAL_MERCHANT_ID` و `ZARINPAL_SANDBOX` را در محیط سرور تنظیم کنید. در production، نبود merchant ID پرداخت را مسدود می‌کند؛ mock فقط در development است. `PAYMENT_GATEWAY` فقط برای سازگاری با نصب‌های قدیمی خوانده می‌شود و در تنظیم جدید استفاده نمی‌شود.
4. migrationهای شماره ۰۰۷ و ۰۰۸ را به‌ترتیب، هرکدام یک‌بار و پس از backup روی همان پایگاه داده اجرا کنید:

   ```sh
   mariadb -u "$DB_USER" -p "$DB_NAME" < db/migrations/007-payment-gateway.sql
   mariadb -u "$DB_USER" -p "$DB_NAME" < db/migrations/008-checkout-idempotency.sql
   ```

5. برنامه را روی Node.js نسخه `20.9.0` یا بالاتر اجرا کنید (نیازمندی نسخه نصب‌شده Next.js 16.4.6). خروجی standalone به سرور Node.js نیاز دارد؛ هاست ایستای PHP به‌تنهایی کافی نیست. فایل‌های `.next/static` و `public` نیز باید کنار خروجی standalone کپی شوند.
6. ابتدا با sandbox زرین‌پال در staging، درخواست، بازگشت callback، تطبیق authority، مبلغ، ثبت تکراری و سناریوی خطا را بررسی کنید. اجرای mock جایگزین آزمون پرداخت واقعی نیست.

مبلغ سفارش در دیتابیس به تومان نگهداری می‌شود و adapter زرین‌پال برای API مبلغ را به ریال تبدیل می‌کند. callback زرین‌پال فقط پس از تأیید server-to-server و تطبیق authority ذخیره‌شده می‌تواند سفارش را نهایی کند. Migration ۰۰۸ کلید یکتای درخواست Checkout و URL پرداخت ذخیره‌شده را برای retry ایمن اضافه می‌کند.

## Migration و بازگشت

Migration ۰۰۷ فقط ستون‌ها و index پرداخت را اضافه می‌کند؛ جدول یا سفارش موجودی را حذف/بازنویسی نمی‌کند. آن را روی داده production بدون backup اجرا نکنید و بیش از یک بار اجرا نکنید.

برای غیرفعال‌کردن TiKart و بازگشت به زرین‌پال، `PAYMENT_TIKART_ENABLED=false` و `PAYMENT_ZARINPAL_ENABLED=true` را تنظیم و برنامه را restart کنید. حذف ستون‌ها الزامی نیست و حفظ آن‌ها اطلاعات audit را نگه می‌دارد. فقط اگر واقعاً لازم است migration را rollback کنید، ابتدا از پایگاه داده backup بگیرید؛ حذف index/ستون‌های جدید، اطلاعات ثبت‌شده در آن‌ها را از بین می‌برد:

```sql
ALTER TABLE orders
  DROP INDEX idx_orders_payment_gateway,
  DROP COLUMN payment_admin_note,
  DROP COLUMN payment_verified_admin_id,
  DROP COLUMN payment_verified_by_admin,
  DROP COLUMN payment_receipt_url,
  DROP COLUMN payment_gateway;
```

این rollback روی سفارش‌های قبلی اثری ندارد، اما داده‌های provider و audit ذخیره‌شده در ستون‌های جدید را حذف می‌کند. Migration ۰۰۸ به‌صورت جداگانه و تنها پس از backup قابل rollback است:

```sql
ALTER TABLE orders
  DROP INDEX uk_orders_checkout_request_key,
  DROP COLUMN payment_url,
  DROP COLUMN checkout_request_hash,
  DROP COLUMN checkout_request_key;
```

برای تغییر مسیر به زرین‌پال، متغیر محیطی را عوض و برنامه را restart کنید؛ سفارش‌های در انتظار باید با provider ذخیره‌شده خودشان تأیید شوند، نه با provider انتخاب‌شده برای سفارش‌های جدید.

## فعال‌سازی آینده تیکارت

`PAYMENT_TIKART_ENABLED` را فعال نکنید و API Key/Secret واقعی را تا تکمیل پیاده‌سازی در ENV قرار ندهید. پس از دریافت قواعد دقیق امضا و sandbox، پیاده‌سازی باید با آزمون امضا، استعلام server-to-server، تطبیق invoice/order/مبلغ یکتای تومان، idempotency و callbackهای تکراری بررسی شود؛ سپس فقط در staging فعال شود. مستندات فعلی امکان اجرای امن پرداخت واقعی را ثابت نمی‌کند.
