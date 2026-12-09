import test from 'node:test';
import assert from 'node:assert/strict';
import
    {
        consumeReservedStock,
        releaseReservation,
        restoreSoldStock,
        calculateLockedDiscount,
        isValidOrderStatusTransition,
    } from '../lib/commerce-stock.mjs';

test('payment consumes all remaining stock when it was fully reserved', () =>
{
    assert.deepEqual(consumeReservedStock(1000, 1000, 1000), { totalWeight: 0, reservedWeight: 0 });
});

test('multiple paid orders consume portions of their own reservations', () =>
{
    let stock = { totalWeight: 1000, reservedWeight: 700 };
    stock = consumeReservedStock(stock.totalWeight, stock.reservedWeight, 300);
    assert.deepEqual(stock, { totalWeight: 700, reservedWeight: 400 });
    stock = consumeReservedStock(stock.totalWeight, stock.reservedWeight, 400);
    assert.deepEqual(stock, { totalWeight: 300, reservedWeight: 0 });
});

test('payment failure releases only the reservation and leaves total stock unchanged', () =>
{
    assert.equal(releaseReservation(700, 300), 400);
    assert.equal(restoreSoldStock(700, 300), 1000);
});

test('concurrent duplicate finalization consumes reservation only once', () =>
{
    const first = consumeReservedStock(1000, 500, 500);
    assert.throws(() => consumeReservedStock(first.totalWeight, first.reservedWeight, 500), /INSUFFICIENT_RESERVATION/);
});

test('manual finalization and payment finalization share the same stock invariant', () =>
{
    assert.deepEqual(consumeReservedStock(600, 600, 600), { totalWeight: 0, reservedWeight: 0 });
    assert.throws(() => consumeReservedStock(600, 500, 600), /INSUFFICIENT_RESERVATION/);
});

test('cancellation transitions are strict and shipment cannot be cancelled', () =>
{
    assert.equal(isValidOrderStatusTransition('PENDING', 'CANCELLED'), true);
    assert.equal(isValidOrderStatusTransition('PAID', 'CANCELLED'), true);
    assert.equal(isValidOrderStatusTransition('PROCESSING', 'CANCELLED'), true);
    assert.equal(isValidOrderStatusTransition('SHIPPED', 'CANCELLED'), false);
    assert.equal(isValidOrderStatusTransition('DELIVERED', 'CANCELLED'), false);
    assert.equal(isValidOrderStatusTransition('PROCESSING', 'PAID'), false);
    assert.equal(isValidOrderStatusTransition('CANCELLED', 'PAID'), false);
});

test('locked discount revalidates dates, minimum, limits, and maximum', () =>
{
    const discount = {
        code: 'SAVE', is_active: 1, starts_at: '2025-01-01T00:00:00Z', ends_at: '2030-01-01T00:00:00Z',
        minimum_subtotal: 500, usage_limit: 3, per_customer_limit: 1,
        type: 'PERCENT', value: 20, maximum_discount: 100,
    };
    assert.deepEqual(calculateLockedDiscount(discount, 1000, 1, 0, new Date('2026-01-01T00:00:00Z')), { code: 'SAVE', amount: 100 });
    assert.throws(() => calculateLockedDiscount(discount, 1000, 3, 0), /DISCOUNT_GLOBAL_LIMIT_REACHED/);
    assert.throws(() => calculateLockedDiscount(discount, 1000, 1, 1), /DISCOUNT_CUSTOMER_LIMIT_REACHED/);
    assert.throws(() => calculateLockedDiscount(discount, 400, 1, 0), /DISCOUNT_MINIMUM_NOT_MET/);
    assert.throws(() => calculateLockedDiscount({ ...discount, is_active: 0 }, 1000, 1, 0), /DISCOUNT_INACTIVE/);
    assert.throws(() => calculateLockedDiscount({ ...discount, ends_at: '2025-01-01T00:00:00Z' }, 1000, 1, 0, new Date('2026-01-01T00:00:00Z')), /DISCOUNT_EXPIRED/);
});
