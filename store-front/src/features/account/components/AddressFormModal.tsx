import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Checkbox, Field, FormGrid, Input, Modal, Select } from '@/components/ui';
import { COUNTRIES, REGIONS, addressSchema, type IAddressValues, type ICountryCode } from '@/features/checkout';
import { applyFieldErrors, toApiError } from '@/lib';
import { toast } from '@/stores';
import type { IAddress } from '@/types';
import { useAddAddress, useUpdateAddress } from '../account.query';

const EMPTY: IAddressValues = {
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

const toValues = (address: IAddress): IAddressValues => ({
  firstName: address.firstName,
  lastName: address.lastName,
  line1: address.line1,
  line2: address.line2 ?? '',
  city: address.city,
  region: address.region,
  postalCode: address.postalCode,
  country: address.country === 'CA' ? 'CA' : 'US',
  phone: address.phone ?? '',
});

interface IAddressFormProps {
  address?: IAddress;
  /** The first address saved becomes the default whatever the box says (the API does the same). */
  isFirst: boolean;
  onDone: () => void;
}

const AddressForm = ({ address, isFirst, onDone }: IAddressFormProps) => {
  const add = useAddAddress();
  const update = useUpdateAddress();
  const [makeDefault, setMakeDefault] = useState(isFirst);
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<IAddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: address ? toValues(address) : EMPTY,
  });
  const country = useWatch({ control, name: 'country' }) as ICountryCode;
  const labels = COUNTRIES.find((c) => c.code === country) ?? COUNTRIES[0];

  const onSubmit = handleSubmit(async (values) => {
    setFailure(undefined);
    try {
      if (address?.id) await update.mutateAsync({ id: address.id, ...values, ...(makeDefault ? { isDefault: true } : {}) });
      else await add.mutateAsync({ ...values, isDefault: makeDefault });
      toast(address ? 'Address updated' : 'Address saved');
      onDone();
    } catch (e) {
      const apiError = toApiError(e);
      if (!applyFieldErrors(setError, apiError)) setFailure(apiError.message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      {failure && (
        <Alert tone="danger" role="alert" className="mb-6">
          {failure}
        </Alert>
      )}
      <FormGrid>
        <Field label="Country" error={errors.country?.message} className="form-grid-full">
          <Select
            autoComplete="country"
            {...register('country', { onChange: () => setValue('region', '', { shouldValidate: false }) })}
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="First name" error={errors.firstName?.message}>
          <Input autoComplete="given-name" {...register('firstName')} />
        </Field>
        <Field label="Last name" error={errors.lastName?.message}>
          <Input autoComplete="family-name" {...register('lastName')} />
        </Field>
        <Field label="Address" error={errors.line1?.message} className="form-grid-full">
          <Input autoComplete="address-line1" placeholder="Street and number" {...register('line1')} />
        </Field>
        <Field label="Apartment, suite, etc." optional error={errors.line2?.message} className="form-grid-full">
          <Input autoComplete="address-line2" {...register('line2')} />
        </Field>
        <Field label="City" error={errors.city?.message} className="form-grid-third">
          <Input autoComplete="address-level2" {...register('city')} />
        </Field>
        <Field label={labels.regionLabel} error={errors.region?.message} className="form-grid-third">
          <Select autoComplete="address-level1" {...register('region')}>
            <option value="" disabled>
              Choose
            </option>
            {REGIONS[country].map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={labels.postalLabel} error={errors.postalCode?.message} className="form-grid-third">
          <Input autoComplete="postal-code" {...register('postalCode')} />
        </Field>
        <Field
          label="Phone"
          optional
          hint="Only for delivery questions."
          error={errors.phone?.message}
          className="form-grid-full"
        >
          <Input type="tel" autoComplete="tel" {...register('phone')} />
        </Field>
      </FormGrid>
      {!address?.isDefault && !isFirst && (
        <Checkbox
          className="mt-6"
          label="Make this my default address"
          checked={makeDefault}
          onChange={(e) => setMakeDefault(e.target.checked)}
        />
      )}
      <div className="row wrap mt-8">
        <Button type="submit" loading={isSubmitting}>
          {address ? 'Save changes' : 'Save address'}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
};

export interface IAddressFormModalProps {
  open: boolean;
  onClose: () => void;
  /** Leave out to add a new address. */
  address?: IAddress;
  isFirst?: boolean;
}

/** The address form in a Modal: add a new address or edit a saved one. */
export const AddressFormModal = ({ open, onClose, address, isFirst = false }: IAddressFormModalProps) => (
  <Modal open={open} onClose={onClose} title={address ? 'Edit address' : 'Add an address'} width={640}>
    <AddressForm key={address?.id ?? 'new'} address={address} isFirst={isFirst} onDone={onClose} />
  </Modal>
);
