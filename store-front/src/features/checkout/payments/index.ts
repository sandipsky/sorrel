import type { IPaymentMethodId } from '@/types';
import type { IPaymentMethod } from '../checkout.types';
import { cardProvider } from './card';
import { codProvider } from './cod';
import type { IPaymentProvider } from './payment.types';
import { paypalProvider } from './paypal';
import { walletProvider } from './wallet';

export type { IPaymentOutcome, IPaymentProvider } from './payment.types';

const PROVIDERS: Record<IPaymentMethodId, IPaymentProvider> = {
  card: cardProvider,
  paypal: paypalProvider,
  wallet: walletProvider,
  cod: codProvider,
};

export const providerFor = (id: IPaymentMethodId) => PROVIDERS[id];

/** The providers the store has switched on, in the API's order, with its labels. */
export const availableProviders = (methods: IPaymentMethod[]) =>
  methods.filter((m) => m.id in PROVIDERS).map((m) => ({ method: m, provider: PROVIDERS[m.id] }));

/** Where redirect providers send the shopper back to. */
export const paymentReturnUrl = () => `${window.location.origin}/checkout/payment`;
export { usePayOrder } from './usePayOrder';
