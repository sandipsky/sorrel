import { useState } from 'react';
import { useForm, useWatch, type FieldValues, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Checkbox, HrefLink, Icon, Skeleton } from '@/components/ui';
import { applyFieldErrors, formatMoney, toApiError } from '@/lib';
import type { IApiError, ICart, IPaymentMethodId } from '@/types';
import {
  billingSchema,
  cardSchema,
  type IAddressValues,
  type IBillingValues,
  type ICardValues,
} from '../checkout.schemas';
import { usePaymentMethods, useSetAddress } from '../checkout.query';
import { useCheckoutDraft } from '../checkout.store';
import type { ICardDetails, ICheckoutStep } from '../checkout.types';
import { availableProviders, providerFor } from '../payments';
import { AddressFields } from './AddressFields';
import { toAddressValues } from '../regions';
import { PaymentMethods } from './PaymentMethods';

export interface IPaymentStepProps {
  cart: ICart;
  /** Places the order and takes it through payment. Throws the API's refusal. */
  onPay: (method: IPaymentMethodId, card?: ICardDetails) => Promise<void>;
  /** The server says an earlier step is missing: reopen it. */
  onIncomplete: (step: ICheckoutStep) => void;
  onBack: () => void;
}

const EMPTY_ADDRESS: IAddressValues = {
  firstName: '',
  lastName: '',
  line1: '',
  line2: '',
  city: '',
  region: '',
  postalCode: '',
  country: 'US',
  phone: '',
};

/** handleSubmit as a promise: the validated values, or undefined when the form is showing errors. */
const validated = <T extends FieldValues>(form: UseFormReturn<T>) =>
  new Promise<T | undefined>((resolve) => {
    void form.handleSubmit(resolve, () => resolve(undefined))();
  });

/** Step 3: how to pay, the billing address, and the pay button. */
export const PaymentStep = ({ cart, onPay, onIncomplete, onBack }: IPaymentStepProps) => {
  const methods = usePaymentMethods();
  const draft = useCheckoutDraft();
  const setAddress = useSetAddress();
  const [chosen, setChosen] = useState<IPaymentMethodId | null>(draft.paymentMethod);
  const [billingSame, setBillingSame] = useState(cart.billingAddress ? false : draft.billingSame);
  const [error, setError] = useState<IApiError | null>(null);
  const [busy, setBusy] = useState(false);

  const shipping = cart.shippingAddress;
  const cardForm = useForm<ICardValues>({
    resolver: zodResolver(cardSchema),
    defaultValues: { number: '', expiry: '', cvc: '', name: shipping ? `${shipping.firstName} ${shipping.lastName}` : '' },
    mode: 'onTouched',
  });
  const billingForm = useForm<IBillingValues>({
    resolver: zodResolver(billingSchema),
    defaultValues: {
      billing: cart.billingAddress
        ? toAddressValues(cart.billingAddress)
        : { ...EMPTY_ADDRESS, ...(draft.billing as Partial<IAddressValues> | null) },
    },
    mode: 'onTouched',
  });
  const billingCountry = useWatch({ control: billingForm.control, name: 'billing.country' });

  const available = availableProviders(methods.data ?? []);
  const method = available.find((p) => p.method.id === chosen)?.method.id ?? available[0]?.method.id;
  const provider = method ? providerFor(method) : undefined;
  const blocked = cart.lines.some((l) => l.notice === 'sold_out');
  const total = formatMoney(cart.totals.total);

  const choose = (id: IPaymentMethodId) => {
    setChosen(id);
    draft.setPaymentMethod(id);
  };

  const pay = async () => {
    if (!method || !provider || !shipping) return;
    setError(null);

    // The resolver has already tidied the card number to digits.
    const card: ICardDetails | undefined = provider.collectsCard ? await validated(cardForm) : undefined;
    if (provider.collectsCard && !card) return;

    setBusy(true);
    try {
      if (!billingSame) {
        const values = await validated(billingForm);
        if (!values) return;
        const { billing } = values;
        draft.setBilling(false, billing);
        try {
          await setAddress.mutateAsync({ shipping, billing });
        } catch (e) {
          const apiError = toApiError(e);
          if (!applyFieldErrors(billingForm.setError, apiError)) setError(apiError);
          return;
        }
      } else if (cart.billingAddress) {
        await setAddress.mutateAsync({ shipping }); // back to "same as delivery"
      }

      await onPay(method, card);
    } catch (e) {
      const apiError = toApiError(e);
      if (apiError.code === 'checkout_incomplete') {
        const fields = apiError.fields ?? {};
        onIncomplete(fields.contact || fields.address ? 'details' : 'shipping');
        return;
      }
      if (apiError.code === 'payment_method_unavailable') void methods.refetch();
      setError(apiError);
    } finally {
      setBusy(false);
    }
  };

  if (methods.isPending) return <Skeleton height={220} />;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void pay();
      }}
      noValidate
    >
      <p className="small muted mb-4 co-step-note">
        <Icon name="lock" size="sm" /> All transactions are encrypted. We never see or store your full card number.
      </p>

      {methods.isError ? (
        <Alert tone="danger" role="alert">
          {toApiError(methods.error).message}
        </Alert>
      ) : (
        <PaymentMethods methods={methods.data} value={method} onChange={choose} cardForm={cardForm} />
      )}

      <h3 className="h5 mt-8 mb-4">Billing address</h3>
      <Checkbox
        label="Same as delivery address"
        checked={billingSame}
        onChange={(e) => {
          setBillingSame(e.target.checked);
          draft.setBilling(e.target.checked);
        }}
      />
      {!billingSame && (
        <div className="mt-4">
          <AddressFields
            section="billing"
            withPhone={false}
            register={(field) => billingForm.register(`billing.${field}`)}
            errors={billingForm.formState.errors.billing}
            country={billingCountry}
          />
        </div>
      )}

      {blocked && (
        <Alert tone="warning" role="alert" className="mt-6">
          Something in your bag has sold out.{' '}
          <HrefLink className="link" href="/cart">
            Review your bag
          </HrefLink>{' '}
          to continue.
        </Alert>
      )}
      {error && (
        <Alert tone="danger" role="alert" className="mt-6">
          {error.message}{' '}
          {error.code === 'out_of_stock' && (
            <HrefLink className="link" href="/cart">
              Review your bag
            </HrefLink>
          )}
        </Alert>
      )}

      <div className="co-step-actions pay">
        <Button type="submit" size="lg" block icon="lock" loading={busy} disabled={blocked || !provider}>
          {provider ? provider.actionLabel(total) : 'Pay'}
        </Button>
        <p className="small muted text-center">
          By placing your order you agree to our{' '}
          <HrefLink className="link" href="/pages/terms">
            Terms of Sale
          </HrefLink>{' '}
          and{' '}
          <HrefLink className="link" href="/pages/privacy">
            Privacy Policy
          </HrefLink>
          .
        </p>
        <button type="button" className="link small" onClick={onBack}>
          Back to shipping
        </button>
      </div>
    </form>
  );
};
