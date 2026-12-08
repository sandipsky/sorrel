import type { IconName } from '@/components/ui';
import type { IPaymentMethodId } from '@/types';
import type { ICardDetails, ICheckoutNext } from '../checkout.types';

/** How the payment ended up once the provider has done its part. */
export type IPaymentOutcome =
  /** Nothing more to wait for: show the confirmation (cash on delivery). */
  | 'confirmed'
  /** Sent to the gateway; poll the order status until its webhook lands. */
  | 'processing'
  /** The browser is leaving for the provider's page, and will come back to /checkout/payment. */
  | 'redirecting';

/**
 * One way to pay (plan §6.3). The checkout page renders one OptionCard per provider the store
 * has switched on (GET /checkout/payment-methods), and hands the order's `next` step to `complete`.
 */
export interface IPaymentProvider {
  id: IPaymentMethodId;
  /** The pay button's words, given the formatted total. */
  actionLabel: (total: string) => string;
  /** Card marks at the option's end, or an icon. */
  marks?: string[];
  icon?: IconName;
  /** True when the page collects card details (the stand-in for the gateway's hosted fields). */
  collectsCard: boolean;
  /** Shown under the option while it is selected. */
  note?: string;
  complete: (next: ICheckoutNext, card?: ICardDetails) => Promise<IPaymentOutcome>;
}
