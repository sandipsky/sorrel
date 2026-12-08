import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { MinimalFooter } from '@/components/layout';
import { Alert, Button, EmptyState, Spinner, Steps } from '@/components/ui';
import { useCustomer } from '@/features/auth';
import { cartKeys, useCart } from '@/features/cart';
import { formatDateRange, formatMoney, statusOf, toApiError } from '@/lib';
import type { ICart, ICustomer, IPaymentMethodId } from '@/types';
import { usePageTitle } from '@/features/content';
import type { IDetailsValues } from '../checkout.schemas';
import { useCompleteCheckout } from '../checkout.query';
import { useCheckoutDraft } from '../checkout.store';
import type { ICardDetails, ICheckoutStep } from '../checkout.types';
import { paymentReturnUrl, usePayOrder } from '../payments';
import { CheckoutStep } from './CheckoutStep';
import { addressLine, toAddressValues } from '../regions';
import { ContactAndDelivery } from './ContactAndDelivery';
import { MobileSummaryBar } from './MobileSummaryBar';
import { OrderSummary } from './OrderSummary';
import { PaymentStep } from './PaymentStep';
import { ShippingMethods } from './ShippingMethods';
import './Checkout.scss';

const STEPS: ICheckoutStep[] = ['details', 'shipping', 'payment'];

/** Where to open: the first step the bag doesn't have an answer for yet. */
const firstOpenStep = (cart: ICart): ICheckoutStep =>
  !cart.email || !cart.shippingAddress ? 'details' : !cart.shippingMethod ? 'shipping' : 'payment';

/** The draft wins over the bag (it may hold unsaved typing), and the bag over the account's details. */
const detailsDefaults = (
  cart: ICart,
  customer: ICustomer | null,
  draft: ReturnType<typeof useCheckoutDraft.getState>['details'],
): IDetailsValues => {
  const saved = customer?.addresses.find((a) => a.isDefault) ?? customer?.addresses[0];
  const base = cart.shippingAddress ?? saved;
  return {
    email: draft?.email ?? cart.email ?? customer?.email ?? '',
    marketing: draft?.marketing ?? false,
    shipping: {
      firstName: customer?.firstName ?? '',
      lastName: customer?.lastName ?? '',
      line1: '',
      line2: '',
      city: '',
      region: '',
      postalCode: '',
      country: 'US',
      phone: '',
      ...(base ? toAddressValues(base) : {}),
      ...(draft?.shipping as Partial<IDetailsValues['shipping']> | undefined),
    },
  };
};

/**
 * Places the order and takes it through payment. One Idempotency-Key per attempt: a retry after
 * a timeout reuses it (same order, no double charge); a refusal (4xx) means nothing was placed,
 * so the next attempt gets a fresh key.
 */
const usePlaceOrder = () => {
  const queryClient = useQueryClient();
  const complete = useCompleteCheckout();
  const payOrder = usePayOrder();
  const clearDraft = useCheckoutDraft((s) => s.clear);
  const attemptKey = useRef<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);

  const place = async (method: IPaymentMethodId, card?: ICardDetails) => {
    attemptKey.current ??= crypto.randomUUID();
    try {
      const result = await complete.mutateAsync({
        paymentMethod: method,
        returnUrl: paymentReturnUrl(),
        idempotencyKey: attemptKey.current,
      });
      attemptKey.current = null;
      clearDraft();
      const outcome = await payOrder(result, method, card);
      if (outcome === 'redirecting') setRedirecting(true);
      // The server emptied the bag. Refetched only now, so checkout doesn't flash "Your bag is empty" first.
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
    } catch (e) {
      const status = statusOf(e);
      if (status && status < 500) attemptKey.current = null;
      throw e;
    }
  };

  return { place, redirecting };
};

const CheckoutFlow = ({
  cart,
  customer,
  onPay,
}: {
  cart: ICart;
  customer: ICustomer | null;
  onPay: (method: IPaymentMethodId, card?: ICardDetails) => Promise<void>;
}) => {
  const draft = useCheckoutDraft((s) => s.details);
  const [step, setStep] = useState<ICheckoutStep>(() => firstOpenStep(cart));
  const [summaryOpen, setSummaryOpen] = useState(false);
  const current = STEPS.indexOf(step);
  const stateOf = (s: ICheckoutStep) => {
    const i = STEPS.indexOf(s);
    return i < current ? 'done' : i === current ? 'current' : 'upcoming';
  };

  const go = (next: ICheckoutStep) => {
    setStep(next);
    // Bring the newly opened step into view once it has rendered.
    requestAnimationFrame(() =>
      document.getElementById(`co-step-${STEPS.indexOf(next) + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  };

  const address = cart.shippingAddress;
  const method = cart.shippingMethod;

  return (
    <div className="checkout">
      <MobileSummaryBar total={cart.totals.total} open={summaryOpen} onToggle={() => setSummaryOpen((o) => !o)} />

      <div className="checkout-main">
        <div className="checkout-inner">
          <Steps
            steps={[{ label: 'Bag', href: '/cart' }, { label: 'Details' }, { label: 'Shipping' }, { label: 'Payment' }]}
            current={current + 1}
          />
          <h1 className="visually-hidden">Checkout</h1>

          <div className="checkout-form">
            <CheckoutStep
              index={1}
              title="Contact & delivery"
              state={stateOf('details')}
              onEdit={() => go('details')}
              summary={
                address && (
                  <>
                    <strong>{cart.email}</strong>
                    <span>
                      {address.firstName} {address.lastName}, {addressLine(address)}
                    </span>
                  </>
                )
              }
            >
              <ContactAndDelivery
                // Read when the step opens (useForm keeps its own state after that). The draft holds the latest typing.
                defaultValues={detailsDefaults(cart, customer, draft)}
                savedAddresses={customer?.addresses ?? []}
                isSignedIn={!!customer}
                onDone={() => go('shipping')}
              />
            </CheckoutStep>

            <CheckoutStep
              index={2}
              title="Shipping method"
              state={stateOf('shipping')}
              onEdit={() => go('shipping')}
              summary={
                method && (
                  <>
                    <strong>
                      {method.name} · arrives {formatDateRange(method.estimatedDelivery.from, method.estimatedDelivery.to)}
                    </strong>
                    <span>{formatMoney(method.price, { free: 'Free' })}</span>
                  </>
                )
              }
            >
              <ShippingMethods cart={cart} onDone={() => go('payment')} onBack={() => go('details')} />
            </CheckoutStep>

            <CheckoutStep index={3} title="Payment" state={stateOf('payment')}>
              <PaymentStep cart={cart} onPay={onPay} onIncomplete={go} onBack={() => go('shipping')} />
            </CheckoutStep>
          </div>

          <MinimalFooter />
        </div>
      </div>

      <OrderSummary cart={cart} open={summaryOpen} />
    </div>
  );
};

/** /checkout: one page, three steps that open in turn, beside the order summary. */
export const CheckoutPage = () => {
  usePageTitle('Checkout');
  const { cart, query } = useCart();
  const { customer, isLoading: customerLoading } = useCustomer();
  const { place, redirecting } = usePlaceOrder();

  // The order is placed and the browser is on its way to PayPal (or a wallet).
  if (redirecting) {
    return (
      <div className="container checkout-placing" role="status">
        <Spinner label="Redirecting" />
        <h1 className="h3">Taking you to your payment provider…</h1>
        <p className="muted">You’ll approve the payment on their secure page, then come straight back here.</p>
      </div>
    );
  }

  if (query.isPending || customerLoading) {
    return (
      <div className="container checkout-placing">
        <Spinner label="Loading checkout" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="container section">
        <Alert tone="danger" role="alert" title="We couldn’t load your bag.">
          {toApiError(query.error).message}{' '}
          <button type="button" className="link" onClick={() => void query.refetch()}>
            Try again
          </button>
        </Alert>
      </div>
    );
  }

  if (!cart || cart.lines.length === 0) {
    return (
      <div className="container section">
        <EmptyState
          icon="bag"
          title="Your bag is empty"
          action={
            <Button href="/shop" size="lg">
              Continue shopping
            </Button>
          }
        >
          Add something to your bag, then come back here to check out.
        </EmptyState>
      </div>
    );
  }

  return <CheckoutFlow cart={cart} customer={customer} onPay={place} />;
};
