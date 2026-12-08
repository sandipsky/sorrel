import { useState, type FormEvent } from 'react';
import { Button, Field, Icon, Input } from '@/components/ui';
import { useCart } from '@/features/cart';
import { formatDiscount, toApiError } from '@/lib';
import { toast } from '@/stores';

/** "Gift card or discount code": applies a code to the bag, or shows the applied one with Remove. */
export const PromoCode = () => {
  const { cart, applyPromo, removePromo } = useCart();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();

  if (!cart) return null;

  if (cart.promoCode) {
    return (
      <div className="promo-applied" role="status">
        <Icon name="check-circle" size="sm" />
        <span>
          <strong>{cart.promoCode}</strong> applied
          {cart.totals.discount.amount > 0 && ` · ${formatDiscount(cart.totals.discount)}`}
        </span>
        <button
          type="button"
          className="link small"
          disabled={removePromo.isPending}
          onClick={() =>
            removePromo.mutate(undefined, {
              onError: (e) => toast(toApiError(e).message),
            })
          }
        >
          Remove<span className="visually-hidden"> code {cart.promoCode}</span>
        </button>
      </div>
    );
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = code.trim();
    if (!value) return setError('Enter a code.');
    setError(undefined);
    applyPromo.mutate(value, {
      onSuccess: (next) => {
        setCode('');
        toast(`Code ${next.promoCode ?? value.toUpperCase()} applied`);
      },
      onError: (e) => setError(toApiError(e).message),
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <Field label="Gift card or discount code" error={error}>
        <div className="input-join">
          <Input
            name="code"
            placeholder="Enter code"
            autoComplete="off"
            autoCapitalize="characters"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <Button variant="secondary" type="submit" loading={applyPromo.isPending}>
            Apply
          </Button>
        </div>
      </Field>
    </form>
  );
};
