/** An amount in the currency's smallest unit (cents), never a decimal: { amount: 18900, currency: 'USD' } is $189. */
export interface IMoney {
  amount: number;
  currency: string;
}
