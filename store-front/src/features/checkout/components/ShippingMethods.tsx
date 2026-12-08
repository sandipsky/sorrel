import { useEffect, useState } from 'react';
import { Alert, Button, Icon, OptionCard, OptionGroup, Skeleton } from '@/components/ui';
import { formatDateRange, formatMoney, toApiError } from '@/lib';
import type { ICart } from '@/types';
import { useSetShippingMethod, useShippingMethods } from '../checkout.query';

export interface IShippingMethodsProps {
  cart: ICart;
  onDone: () => void;
  onBack: () => void;
}

/** Step 2: delivery methods for the address and bag, each with its price and dates. Saved as soon as one is picked. */
export const ShippingMethods = ({ cart, onDone, onBack }: IShippingMethodsProps) => {
  const methods = useShippingMethods(true);
  const setMethod = useSetShippingMethod();
  const [error, setError] = useState<string>();
  const list = methods.data ?? [];
  // Show the choice at once; the bag (and its totals) follows when the server answers.
  const value = (setMethod.isPending ? setMethod.variables : undefined) ?? cart.shippingMethod?.id ?? list[0]?.id;

  // The first method shows as chosen; save it straight away so the summary's shipping and total match the screen.
  const firstId = list[0]?.id;
  const hasMethod = !!cart.shippingMethod;
  const { mutate: saveMethod, isIdle } = setMethod;
  useEffect(() => {
    if (!hasMethod && firstId && isIdle) saveMethod(firstId);
  }, [hasMethod, firstId, isIdle, saveMethod]);

  const choose = (id: string) => {
    setError(undefined);
    setMethod.mutate(id, { onError: (e) => setError(toApiError(e).message) });
  };

  const onContinue = async () => {
    if (!value) return;
    setError(undefined);
    try {
      if (cart.shippingMethod?.id !== value) await setMethod.mutateAsync(value);
      onDone();
    } catch (e) {
      setError(toApiError(e).message);
    }
  };

  if (methods.isPending) {
    return (
      <div className="stack stack-3" aria-busy="true">
        <Skeleton height={72} />
        <Skeleton height={72} />
        <Skeleton height={72} />
      </div>
    );
  }

  if (methods.isError) {
    return (
      <Alert tone="danger" role="alert">
        {toApiError(methods.error).message}{' '}
        <button type="button" className="link" onClick={() => void methods.refetch()}>
          Try again
        </button>
      </Alert>
    );
  }

  return (
    <>
      <OptionGroup name="shipping-method" label="Shipping method" value={value} onChange={choose}>
        {list.map((m) => (
          <OptionCard
            key={m.id}
            value={m.id}
            title={m.name}
            description={`Arrives ${formatDateRange(m.estimatedDelivery.from, m.estimatedDelivery.to)} · ${m.description}`}
            end={<span className="num">{formatMoney(m.price, { free: 'Free' })}</span>}
          />
        ))}
      </OptionGroup>
      <p className="small muted mt-4 co-step-note">
        <Icon name="leaf" size="sm" /> All deliveries are carbon-neutral and plastic-free.
      </p>
      {error && (
        <Alert tone="danger" role="alert" className="mt-6">
          {error}
        </Alert>
      )}
      <div className="co-step-actions">
        <Button size="lg" loading={setMethod.isPending} disabled={!value} onClick={() => void onContinue()}>
          Continue to payment
        </Button>
        <button type="button" className="link small" onClick={onBack}>
          Back to details
        </button>
      </div>
    </>
  );
};
