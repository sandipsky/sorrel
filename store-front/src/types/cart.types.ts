import type { IAddress } from './address.types';
import type { IMoney } from './money.types';
import type { IImage } from './product.types';

/** Why a line needs attention. `price_changed`: the price moved since the line was added. */
export type ICartLineNotice = 'sold_out' | 'price_changed' | 'low_stock' | null;

export interface ICartLine {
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
  /** The most this line can hold: stock, capped at the per-line limit. */
  maxQuantity: number;
  notice: ICartLineNotice;
}

/** Every figure the bag, checkout and order show. The server works these out; the app never adds anything up. */
export interface ITotals {
  subtotal: IMoney;
  discount: IMoney;
  /** null until a delivery method is chosen. */
  shipping: IMoney | null;
  tax: IMoney;
  /** True until there is a delivery address to tax against. */
  taxIsEstimate: boolean;
  fees: { label: string; amount: IMoney }[];
  total: IMoney;
  itemCount: number;
  freeShippingRemaining: IMoney;
}

export interface IShippingMethod {
  id: string;
  name: string;
  description: string;
  price: IMoney;
  /** ISO dates (YYYY-MM-DD). */
  estimatedDelivery: { from: string; to: string };
}

export interface ICart {
  id: string;
  lines: ICartLine[];
  promoCode: string | null;
  giftNote: string;
  orderNote: string;
  email: string | null;
  shippingAddress: IAddress | null;
  billingAddress: IAddress | null;
  shippingMethod: IShippingMethod | null;
  totals: ITotals;
  updatedAt: string;
}
