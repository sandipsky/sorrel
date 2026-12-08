import { useEffect, useState } from 'react';
import { Alert, Spinner } from '@/components/ui';
import { formatMoney } from '@/lib';
import type { IOrder } from '@/types';

/** How long before "this is taking longer than usual" (PAY-05). The mock gateway's webhook takes 1.5 s. */
const SLOW_MS = 15_000;

export interface IPaymentProcessingProps {
  order: IOrder;
  /** Offered once it's slow: start a fresh payment. */
  onRetry: () => void;
}

/** While the gateway confirms: the page polls the order status until it leaves pending_payment. */
export const PaymentProcessing = ({ order, onRetry }: IPaymentProcessingProps) => {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(id);
  }, []);

  const sent = order.payment.status === 'processing';

  return (
    <div className="pay-body center">
      <Spinner label="Confirming your payment" />
      <h1 className="h3">Confirming your payment…</h1>
      <p className="muted">
        This usually takes a few seconds.
        <br />
        <strong>Please don’t close or refresh this page.</strong>
      </p>
      <ul className="pay-progress">
        <li className="is-done">Order {order.number} placed</li>
        <li className={sent ? 'is-done' : 'is-active'}>
          {order.payment.method === 'card' ? 'Card details sent' : 'Payment approved'}
        </li>
        <li className={sent ? 'is-active' : undefined}>Authorising {formatMoney(order.totals.total)}</li>
      </ul>
      {slow && (
        <Alert tone="info" className="pay-note" title="This is taking longer than usual.">
          Your order is saved. We’ll email <strong>{order.email}</strong> as soon as the payment is confirmed, so
          there’s no need to pay again.{' '}
          <button type="button" className="link" onClick={onRetry}>
            Try a different payment method
          </button>
        </Alert>
      )}
    </div>
  );
};
