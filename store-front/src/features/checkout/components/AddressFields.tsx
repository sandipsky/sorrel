import type { UseFormRegisterReturn } from 'react-hook-form';
import { Field, FormGrid, Icon, Input, Select } from '@/components/ui';
import type { IAddressValues } from '../checkout.schemas';
import { COUNTRIES, REGIONS, type ICountryCode } from '../regions';

type IAddressField = keyof IAddressValues;

export interface IAddressFieldsProps {
  /** register() for one of the address's fields, under whatever name the form keeps it. */
  register: (field: IAddressField) => UseFormRegisterReturn;
  errors?: Partial<Record<IAddressField, { message?: string }>>;
  /** The country picked, which decides the region list and the postal code's name. */
  country: string;
  /** "billing" for the billing address: prefixes the autocomplete tokens. */
  section?: 'shipping' | 'billing';
  /** Phone is asked for delivery only. */
  withPhone?: boolean;
}

/** The address form, as in mockup/checkout.html. Used for delivery and billing. */
export const AddressFields = ({ register, errors = {}, country, section = 'shipping', withPhone = true }: IAddressFieldsProps) => {
  const ac = (token: string) => `${section} ${token}`;
  const isCanada = country === 'CA';
  const regions = REGIONS[country as ICountryCode] ?? REGIONS.US;

  return (
    <FormGrid>
      <Field label="Country / region" error={errors.country?.message} className="form-grid-full">
        <Select autoComplete={ac('country')} {...register('country')}>
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="First name" error={errors.firstName?.message}>
        <Input autoComplete={ac('given-name')} {...register('firstName')} />
      </Field>
      <Field label="Last name" error={errors.lastName?.message}>
        <Input autoComplete={ac('family-name')} {...register('lastName')} />
      </Field>
      <Field label="Address" error={errors.line1?.message} className="form-grid-full">
        <Input
          leading={<Icon name="pin" size="sm" />}
          autoComplete={ac('address-line1')}
          placeholder="Street and number"
          {...register('line1')}
        />
      </Field>
      <Field label="Apartment, suite, etc." optional error={errors.line2?.message} className="form-grid-full">
        <Input autoComplete={ac('address-line2')} {...register('line2')} />
      </Field>
      <Field label="City" error={errors.city?.message} className="form-grid-third">
        <Input autoComplete={ac('address-level2')} {...register('city')} />
      </Field>
      <Field label={isCanada ? 'Province' : 'State'} error={errors.region?.message} className="form-grid-third">
        <Select autoComplete={ac('address-level1')} {...register('region')}>
          <option value="">Choose…</option>
          {regions.map((r) => (
            <option key={r.code} value={r.code}>
              {r.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={isCanada ? 'Postal code' : 'ZIP code'} error={errors.postalCode?.message} className="form-grid-third">
        <Input
          autoComplete={ac('postal-code')}
          inputMode={isCanada ? 'text' : 'numeric'}
          autoCapitalize="characters"
          {...register('postalCode')}
        />
      </Field>
      {withPhone && (
        <Field
          label="Phone"
          optional
          hint="Only used if the courier can’t find you."
          error={errors.phone?.message}
          className="form-grid-full"
        >
          <Input type="tel" inputMode="tel" autoComplete={ac('tel')} placeholder="(503) 555-0142" {...register('phone')} />
        </Field>
      )}
    </FormGrid>
  );
};
