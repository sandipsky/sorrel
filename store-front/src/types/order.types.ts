import type { IAddress } from './address.types';
import type { ITotals } from './cart.types';
import type { IMoney } from './money.types';
import type { IImage } from './product.types';

/** The one status a customer sees, derived by the API from payment and fulfilment. */
export type IOrderStatus = 'pending_payment' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

export type IPaymentMethodId = 'card' | 'paypal' | 'wallet' | 'cod';

/** A line as it was when the order was placed: later price changes don't touch it. */
export interface IOrderLine {
  id: string;
  variantId: string;
  productId: string;
  productSlug: string;
  name: string;
  colorName: string;
  size: string;
  sku: string;
  image: IImage | null;
  quantity: number;
  unitPrice: IMoney;
  compareAtPrice: IMoney | null;
  lineTotal: IMoney;
}

export interface IOrderPayment {
  method: IPaymentMethodId;
  status: 'pending' | 'processing' | 'paid' | 'failed' | 'refunded';
  brand: string | null;
  last4: string | null;
  failureReason: string | null;
}

export interface IOrderEvent {
  kind: string;
  title: string;
  at: string;
}

export interface IOrder {
  id: string;
  number: string;
  status: IOrderStatus;
  email: string;
  customerId: string | null;
  lines: IOrderLine[];
  shippingAddress: IAddress;
  billingAddress: IAddress;
  shippingMethod: { id: string; name: string; description: string; price: IMoney };
  payment: IOrderPayment;
  totals: ITotals;
  promoCode: string | null;
  tracking: { carrier: string; number: string; url: string } | null;
  /** Newest first. */
  timeline: IOrderEvent[];
  canReturn: boolean;
  placedAt: string;
  /** Only on the response that placed the order: lets a guest read it later (?token=). */
  guestToken?: string;
}
