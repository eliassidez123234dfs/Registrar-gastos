import { roundMoney } from '../../../shared/lib/number';
import { CURRENCY_OPTIONS, CurrencyCode } from './types';

/** Formatea una cantidad monetaria en la divisa indicada, o la oculta si está activo el modo privacidad. */
export function formatMoney(amount: number, currency: CurrencyCode, masked = false): string {
  if (masked) {
    return '••••';
  }
  const option = CURRENCY_OPTIONS.find((c) => c.code === currency) || CURRENCY_OPTIONS[0];
  try {
    return new Intl.NumberFormat(option.locale, {
      style: 'currency',
      currency: option.code,
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `$${roundMoney(amount).toLocaleString('es-MX', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;
  }
}
