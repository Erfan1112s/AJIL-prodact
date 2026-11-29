import type { PaymentGateway } from './types';
import { ZarinPalGateway } from './zarinpal-gateway';
import { TiKartGateway } from './tikart';
import { isPaymentBlocked } from './zarinpal';

export type PaymentGatewayName = 'zarinpal' | 'tikart';

function isZarinPalEnabled(): boolean {
  const configuredFlag = process.env.PAYMENT_ZARINPAL_ENABLED;
  const legacySelection = (process.env.PAYMENT_GATEWAY ?? 'zarinpal').toLowerCase();
  const enabled = configuredFlag === undefined
    ? legacySelection === 'zarinpal'
    : configuredFlag.toLowerCase() === 'true';

  return enabled;
}

export function isPaymentGatewayEnabled(name: PaymentGatewayName): boolean {
  switch (name) {
    case 'zarinpal':
      return isZarinPalEnabled() && !isPaymentBlocked().blocked;
    case 'tikart':
      return false;
  }
}

export function getEnabledPaymentGateways(): PaymentGatewayName[] {
  return (['zarinpal', 'tikart'] as const).filter(isPaymentGatewayEnabled);
}

export function getPaymentGateway(
  configuredName: PaymentGatewayName = 'zarinpal'
): PaymentGateway {
  switch (configuredName) {
    case 'zarinpal': return new ZarinPalGateway();
    case 'tikart': return new TiKartGateway();
    default:
      throw new Error(`درگاه پرداخت نامعتبر است: ${configuredName}`);
  }
}