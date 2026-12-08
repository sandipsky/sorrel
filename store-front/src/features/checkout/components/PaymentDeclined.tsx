import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, HrefLink, Icon, Skeleton } from '@/components/ui';
import { formatMoney, toApiError } from '@/lib';
import type { IOrder, IPaymentMethodId } from '@/types';
import { cardSchema, type ICardValues } from '../checkout.schemas';
import { usePaymentMethods, useRetryPayment } from '../checkout.query';
import type { ICardDetails } from '../checkout.types';
import { availableProviders, paymentReturnUrl, providerFor, usePayOrder } from '../payments';
import { PaymentMethods } from './PaymentMethods';

export interface IRetryPaymentProps {
  order: IOrder;
  token?: string;
  /** Leaves the retry form (only offered when the payment hasn't failed, just stalled). */
  onCancel?: () => void;
}

/** Pay again for an order whose payment failed or stalled: POST /orders/{number}/retry-payment. */
export const RetryPayment = ({ order, token, onCancel }: IRetryPaymentProps) => {
  const methods = usePaymentMethods();
  const retry = useRetryPayment();
  const payOrder = usePayOrder();
  const [chosen, setChosen] = useState<IPaymentMethodId>(order.payment.method);
  const [error, setError] = useState<string>();
  const [redirecting, setRedirecting] = useState(false);
  const cardForm = useForm<ICardValues>({
    resolver: zodResolver(cardSchema),
    defaultValues: {
      number: '',
      expiry: '',
      cvc: '',
      name: `${order.billingAddress.firstName} ${order.billingAddress.lastName}`,
    },
    mode: 'onTouched',
  });

  const available = availableProviders(methods.data ?? []);
  const method = available.find((p) => p.method.id === chosen)?.method.id ?? available[0]?.method.id;
  const provider = method ? providerFor(method) : undefined;

  const pay = (card?: ICardDetails) => {
    if (!method) return;
    setError(undefined);
    retry.mutate(
      { number: order.number, token, paymentMethod: method, returnUrl: paymentReturnUrl() },
      {
        onSuccess: async (result) => {
          const outcome = await payOrder(result, method, card);
          if (outcome === 'redirecting') setRedirecting(true);
        },
        onError: (e) => setError(toApiError(e).message),
      },
    );
  };

  const onSubmit = provider?.collectsCard ? cardForm.handleSubmit((card) => pay(card)) : undefined;

  if (redirecting) {
    return <p className="muted">Taking you to your payment provider…</p>;
  }

  return (
    <form
      className="pay-retry"
      onSubmit={(e) => {
        if (onSubmit) return void onSubmit(e);
        e.preventDefault();
        pay();
      }}
      noValidate
    >
      {methods.isPending ? (
        <Skeleton height={160} />
      ) : (
        <PaymentMethods methods={methods.data ?? []} value={method} onChange={setChosen} cardForm={cardForm} />
      )}
      {error && (
        <Alert tone="danger" role="alert">
          {error}
        </Alert>
      )}
      <Button type="submit" size="lg" block icon="lock" loading={retry.isPending} disabled={!provider}>
        {provider ? provider.actionLabel(formatMoney(order.totals.total)) : 'Try again'}
      </Button>
      {onCancel && (
        <button type="button" className="link small" onClick={onCancel}>
          Keep waiting instead
        </button>
      )}
    </form>
  );
};

/** The gateway said no. Nothing was charged; the order waits for another payment. */
export const PaymentDeclined = ({ order, token }: { order: IOrder; token?: string }) => (
  <div className="pay-body center">
    <div className="pay-icon danger" aria-hidden="true">
      <Icon name="close" size="xl" />
    </div>
    <h1 className="h3">That payment didn’t go through</h1>
    <p className="muted">
      {order.payment.failureReason ?? 'Your bank declined the payment.'} <strong>You haven’t been charged.</strong>
    </p>
    <Alert tone="danger" className="pay-note">
      <strong>What usually fixes it:</strong> check the card number and expiry, make sure there are enough funds, or
      approve the payment in your banking app. Or pay another way below.
    </Alert>
    <RetryPayment order={order} token={token} />
    <p className="small muted">
      Order <span className="num">{order.number}</span> ·{' '}
      <HrefLink className="link" href="/help">
        Contact support
      </HrefLink>
    </p>
  </div>
);
