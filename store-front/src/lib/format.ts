import type { IMoney } from '@/types';

const LOCALE = 'en-US';
const moneyFormats = new Map<string, Intl.NumberFormat>();

/**
 * $189 for whole amounts, $62.50 otherwise — as the mockup writes prices.
 * Amounts are in minor units, so 18900 → "$189".
 */
export const formatMoney = (money: IMoney | null | undefined, { free }: { free?: string } = {}) => {
  if (!money) return '—';
  if (free && money.amount === 0) return free;
  const whole = money.amount % 100 === 0;
  const key = `${money.currency}:${whole}`;
  let format = moneyFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(LOCALE, {
      style: 'currency',
      currency: money.currency,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: 2,
    });
    moneyFormats.set(key, format);
  }
  return format.format(money.amount / 100);
};

/** −$12 */
export const formatDiscount = (money: IMoney) => `−${formatMoney(money)}`;

/** Multiplies a price, e.g. a compare-at price by a line's quantity. */
export const timesMoney = (money: IMoney, n: number): IMoney => ({ ...money, amount: money.amount * n });

/** "Dec 6, 2026". Accepts an ISO timestamp or a YYYY-MM-DD date (read as a calendar date, not UTC midnight). */
export const formatDate = (iso: string, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }) => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return new Intl.DateTimeFormat(LOCALE, options).format(date);
};

/** "Thu, Dec 10 – Mon, Dec 14", or a single day when both ends match. For delivery estimates. */
export const formatDateRange = (from: string, to: string) => {
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
  return from === to ? formatDate(from, options) : `${formatDate(from, options)} – ${formatDate(to, options)}`;
};

/** plural(2, 'item') → "2 items"; plural(1, 'box', 'boxes') → "1 box". */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Percentage saved, rounded: 6200 of 7800 → 21. */
export const percentOff = (price: IMoney, compareAt: IMoney) => Math.round((1 - price.amount / compareAt.amount) * 100);
