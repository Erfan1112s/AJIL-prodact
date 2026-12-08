// app/checkout/actions.ts
// Server Actions تسویه حساب

'use server';

import { createHash } from 'node:crypto';
import { queryRows, transaction } from '@/lib/db';
import { getCurrentCustomerId } from '@/lib/auth/customer-session';
import { calculateShippingOptions } from '@/lib/shipping/calculator';
import { generateOrderNumber } from '@/lib/utils';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type {
  CustomerRow,
  ProductVariantRow,
  DeliveryMethod,
  ShippingProvider,
} from '@/lib/types';
import {
  getPaymentGateway,
  isPaymentGatewayEnabled,
  type PaymentGatewayName,
} from '@/lib/payment';

// ==========================================
// تایپ‌های ورودی
// ==========================================

export interface CheckoutItem {
  variantId: number;
  quantity: number;
}

export interface CheckoutFormData {
  paymentGateway: PaymentGatewayName;
  checkoutRequestKey: string;
  couponCode?: string;
  fullName: string;
  phone: string;
  email: string;
  deliveryMethod: DeliveryMethod;
  shippingProvider: ShippingProvider;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  note: string;
  branchId: number | null;
  items: CheckoutItem[];
}

export type SubmitOrderResult =
  | {
    ok: true;
    orderNumber: string;
    paymentUrl: string;
    isMock: boolean;
  }
  | { ok: false; error: string; code?: string };

interface ExistingCheckoutRow {
  order_number: string;
  status: string;
  payment_gateway: string | null;
  payment_method: string | null;
  payment_authority: string | null;
  payment_url: string | null;
  checkout_request_hash: string;
}

function getCheckoutRequestHash(
  customerId: number,
  input: CheckoutFormData
): string {
  const normalizedRequest = {
    customerId,
    paymentGateway: input.paymentGateway,
    couponCode: input.couponCode?.trim().toUpperCase() || null,
    fullName: input.fullName.trim(),
    phone: input.phone,
    email: input.email.trim(),
    deliveryMethod: input.deliveryMethod,
    shippingProvider:
      input.deliveryMethod === 'SHIPPING' ? input.shippingProvider : 'NONE',
    address: input.deliveryMethod === 'SHIPPING' ? input.address.trim() : null,
    city: input.deliveryMethod === 'SHIPPING' ? input.city : null,
    province: input.deliveryMethod === 'SHIPPING' ? input.province : null,
    postalCode: input.deliveryMethod === 'SHIPPING' ? input.postalCode : null,
    note: input.note.trim() || null,
    branchId: input.deliveryMethod === 'PICKUP' ? input.branchId : null,
    items: input.items
      .map(({ variantId, quantity }) => ({ variantId, quantity }))
      .sort((left, right) => left.variantId - right.variantId),
  };
  return createHash('sha256')
    .update(JSON.stringify(normalizedRequest))
    .digest('hex');
}

async function recoverCheckoutRequest(
  customerId: number,
  requestKey: string,
  requestHash: string,
  paymentGateway: PaymentGatewayName,
  baseUrl: URL
): Promise<SubmitOrderResult | null> {
  const rows = await queryRows<ExistingCheckoutRow>(
    `SELECT order_number, status, payment_gateway, payment_method,
            payment_authority, payment_url, checkout_request_hash
     FROM orders
     WHERE checkout_request_key = ? AND customer_id = ?
     LIMIT 1`,
    [requestKey, customerId]
  );
  const existing = rows[0];
  if (!existing) return null;
  if (existing.checkout_request_hash !== requestHash) {
    return {
      ok: false,
      error: 'شناسه درخواست برای اطلاعات سفارش دیگری استفاده شده است.',
      code: 'IDEMPOTENCY_CONFLICT',
    };
  }

  const storedGateway =
    existing.payment_gateway ??
    (existing.payment_method === 'zarinpal-mock'
      ? 'zarinpal'
      : existing.payment_method);
  if (storedGateway !== paymentGateway) {
    return {
      ok: false,
      error: 'درخواست سفارش با روش پرداخت دیگری ثبت شده است.',
      code: 'IDEMPOTENCY_CONFLICT',
    };
  }

  if (
    existing.status === 'PAID' ||
    existing.status === 'PROCESSING' ||
    existing.status === 'SHIPPED' ||
    existing.status === 'DELIVERED'
  ) {
    const successUrl = new URL('/checkout/success', baseUrl);
    successUrl.searchParams.set('order', existing.order_number);
    return {
      ok: true,
      orderNumber: existing.order_number,
      paymentUrl: successUrl.toString(),
      isMock: false,
    };
  }

  if (
    existing.status === 'PENDING' &&
    existing.payment_authority &&
    existing.payment_url
  ) {
    return {
      ok: true,
      orderNumber: existing.order_number,
      paymentUrl: existing.payment_url,
      isMock: existing.payment_method === 'zarinpal-mock',
    };
  }

  return {
    ok: false,
    error: 'درخواست ثبت سفارش شما هنوز در حال پردازش است. کمی بعد دوباره تلاش کنید.',
    code: 'PAYMENT_IN_PROGRESS',
  };
}

// ==========================================
// اعتبارسنجی
// ==========================================

function validateInput(input: CheckoutFormData): string | null {
  if (!input || typeof input !== 'object') {
    return 'اطلاعات سفارش نامعتبر است';
  }
  if (
    typeof input.fullName !== 'string' ||
    typeof input.phone !== 'string' ||
    typeof input.email !== 'string' ||
    typeof input.note !== 'string' ||
    typeof input.address !== 'string' ||
    typeof input.city !== 'string' ||
    typeof input.province !== 'string' ||
    typeof input.postalCode !== 'string' ||
    !Array.isArray(input.items)
  ) {
    return 'اطلاعات سفارش ناقص است';
  }
  if (input.paymentGateway !== 'zarinpal' && input.paymentGateway !== 'tikart') {
    return 'روش پرداخت نامعتبر است';
  }
  if (
    typeof input.checkoutRequestKey !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      input.checkoutRequestKey
    )
  ) {
    return 'شناسه درخواست سفارش نامعتبر است';
  }
  if (input.items.length === 0 || input.items.length > 50) {
    return input.items.length === 0 ? 'سبد خرید خالی است' : 'تعداد اقلام سفارش نامعتبر است';
  }
  if (
    input.items.some(
      (item) =>
        !item ||
        !Number.isSafeInteger(item.variantId) ||
        item.variantId <= 0 ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 10
    ) ||
    new Set(input.items.map((item) => item.variantId)).size !== input.items.length
  ) {
    return 'تعداد یا شناسه یکی از محصولات نامعتبر است';
  }

  if (!input.fullName || input.fullName.trim().length < 3) {
    return 'نام و نام خانوادگی را وارد کنید';
  }
  if (input.fullName.trim().length > 100) {
    return 'نام و نام خانوادگی بیش از حد طولانی است';
  }

  if (!/^09\d{9}$/.test(input.phone)) {
    return 'شماره موبایل نامعتبر است';
  }

  if (
    input.deliveryMethod !== 'SHIPPING' &&
    input.deliveryMethod !== 'PICKUP'
  ) {
    return 'روش تحویل نامعتبر است';
  }

  if (
    input.email.length > 100 ||
    (input.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email))
  ) {
    return 'نشانی ایمیل نامعتبر است';
  }
  if (input.note.trim().length > 1000) {
    return 'یادداشت سفارش نمی‌تواند بیش از 1000 کاراکتر باشد';
  }

  if (input.deliveryMethod === 'SHIPPING') {
    if (!input.province) return 'استان را انتخاب کنید';
    if (!input.city) return 'شهر را انتخاب کنید';
    if (!input.address || input.address.trim().length < 10) {
      return 'آدرس کامل را وارد کنید';
    }
    if (!/^\d{10}$/.test(input.postalCode)) {
      return 'کد پستی باید 10 رقم باشد';
    }
    if (
      input.shippingProvider !== 'SNAPP' &&
      input.shippingProvider !== 'POST'
    ) {
      return 'روش ارسال را انتخاب کنید';
    }
  }

  if (input.deliveryMethod === 'PICKUP') {
    if (!Number.isSafeInteger(input.branchId) || !input.branchId) {
      return 'شعبه مورد نظر را انتخاب کنید';
    }
  }

  return null;
}

class CheckoutStockError extends Error { }

interface DiscountRow extends RowDataPacket {
  id: number;
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  minimum_subtotal: number;
  maximum_discount: number | null;
  usage_limit: number | null;
  per_customer_limit: number;
  starts_at: Date | null;
  ends_at: Date | null;
  is_active: number;
}

export async function validateDiscountAction(
  code: string,
  subtotal: number
): Promise<
  | { ok: true; code: string; discountAmount: number }
  | { ok: false; error: string }
> {
  const customerId = await getCurrentCustomerId();
  if (!customerId) {
    return { ok: false, error: 'برای استفاده از کد تخفیف وارد حساب کاربری شوید' };
  }
  if (
    typeof code !== 'string' ||
    !Number.isSafeInteger(subtotal) ||
    subtotal < 0
  ) {
    return { ok: false, error: 'اطلاعات کد تخفیف نامعتبر است' };
  }

  const normalizedCode = code.trim().toUpperCase();
  if (!normalizedCode) return { ok: false, error: 'کد تخفیف را وارد کنید' };

  try {
    const [discount] = await queryRows<DiscountRow>(
      `SELECT id, code, type, value, minimum_subtotal, maximum_discount,
              usage_limit, per_customer_limit, starts_at, ends_at, is_active
       FROM discount_codes WHERE code=? LIMIT 1`,
      [normalizedCode]
    );

    if (!discount || discount.is_active !== 1) {
      return { ok: false, error: 'کد تخفیف معتبر نیست یا غیرفعال شده است' };
    }
    if (subtotal < Number(discount.minimum_subtotal)) {
      return {
        ok: false,
        error: `حداقل مبلغ استفاده از این کد ${Number(discount.minimum_subtotal).toLocaleString('fa-IR')} تومان است`,
      };
    }
    if (discount.starts_at && new Date(discount.starts_at).getTime() > Date.now()) {
      return { ok: false, error: 'زمان استفاده از این کد تخفیف هنوز فرا نرسیده است' };
    }
    if (discount.ends_at && new Date(discount.ends_at).getTime() < Date.now()) {
      return { ok: false, error: 'مهلت استفاده از این کد تخفیف تمام شده است' };
    }

    const [{ usage_count: usageCount }] = await queryRows<{ usage_count: number }>(
      `SELECT COUNT(*) AS usage_count FROM discount_usages WHERE discount_code_id=?`,
      [discount.id]
    );
    if (discount.usage_limit && Number(usageCount) >= discount.usage_limit) {
      return { ok: false, error: 'سقف استفاده از این کد تخفیف تکمیل شده است' };
    }

    const [{ customer_usage_count: customerUsageCount }] = await queryRows<{ customer_usage_count: number }>(
      `SELECT COUNT(*) AS customer_usage_count FROM discount_usages
       WHERE discount_code_id=? AND customer_id=?`,
      [discount.id, customerId]
    );
    if (Number(customerUsageCount) >= discount.per_customer_limit) {
      return { ok: false, error: 'شما قبلاً از این کد تخفیف استفاده کرده‌اید' };
    }

    const rawDiscount = discount.type === 'PERCENT'
      ? Math.floor(subtotal * Number(discount.value) / 100)
      : Number(discount.value);
    const discountAmount = discount.maximum_discount
      ? Math.min(rawDiscount, Number(discount.maximum_discount), subtotal)
      : Math.min(rawDiscount, subtotal);

    return { ok: true, code: discount.code, discountAmount };
  } catch {
    console.error('Discount validation failed.');
    return { ok: false, error: 'سیستم تخفیف هنوز آماده نیست' };
  }
}

// ==========================================
// ثبت سفارش
// ==========================================

export async function submitOrderAction(
  input: CheckoutFormData
): Promise<SubmitOrderResult> {
  const customerId = await getCurrentCustomerId();
  if (!customerId) {
    return {
      ok: false,
      error: 'برای ثبت سفارش باید وارد حساب خود شوید',
      code: 'NOT_AUTHENTICATED',
    };
  }

  const validationError = validateInput(input);
  if (validationError) {
    return { ok: false, error: validationError, code: 'INVALID_INPUT' };
  }

  const requestHash = getCheckoutRequestHash(customerId, input);

  if (!isPaymentGatewayEnabled(input.paymentGateway)) {
    return {
      ok: false,
      error: 'روش پرداخت انتخاب‌شده در حال حاضر در دسترس نیست.',
      code: 'PAYMENT_GATEWAY_DISABLED',
    };
  }
  const gateway = getPaymentGateway(input.paymentGateway);

  const configuredBaseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ??
    (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000');
  let baseUrl: URL;
  try {
    baseUrl = new URL(configuredBaseUrl);
  } catch {
    return {
      ok: false,
      error: 'نشانی بازگشت از پرداخت پیکربندی نشده است.',
      code: 'PAYMENT_CONFIG',
    };
  }
  if (
    (baseUrl.protocol !== 'https:' &&
      !(process.env.NODE_ENV !== 'production' && baseUrl.protocol === 'http:')) ||
    baseUrl.username ||
    baseUrl.password ||
    baseUrl.pathname !== '/' ||
    baseUrl.search ||
    baseUrl.hash
  ) {
    return {
      ok: false,
      error: 'نشانی بازگشت از پرداخت نامعتبر است.',
      code: 'PAYMENT_CONFIG',
    };
  }

  const customers = await queryRows<CustomerRow>(
    `SELECT id, phone, full_name FROM customers WHERE id = ? AND is_active = 1 LIMIT 1`,
    [customerId]
  );

  const customer = customers[0];
  if (!customer) {
    return {
      ok: false,
      error: 'حساب کاربری یافت نشد',
      code: 'CUSTOMER_NOT_FOUND',
    };
  }

  const existingCheckout = await recoverCheckoutRequest(
    customerId,
    input.checkoutRequestKey,
    requestHash,
    input.paymentGateway,
    baseUrl
  );
  if (existingCheckout) return existingCheckout;

  if (input.deliveryMethod === 'PICKUP') {
    const activeBranches = await queryRows<{ id: number }>(
      `SELECT id FROM branches WHERE id = ? AND is_active = 1 LIMIT 1`,
      [input.branchId]
    );
    if (!activeBranches[0]) {
      return {
        ok: false,
        error: 'شعبه انتخاب‌شده در دسترس نیست',
        code: 'BRANCH_UNAVAILABLE',
      };
    }
  }

  const variantIds = input.items.map((item) => item.variantId);
  const placeholders = variantIds.map(() => '?').join(',');

  const variants = await queryRows<
    ProductVariantRow & {
      product_name: string;
      product_slug: string;
      product_is_active: number;
    }
  >(
    `SELECT pv.id, pv.product_id, pv.weight_gram, pv.price, pv.compare_price,
            pv.sku, pv.is_active, pv.created_at, pv.updated_at,
            p.name AS product_name,
            p.slug AS product_slug,
            p.is_active AS product_is_active
     FROM product_variants pv
     INNER JOIN products p ON p.id = pv.product_id
     WHERE pv.id IN (${placeholders})`,
    variantIds
  );

  if (variants.length !== variantIds.length) {
    return {
      ok: false,
      error: 'برخی از محصولات انتخابی دیگر موجود نیستند',
      code: 'PRODUCT_UNAVAILABLE',
    };
  }

  for (const variant of variants) {
    if (variant.is_active !== 1 || variant.product_is_active !== 1) {
      return {
        ok: false,
        error: `محصول "${variant.product_name}" دیگر در دسترس نیست`,
        code: 'PRODUCT_UNAVAILABLE',
      };
    }
  }

  interface OrderItemDraft {
    variantId: number;
    productId: number;
    productName: string;
    weightGram: number;
    price: number;
    quantity: number;
  }

  const orderItems: OrderItemDraft[] = [];
  let subtotal = 0;
  let totalWeight = 0;

  for (const item of input.items) {
    const variant = variants.find((entry) => entry.id === item.variantId);
    if (!variant) continue;

    if (!Number.isSafeInteger(variant.price) || variant.price <= 0) {
      return {
        ok: false,
        error: `قیمت محصول «${variant.product_name}» نامعتبر است`,
        code: 'INVALID_PRODUCT_PRICE',
      };
    }

    const quantity = item.quantity;
    const lineTotal = variant.price * quantity;

    orderItems.push({
      variantId: variant.id,
      productId: variant.product_id,
      productName: variant.product_name,
      weightGram: variant.weight_gram,
      price: variant.price,
      quantity,
    });

    subtotal += lineTotal;
    totalWeight += variant.weight_gram * quantity;
  }

  if (orderItems.length === 0) {
    return { ok: false, error: 'سبد خرید خالی است', code: 'EMPTY_CART' };
  }

  let shippingCost = 0;
  let shippingProvider: ShippingProvider =
    input.deliveryMethod === 'SHIPPING' ? input.shippingProvider : 'NONE';

  if (input.deliveryMethod === 'SHIPPING') {
    const shippingCalculation = calculateShippingOptions({
      province: input.province,
      city: input.city,
      totalWeightGram: totalWeight,
      subtotal,
    });

    if (!shippingCalculation.canShip) {
      return {
        ok: false,
        error: shippingCalculation.message ?? 'امکان ارسال وجود ندارد',
        code: 'SHIPPING_UNAVAILABLE',
      };
    }

    const selectedShippingOption = shippingCalculation.options.find(
      (option) => option.provider === input.shippingProvider
    );

    if (!selectedShippingOption) {
      return {
        ok: false,
        error: 'روش ارسال نامعتبر است',
        code: 'INVALID_SHIPPING_PROVIDER',
      };
    }

    shippingCost = selectedShippingOption.cost;
    shippingProvider = selectedShippingOption.provider;
  }

  let discountAmount = 0;
  let discountCode: string | null = null;
  if (input.couponCode?.trim()) {
    const discountResult = await validateDiscountAction(
      input.couponCode,
      subtotal
    );
    if (!discountResult.ok) {
      return { ok: false, error: discountResult.error, code: 'INVALID_COUPON' };
    }
    discountCode = discountResult.code;
    discountAmount = discountResult.discountAmount;
  }

  const totalAmount = subtotal + shippingCost - discountAmount;
  if (!Number.isSafeInteger(totalAmount) || totalAmount < 1000) {
    return {
      ok: false,
      error: 'مبلغ نهایی سفارش نامعتبر است',
      code: 'INVALID_TOTAL',
    };
  }
  const orderNumber = generateOrderNumber();

  try {
    await transaction(async (conn) => {
      const requiredByProduct = new Map<number, number>();
      for (const item of orderItems) {
        requiredByProduct.set(
          item.productId,
          (requiredByProduct.get(item.productId) ?? 0) + item.weightGram * item.quantity
        );
      }

      let fulfillmentBranchId: number | null = null;
      const candidates = input.deliveryMethod === 'PICKUP'
        ? await conn.query<Array<RowDataPacket & { id: number }>>(
          `SELECT id FROM branches WHERE id=? AND is_active=1 LIMIT 1 FOR UPDATE`,
          [input.branchId]
        ).then((result) => result[0])
        : await conn.query<Array<RowDataPacket & { id: number }>>(
          `SELECT id FROM branches WHERE is_active=1 ORDER BY id ASC FOR UPDATE`
        ).then((result) => result[0]);

      for (const branch of candidates) {
        const productIds = [...requiredByProduct.keys()];
        const placeholders = productIds.map(() => '?').join(',');
        const [stockRows] = await conn.query<Array<RowDataPacket & { product_id: number; total_weight_grams: number; reserved_weight_grams: number }>>(
          `SELECT product_id, total_weight_grams, reserved_weight_grams
           FROM product_branch_stock
           WHERE branch_id=? AND product_id IN (${placeholders})
           FOR UPDATE`,
          [branch.id, ...productIds]
        );
        const stockByProduct = new Map(stockRows.map((row) => [row.product_id, row]));
        const hasEnough = [...requiredByProduct.entries()].every(([productId, required]) => {
          const stock = stockByProduct.get(productId);
          return stock && Number(stock.total_weight_grams) - Number(stock.reserved_weight_grams) >= required;
        });
        if (hasEnough) {
          fulfillmentBranchId = branch.id;
          for (const [productId, required] of requiredByProduct) {
            const [reserveResult] = await conn.execute<ResultSetHeader>(
              `UPDATE product_branch_stock
               SET reserved_weight_grams = reserved_weight_grams + ?
               WHERE branch_id=? AND product_id=?
                 AND total_weight_grams - reserved_weight_grams >= ?`,
              [required, branch.id, productId, required]
            );
            if (reserveResult.affectedRows !== 1) {
              throw new CheckoutStockError('موجودی کافی برای ثبت سفارش وجود ندارد');
            }
          }
          break;
        }
      }

      if (!fulfillmentBranchId) {
        throw new CheckoutStockError('موجودی کافی در شعبه‌های فعال برای ثبت سفارش وجود ندارد');
      }

      if (discountCode && discountAmount > 0) {
        const [discountRows] = await conn.query<Array<DiscountRow>>(
          `SELECT id, code, type, value, minimum_subtotal, maximum_discount,
                  usage_limit, per_customer_limit, starts_at, ends_at, is_active
           FROM discount_codes WHERE code=? LIMIT 1 FOR UPDATE`,
          [discountCode]
        );
        const discount = discountRows[0];
        if (!discount || discount.is_active !== 1) {
          throw new CheckoutStockError('کد تخفیف در این لحظه معتبر نیست');
        }
        const [usageRows] = await conn.query<Array<RowDataPacket & { usage_count: number }>>(
          `SELECT COUNT(*) AS usage_count FROM discount_usages WHERE discount_code_id=?`,
          [discount.id]
        );
        const [customerUsageRows] = await conn.query<Array<RowDataPacket & { usage_count: number }>>(
          `SELECT COUNT(*) AS usage_count FROM discount_usages WHERE discount_code_id=? AND customer_id=?`,
          [discount.id, customerId]
        );
        if (discount.usage_limit && Number(usageRows[0]?.usage_count ?? 0) >= discount.usage_limit) {
          throw new CheckoutStockError('سقف استفاده از کد تخفیف تکمیل شده است');
        }
        if (Number(customerUsageRows[0]?.usage_count ?? 0) >= discount.per_customer_limit) {
          throw new CheckoutStockError('شما قبلاً از این کد تخفیف استفاده کرده‌اید');
        }
      }

      const [orderResult] = await conn.query(
        `INSERT INTO orders (
          order_number, customer_id, customer_name, customer_phone, customer_email,
          address, city, province, postal_code,
          subtotal, discount_code, discount_amount, shipping_cost, total_amount,
          status, delivery_method, shipping_provider,
          branch_id, note, payment_gateway, checkout_request_key,
          checkout_request_hash
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderNumber,
          customerId,
          input.fullName.trim(),
          input.phone,
          input.email.trim() || null,
          input.deliveryMethod === 'SHIPPING' ? input.address.trim() : null,
          input.deliveryMethod === 'SHIPPING' ? input.city : null,
          input.deliveryMethod === 'SHIPPING' ? input.province : null,
          input.deliveryMethod === 'SHIPPING' ? input.postalCode : null,
          subtotal,
          discountCode,
          discountAmount,
          shippingCost,
          totalAmount,
          input.deliveryMethod,
          shippingProvider,
          fulfillmentBranchId,
          input.note.trim() || null,
          gateway.name,
          input.checkoutRequestKey,
          requestHash,
        ]
      );

      const orderId = (orderResult as { insertId: number }).insertId;

      for (const item of orderItems) {
        await conn.query(
          `INSERT INTO order_items (
            order_id, product_id, variant_id, product_name,
            weight_gram, price, quantity
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [orderId, item.productId, item.variantId, item.productName, item.weightGram, item.price, item.quantity]
        );
      }

      if (discountCode && discountAmount > 0) {
        const [discountRows] = await conn.query<Array<RowDataPacket & { id: number }>>(
          `SELECT id FROM discount_codes WHERE code=? LIMIT 1`,
          [discountCode]
        );
        const discountRow = discountRows[0];
        if (discountRow) {
          await conn.query(
            `INSERT INTO discount_usages
             (discount_code_id, customer_id, order_id, discount_amount)
             VALUES (?, ?, ?, ?)`,
            [discountRow.id, customerId, orderId, discountAmount]
          );
        }
      }
    });
  } catch (error) {
    if (error instanceof CheckoutStockError) {
      return { ok: false, error: error.message, code: 'INSUFFICIENT_STOCK' };
    }
    const errorCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? error.code
        : undefined;
    if (errorCode === 'ER_DUP_ENTRY') {
      const duplicateCheckout = await recoverCheckoutRequest(
        customerId,
        input.checkoutRequestKey,
        requestHash,
        input.paymentGateway,
        baseUrl
      );
      if (duplicateCheckout) return duplicateCheckout;
    }
    console.error('خطا در ثبت سفارش:', {
      errorName: error instanceof Error ? error.name : 'unknown',
    });
    return {
      ok: false,
      error: 'خطا در ثبت سفارش. لطفاً دوباره تلاش کنید.',
      code: 'DB_ERROR',
    };
  }

  const callbackUrl = new URL('/api/payment/verify', baseUrl);
  callbackUrl.searchParams.set('order', orderNumber);
  let paymentResult: {
    success: boolean;
    authority?: string;
    redirectUrl?: string;
    isMock?: boolean;
    errorMessage?: string;
  };
  try {
    paymentResult = await gateway.requestPayment({
      amount: totalAmount,
      description: `پرداخت سفارش ${orderNumber}`,
      callbackUrl: callbackUrl.toString(),
      email: input.email.trim() || undefined,
      mobile: input.phone,
      orderId: orderNumber,
      orderNumber,
    });
  } catch (error) {
    await transaction(async (conn) => {
      const [orders] = await conn.query<Array<RowDataPacket & { id: number; branch_id: number | null }>>(
        `SELECT id, branch_id FROM orders WHERE order_number=? AND status='PENDING' LIMIT 1 FOR UPDATE`,
        [orderNumber]
      );
      const order = orders[0];
      if (order?.branch_id) {
        const [items] = await conn.query<Array<RowDataPacket & { product_id: number; weight_gram: number; quantity: number }>>(
          `SELECT product_id, weight_gram, quantity FROM order_items WHERE order_id=?`,
          [order.id]
        );
        for (const item of items) {
          await conn.execute(
            `UPDATE product_branch_stock
             SET reserved_weight_grams = GREATEST(reserved_weight_grams - ?, 0)
             WHERE branch_id=? AND product_id=?`,
            [Number(item.weight_gram) * Number(item.quantity), order.branch_id, item.product_id]
          );
        }
      }
      await conn.execute(
        `UPDATE orders SET status='CANCELLED', checkout_request_key=NULL
         WHERE order_number=? AND status='PENDING'`,
        [orderNumber]
      );
    }).catch(() => undefined);
    console.error('درخواست پرداخت ناموفق بود:', {
      orderNumber,
      errorName: error instanceof Error ? error.name : 'unknown',
    });
    return {
      ok: false,
      error: 'درگاه پرداخت در دسترس نیست. لطفاً دوباره تلاش کنید.',
      code: 'PAYMENT_REQUEST_FAILED',
    };
  }

  const paymentAuthority = paymentResult.authority;
  const paymentUrl = paymentResult.redirectUrl;
  if (!paymentResult.success || !paymentAuthority || !paymentUrl) {
    await transaction(async (conn) => {
      const [orders] = await conn.query<Array<RowDataPacket & { id: number; branch_id: number | null }>>(
        `SELECT id, branch_id FROM orders WHERE order_number=? AND status='PENDING' LIMIT 1 FOR UPDATE`,
        [orderNumber]
      );
      const order = orders[0];
      if (order?.branch_id) {
        const [items] = await conn.query<Array<RowDataPacket & { product_id: number; weight_gram: number; quantity: number }>>(
          `SELECT product_id, weight_gram, quantity FROM order_items WHERE order_id=?`,
          [order.id]
        );
        for (const item of items) {
          await conn.execute(
            `UPDATE product_branch_stock
             SET reserved_weight_grams = GREATEST(reserved_weight_grams - ?, 0)
             WHERE branch_id=? AND product_id=?`,
            [Number(item.weight_gram) * Number(item.quantity), order.branch_id, item.product_id]
          );
        }
      }
      await conn.execute(
        `UPDATE orders SET status='CANCELLED', checkout_request_key=NULL
         WHERE order_number=? AND status='PENDING'`,
        [orderNumber]
      );
    }).catch(() => undefined);

    return {
      ok: false,
      error: paymentResult.errorMessage ?? 'ایجاد پرداخت ناموفق بود.',
      code: 'PAYMENT_REQUEST_FAILED',
    };
  }

  let paymentStored: boolean;
  try {
    paymentStored = await transaction(async (conn) => {
      const [result] = await conn.execute<ResultSetHeader>(
        `UPDATE orders
         SET payment_method = ?,
             payment_authority = ?,
             payment_url = ?
         WHERE order_number = ? AND status = 'PENDING'`,
        [
          paymentResult.isMock ? `${gateway.name}-mock` : gateway.name,
          paymentAuthority,
          paymentUrl,
          orderNumber,
        ]
      );
      return result.affectedRows === 1;
    });
  } catch (error) {
    console.error('ذخیره اطلاعات پرداخت ناموفق بود:', {
      orderNumber,
      errorName: error instanceof Error ? error.name : 'unknown',
    });
    try {
      await transaction(async (conn) => {
        const [orders] = await conn.query<Array<RowDataPacket & { id: number; branch_id: number | null }>>(
          `SELECT id, branch_id FROM orders WHERE order_number=? AND status='PENDING' LIMIT 1 FOR UPDATE`,
          [orderNumber]
        );
        const order = orders[0];
        if (order?.branch_id) {
          const [items] = await conn.query<Array<RowDataPacket & { product_id: number; weight_gram: number; quantity: number }>>(
            `SELECT product_id, weight_gram, quantity FROM order_items WHERE order_id=?`,
            [order.id]
          );
          for (const item of items) {
            await conn.execute(
              `UPDATE product_branch_stock
               SET reserved_weight_grams = GREATEST(reserved_weight_grams - ?, 0)
               WHERE branch_id=? AND product_id=?`,
              [Number(item.weight_gram) * Number(item.quantity), order.branch_id, item.product_id]
            );
          }
        }
        await conn.execute(
          `UPDATE orders SET status='CANCELLED', checkout_request_key=NULL
           WHERE order_number=? AND status='PENDING'`,
          [orderNumber]
        );
      });
    } catch (cancelError) {
      console.error('لغو سفارش پس از خطای ذخیره پرداخت ناموفق بود:', {
        orderNumber,
        errorName: cancelError instanceof Error ? cancelError.name : 'unknown',
      });
    }
    return {
      ok: false,
      error: 'در ثبت اطلاعات پرداخت خطایی رخ داد. برای پیگیری با پشتیبانی تماس بگیرید.',
      code: 'PAYMENT_STORAGE_FAILED',
    };
  }

  if (!paymentStored) {
    return {
      ok: false,
      error: 'وضعیت سفارش تغییر کرده است و امکان ادامه پرداخت وجود ندارد.',
      code: 'ORDER_STATE_CHANGED',
    };
  }

  return {
    ok: true,
    orderNumber,
    paymentUrl,
    isMock: paymentResult.isMock ?? false,
  };
}