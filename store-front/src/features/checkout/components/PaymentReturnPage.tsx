import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Button, EmptyState, Spinner } from '@/components/ui';
import { statusOf, toApiError } from '@/lib';
import { usePageTitle } from '@/features/content';
import { useOrderStatus } from '../checkout.query';
import { PaymentDeclined, RetryPayment } from './PaymentDeclined';
import { PaymentProcessing } from './PaymentProcessing';
import './Payment.scss';

export interface IPaymentReturnPageProps {
  /** The order number, from the gateway's return URL or from checkout. */
  order?: string;
  token?: string;
}

/**
 * /checkout/payment: where card payments wait for the gateway, and where PayPal and wallets send
 * the shopper back. Polls the order until its payment settles, then shows the confirmation,
 * or the decline with a way to pay again.
 */
export const PaymentReturnPage = ({ order: number, token }: IPaymentReturnPageProps) => {
  usePageTitle('Confirming payment');
  const navigate = useNavigate();
  const status = useOrderStatus(number, token);
  const [retrying, setRetrying] = useState(false);
  const order = status.data;
  const failed = order?.payment.status === 'failed';
  const settled = !!order && order.status !== 'pending_payment' && !failed;

  useEffect(() => {
    if (!settled || !order) return;
    void navigate({
      to: '/order/$orderNumber/confirmed',
      params: { orderNumber: order.number },
      search: { token },
      replace: true,
    });
  }, [settled, order, token, navigate]);

  let body;
  if (!number || status.isError) {
    const missing = !number || statusOf(status.error) === 404;
    body = (
      <div className="pay-body center">
        <EmptyState
          icon="card"
          title={missing ? 'We couldn’t find that payment' : 'We couldn’t check your payment'}
          action={
            missing ? (
              <Button href="/cart">Back to your bag</Button>
            ) : (
              <Button onClick={() => void status.refetch()}>Try again</Button>
            )
          }
        >
          {missing
            ? 'The link may be incomplete. If you were charged, your confirmation email has a link to your order.'
            : toApiError(status.error).message}
        </EmptyState>
      </div>
    );
  } else if (!order || settled) {
    body = (
      <div className="pay-body center">
        <Spinner label="Loading" />
      </div>
    );
  } else if (failed) {
    body = <PaymentDeclined order={order} token={token} />;
  } else if (retrying) {
    body = (
      <div className="pay-body">
        <h1 className="h3">Pay another way</h1>
        <p className="muted">Your first attempt is cancelled when the new one starts.</p>
        <RetryPayment order={order} token={token} onCancel={() => setRetrying(false)} />
      </div>
    );
  } else {
    body = <PaymentProcessing key={order.payment.status} order={order} onRetry={() => setRetrying(true)} />;
  }

  return (
    <div className="pay">
      <div className="pay-wrap">
        <div className="pay-card" aria-live="polite">
          {body}
        </div>
      </div>
    </div>
  );
};
