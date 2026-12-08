import type { UseFormReturn } from 'react-hook-form';
import { Field, FormGrid, Icon, Input } from '@/components/ui';
import { config } from '@/config/env';
import type { ICardValues } from '../checkout.schemas';

/** 4242 4242 4242 4242 as you type. */
const groupDigits = (value: string) =>
  value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

/** 12 / 28 as you type. */
const formatExpiry = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits;
};

/**
 * The stand-in for the gateway's hosted card fields (plan §6.3). In production these are the
 * gateway's iframes and the number never reaches our page. Not part of the saved draft.
 */
export const CardFields = ({ form }: { form: UseFormReturn<ICardValues> }) => {
  const {
    register,
    setValue,
    formState: { errors },
  } = form;
  const number = register('number');
  const expiry = register('expiry');

  // Test cards from the mock gateway; hidden in production builds.
  const testCard =
    config.app.env !== 'prod' ? (
      <button
        type="button"
        className="link small"
        onClick={() => {
          setValue('number', '4242 4242 4242 4242', { shouldValidate: true });
          setValue('expiry', '12 / 30', { shouldValidate: true });
          setValue('cvc', '123', { shouldValidate: true });
        }}
      >
        Use test card
      </button>
    ) : undefined;

  return (
    <FormGrid>
      <Field label="Card number" labelAside={testCard} error={errors.number?.message} className="form-grid-full">
        <Input
          className="num"
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="1234 1234 1234 1234"
          maxLength={19}
          trailing={<Icon name="card" />}
          {...number}
          onChange={(e) => {
            e.target.value = groupDigits(e.target.value);
            void number.onChange(e);
          }}
        />
      </Field>
      <Field label="Expiry date" error={errors.expiry?.message}>
        <Input
          className="num"
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM / YY"
          maxLength={7}
          {...expiry}
          onChange={(e) => {
            e.target.value = formatExpiry(e.target.value);
            void expiry.onChange(e);
          }}
        />
      </Field>
      <Field label="Security code" error={errors.cvc?.message} hint="3 digits on the back, or 4 on the front for Amex.">
        <Input className="num" inputMode="numeric" autoComplete="cc-csc" placeholder="CVC" maxLength={4} {...register('cvc')} />
      </Field>
      <Field label="Name on card" error={errors.name?.message} className="form-grid-full">
        <Input autoComplete="cc-name" {...register('name')} />
      </Field>
    </FormGrid>
  );
};
