import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Checkbox, Field, FormGrid, HrefLink, Input, Select } from '@/components/ui';
import { applyFieldErrors, toApiError } from '@/lib';
import type { IAddress } from '@/types';
import { detailsSchema, type IDetailsValues } from '../checkout.schemas';
import { useSetAddress, useSetContact } from '../checkout.query';
import { useCheckoutDraft } from '../checkout.store';
import { addressLine, toAddressValues } from '../regions';
import { AddressFields } from './AddressFields';

export interface IContactAndDeliveryProps {
  defaultValues: IDetailsValues;
  /** The signed-in customer's address book. */
  savedAddresses: IAddress[];
  isSignedIn: boolean;
  onDone: () => void;
}

/** Step 1: email, the newsletter opt-in and the delivery address. Saved to the bag on "Continue". */
export const ContactAndDelivery = ({ defaultValues, savedAddresses, isSignedIn, onDone }: IContactAndDeliveryProps) => {
  const form = useForm<IDetailsValues>({ resolver: zodResolver(detailsSchema), defaultValues, mode: 'onTouched' });
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = form;
  const country = useWatch({ control, name: 'shipping.country' });
  const setContact = useSetContact();
  const setAddress = useSetAddress();
  const saveDraft = useCheckoutDraft((s) => s.setDetails);
  const [formError, setFormError] = useState<string>();

  // Keep a draft as the shopper types, so a reload or a trip back to the bag loses nothing.
  useEffect(() => form.subscribe({ formState: { values: true }, callback: ({ values }) => saveDraft(values) }), [form, saveDraft]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(undefined);
    try {
      await setContact.mutateAsync({ email: values.email, marketing: values.marketing });
      await setAddress.mutateAsync({ shipping: values.shipping });
      onDone();
    } catch (e) {
      const apiError = toApiError(e);
      if (!applyFieldErrors(setError, apiError)) setFormError(apiError.message);
    }
  });

  const applySaved = (index: string) => {
    const address = savedAddresses[Number(index)];
    if (address) reset({ ...getValues(), shipping: toAddressValues(address) }, { keepDefaultValues: true });
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="row row--between row--baseline mb-4">
        <h3 className="h5">Contact</h3>
        {!isSignedIn && (
          <p className="small muted">
            Have an account?{' '}
            <HrefLink className="link" href="/login?redirect=/checkout">
              Sign in
            </HrefLink>
          </p>
        )}
      </div>
      <FormGrid>
        <Field
          label="Email"
          hint="For your receipt and delivery updates. No account needed."
          error={errors.email?.message}
          className="form-grid-full"
        >
          <Input type="email" inputMode="email" autoComplete="email" {...register('email')} />
        </Field>
        <Checkbox className="form-grid-full" label="Email me about new collections and restocks" {...register('marketing')} />
      </FormGrid>

      <h3 className="h5 mt-8 mb-4">Delivery address</h3>
      {savedAddresses.length > 0 && (
        <Field label="Saved addresses" className="co-saved">
          <Select defaultValue="" onChange={(e) => applySaved(e.target.value)}>
            <option value="" disabled>
              Choose a saved address…
            </option>
            {savedAddresses.map((a, i) => (
              <option key={a.id ?? i} value={i}>
                {a.firstName} {a.lastName} — {addressLine(a)}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <AddressFields
        register={(field) => register(`shipping.${field}`)}
        errors={errors.shipping}
        country={country}
      />

      {formError && (
        <Alert tone="danger" role="alert" className="mt-6">
          {formError}
        </Alert>
      )}
      <div className="co-step-actions">
        <Button type="submit" size="lg" loading={isSubmitting}>
          Continue to shipping
        </Button>
      </div>
    </form>
  );
};
