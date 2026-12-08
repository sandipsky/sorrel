import type { IStatusTone, ITrackerStep } from '@/components/ui';
import { formatDate } from '@/lib';
import type { IAddress, IOrder, IOrderPayment } from '@/types';
import { countryName, regionName } from '@/features/checkout';

const dayMonth = (iso: string) => formatDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });

const eventAt = (order: IOrder, kind: string) => order.timeline.find((e) => e.kind === kind)?.at;

export const returnRequested = (order: IOrder) => order.timeline.some((e) => e.kind === 'return_requested');

/** The pill on an order: its one customer-facing status, in words and a colour. */
export const orderStatus = (order: IOrder): { label: string; tone: IStatusTone } => {
  switch (order.status) {
    case 'pending_payment':
      return { label: 'Awaiting payment', tone: 'warning' };
    case 'confirmed':
      return { label: 'Being prepared', tone: 'info' };
    case 'shipped':
      return { label: 'On its way', tone: 'info' };
    case 'delivered': {
      if (returnRequested(order)) return { label: 'Return requested', tone: 'warning' };
      const at = eventAt(order, 'deliver');
      return { label: at ? `Delivered ${formatDate(at, { day: 'numeric', month: 'short' })}` : 'Delivered', tone: 'success' };
    }
    case 'cancelled':
      return { label: 'Cancelled', tone: 'neutral' };
    case 'refunded':
      return { label: 'Refunded', tone: 'neutral' };
  }
};

/** Still on its way to the customer: worth showing the tracker for. */
export const inProgress = (order: IOrder) => ['pending_payment', 'confirmed', 'shipped'].includes(order.status);

/** The mockup's four-stop `.tracker`. Dates come from the order's timeline where it has them. */
export const trackerSteps = (order: IOrder): ITrackerStep[] => {
  const placed = eventAt(order, 'placed') ?? order.placedAt;
  const shipped = eventAt(order, 'ship');
  const delivered = eventAt(order, 'deliver');
  const stage = { pending_payment: 0, confirmed: 1, shipped: 2, delivered: 4, cancelled: -1, refunded: 4 }[order.status];
  const state = (i: number): ITrackerStep['state'] => (i < stage ? 'done' : i === stage ? 'current' : 'todo');

  return [
    { label: 'Confirmed', detail: order.status === 'pending_payment' ? 'Awaiting payment' : dayMonth(placed), state: state(0) },
    { label: 'Packed', detail: shipped ? dayMonth(shipped) : stage === 1 ? 'Getting it ready' : undefined, state: state(1) },
    {
      label: 'On its way',
      detail: shipped ? (order.tracking?.carrier ?? dayMonth(shipped)) : undefined,
      state: state(2),
    },
    {
      label: 'Delivered',
      detail: delivered ? dayMonth(delivered) : order.shippingMethod.description,
      state: stage >= 3 ? 'done' : 'todo',
    },
  ];
};

const BRANDS: Record<string, string> = { visa: 'Visa', mastercard: 'Mastercard', amex: 'Amex', discover: 'Discover' };

export const paymentLabel = (payment: IOrderPayment) => {
  switch (payment.method) {
    case 'card':
      return payment.last4
        ? `${BRANDS[payment.brand ?? ''] ?? 'Card'} •••• ${payment.last4}`
        : 'Card';
    case 'paypal':
      return 'PayPal';
    case 'wallet':
      return 'Apple Pay or Google Pay';
    case 'cod':
      return 'Cash on delivery';
  }
};

/** An address as lines: name, street, "Portland, Oregon 97210", country. */
export const addressLines = (address: IAddress) => [
  `${address.firstName} ${address.lastName}`,
  [address.line1, address.line2].filter(Boolean).join(', '),
  `${address.city}, ${regionName(address.country, address.region)} ${address.postalCode}`,
  countryName(address.country),
];
