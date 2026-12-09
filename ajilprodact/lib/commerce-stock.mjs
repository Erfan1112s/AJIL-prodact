export function consumeReservedStock(totalWeight, reservedWeight, consumedWeight)
{
    if (![totalWeight, reservedWeight, consumedWeight].every((value) => Number.isFinite(value) && value >= 0))
    {
        throw new Error('INVALID_STOCK_VALUES');
    }
    if (totalWeight < consumedWeight) throw new Error('INSUFFICIENT_TOTAL_STOCK');
    if (reservedWeight < consumedWeight) throw new Error('INSUFFICIENT_RESERVATION');
    return {
        totalWeight: totalWeight - consumedWeight,
        reservedWeight: reservedWeight - consumedWeight,
    };
}

export function releaseReservation(reservedWeight, releasedWeight)
{
    if (![reservedWeight, releasedWeight].every((value) => Number.isFinite(value) && value >= 0))
    {
        throw new Error('INVALID_STOCK_VALUES');
    }
    if (reservedWeight < releasedWeight) throw new Error('INSUFFICIENT_RESERVATION');
    return reservedWeight - releasedWeight;
}

export function restoreSoldStock(totalWeight, restoredWeight)
{
    if (![totalWeight, restoredWeight].every((value) => Number.isFinite(value) && value >= 0))
    {
        throw new Error('INVALID_STOCK_VALUES');
    }
    return totalWeight + restoredWeight;
}

export function calculateLockedDiscount(discount, subtotal, globalUsageCount, customerUsageCount, now = new Date())
{
    if (!discount || discount.is_active !== 1) throw new Error('DISCOUNT_INACTIVE');

    const startsAt = discount.starts_at ? new Date(discount.starts_at) : null;
    const endsAt = discount.ends_at ? new Date(discount.ends_at) : null;
    const nowTime = now instanceof Date ? now.getTime() : new Date(now).getTime();

    if (startsAt && !Number.isNaN(startsAt.getTime()) && startsAt.getTime() > nowTime)
    {
        throw new Error('DISCOUNT_NOT_STARTED');
    }
    if (endsAt && !Number.isNaN(endsAt.getTime()) && endsAt.getTime() < nowTime)
    {
        throw new Error('DISCOUNT_EXPIRED');
    }
    if (subtotal < Number(discount.minimum_subtotal ?? 0)) throw new Error('DISCOUNT_MINIMUM_NOT_MET');
    if (discount.usage_limit != null && globalUsageCount >= Number(discount.usage_limit))
    {
        throw new Error('DISCOUNT_GLOBAL_LIMIT_REACHED');
    }
    if (customerUsageCount >= Number(discount.per_customer_limit ?? 1))
    {
        throw new Error('DISCOUNT_CUSTOMER_LIMIT_REACHED');
    }

    const raw = discount.type === 'PERCENT'
        ? Math.floor(subtotal * Number(discount.value) / 100)
        : Number(discount.value);
    const cappedByMaximum = discount.maximum_discount == null
        ? raw
        : Math.min(raw, Number(discount.maximum_discount));
    const amount = Math.min(Math.max(0, cappedByMaximum), subtotal);
    return { code: discount.code, amount };
}

export function isValidOrderStatusTransition(from, to)
{
    const allowed = {
        PENDING: new Set(['PAID', 'CANCELLED']),
        PAID: new Set(['PROCESSING', 'CANCELLED']),
        PROCESSING: new Set(['SHIPPED', 'CANCELLED']),
        SHIPPED: new Set(['DELIVERED']),
        DELIVERED: new Set(),
        CANCELLED: new Set(),
    };
    return Boolean(allowed[from]?.has(to));
}
