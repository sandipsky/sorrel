import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { DeepPartial } from 'react-hook-form';
import { STORAGE_KEYS } from '@/constants';
import type { IPaymentMethodId } from '@/types';
import type { IAddressValues, IDetailsValues } from './checkout.schemas';

interface ICheckoutDraftState {
  details: DeepPartial<IDetailsValues> | null;
  billingSame: boolean;
  billing: DeepPartial<IAddressValues> | null;
  paymentMethod: IPaymentMethodId | null;
  setDetails: (details: DeepPartial<IDetailsValues>) => void;
  setBilling: (billingSame: boolean, billing?: DeepPartial<IAddressValues> | null) => void;
  setPaymentMethod: (method: IPaymentMethodId) => void;
  clear: () => void;
}

const EMPTY = { details: null, billingSame: true, billing: null, paymentMethod: null };

/**
 * The checkout form while it's being filled in, so a reload or a trip back to the bag loses
 * nothing. sessionStorage: it dies with the tab. Card details are never put here (CHK-07).
 */
export const useCheckoutDraft = create<ICheckoutDraftState>()(
  persist(
    (set) => ({
      ...EMPTY,
      setDetails: (details) => set({ details }),
      setBilling: (billingSame, billing) => set((s) => ({ billingSame, billing: billing ?? s.billing })),
      setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
      clear: () => set(EMPTY),
    }),
    { name: STORAGE_KEYS.checkoutDraft, storage: createJSONStorage(() => sessionStorage) },
  ),
);
