import type { IAddress, IOrder, IPaymentMethodId } from '@/types';

/** GET /checkout/payment-methods: the methods enabled for this store. */
export interface IPaymentMethod {
  id: IPaymentMethodId;
  label: string;
  description: string;
}

/** What the browser must do after the order exists (API §2.5). */
export type ICheckoutNext =
  | { type: 'confirmed' }
  | { type: 'client_secret'; provider: string; clientSecret: string; confirmUrl: string }
  | { type: 'redirect'; provider: string; url: string };

/** POST /checkout/complete and POST /orders/{number}/retry-payment. `order.guestToken` is always present here. */
export interface ICheckoutResult {
  order: IOrder;
  next: ICheckoutNext;
}

export interface IContactBody {
  email: string;
  marketing: boolean;
}

export interface IAddressBody {
  shipping: IAddress;
  /** Left out when billing is the same as delivery. */
  billing?: IAddress;
}

export interface IPayBody {
  paymentMethod: IPaymentMethodId;
  /** Where a redirect provider sends the shopper back: /checkout/payment. */
  returnUrl: string;
}

export type ICheckoutStep = 'details' | 'shipping' | 'payment';

/** Typed into the stand-in for the gateway's hosted card fields. Never stored (CHK-07). */
export interface ICardDetails {
  number: string;
  expiry: string;
  cvc: string;
  name: string;
}
