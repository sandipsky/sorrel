import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Field, FormGrid, Input, Panel, PasswordInput, Select } from '@/components/ui';
import { PasswordStrength } from '@/features/auth';
import { applyFieldErrors, toApiError } from '@/lib';
import { toast } from '@/stores';
import type { ICustomer } from '@/types';
import { useChangeEmail, useChangePassword, useUpdateProfile } from '../account.query';
import {
  emailSchema,
  passwordSchema,
  profileSchema,
  type IEmailValues,
  type IPasswordValues,
  type IProfileValues,
} from '../account.schemas';

const TOP_SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];
const WAIST_SIZES = ['24', '26', '28', '30', '32', '34', '36', '38'];

/** Name and usual sizes: PATCH /me. */
export const ProfileForm = ({ customer }: { customer: ICustomer }) => {
  const update = useUpdateProfile();
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
    reset,
  } = useForm<IProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: customer.firstName,
      lastName: customer.lastName,
      tops: customer.sizes.tops ?? '',
      bottoms: customer.sizes.bottoms ?? '',
    },
  });

  const onSubmit = handleSubmit(async ({ firstName, lastName, tops, bottoms }) => {
    setFailure(undefined);
    try {
      await update.mutateAsync({ firstName, lastName, sizes: { tops, bottoms } });
      reset({ firstName, lastName, tops, bottoms });
      toast('Profile saved');
    } catch (e) {
      const apiError = toApiError(e);
      if (!applyFieldErrors(setError, apiError)) setFailure(apiError.message);
    }
  });

  return (
    <Panel as="section" title={<h3 className="h4">Your details</h3>}>
      <form onSubmit={onSubmit} noValidate>
        {failure && (
          <Alert tone="danger" role="alert" className="mb-6">
            {failure}
          </Alert>
        )}
        <FormGrid>
          <Field label="First name" error={errors.firstName?.message}>
            <Input autoComplete="given-name" {...register('firstName')} />
          </Field>
          <Field label="Last name" error={errors.lastName?.message}>
            <Input autoComplete="family-name" {...register('lastName')} />
          </Field>
          <Field label="Usual top size" hint="Preselected on tops, knitwear and outerwear.">
            <Select {...register('tops')}>
              <option value="">Not set</option>
              {TOP_SIZES.map((size) => (
                <option key={size}>{size}</option>
              ))}
            </Select>
          </Field>
          <Field label="Usual waist" hint="Preselected on trousers and jeans.">
            <Select {...register('bottoms')}>
              <option value="">Not set</option>
              {WAIST_SIZES.map((size) => (
                <option key={size}>{size}</option>
              ))}
            </Select>
          </Field>
        </FormGrid>
        <div className="row mt-8">
          <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
            Save changes
          </Button>
        </div>
      </form>
    </Panel>
  );
};

/** POST /me/email: the change only happens once the link sent to the new address is followed. */
export const ChangeEmailForm = ({ customer }: { customer: ICustomer }) => {
  const change = useChangeEmail();
  const [sentTo, setSentTo] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<IEmailValues>({ resolver: zodResolver(emailSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    setFailure(undefined);
    setSentTo(undefined);
    try {
      await change.mutateAsync(values);
      reset();
      setSentTo(values.email);
    } catch (e) {
      const apiError = toApiError(e);
      if (!applyFieldErrors(setError, apiError)) setFailure(apiError.message);
    }
  });

  return (
    <Panel as="section" title={<h3 className="h4">Email address</h3>}>
      <p className="muted mb-6">
        You sign in and get order updates at <strong>{customer.email}</strong>.
      </p>
      {sentTo && (
        <Alert tone="success" role="status" className="mb-6" title={`Check ${sentTo}.`}>
          Follow the link we sent to confirm the change. Until then we’ll keep using {customer.email}.
        </Alert>
      )}
      {failure && (
        <Alert tone="danger" role="alert" className="mb-6">
          {failure}
        </Alert>
      )}
      <form onSubmit={onSubmit} noValidate>
        <FormGrid>
          <Field label="New email" error={errors.email?.message}>
            <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
          </Field>
          <Field label="Your password" error={errors.password?.message}>
            <PasswordInput autoComplete="current-password" {...register('password')} />
          </Field>
        </FormGrid>
        <div className="row mt-8">
          <Button type="submit" variant="secondary" loading={isSubmitting}>
            Change email
          </Button>
        </div>
      </form>
    </Panel>
  );
};

/** POST /me/password. Every other session is signed out (API §2.7). */
export const ChangePasswordForm = () => {
  const rulesId = useId();
  const change = useChangePassword();
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<IPasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirm: '' },
  });
  const next = useWatch({ control, name: 'newPassword' });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setFailure(undefined);
    try {
      await change.mutateAsync({ currentPassword, newPassword });
      reset();
      toast('Password updated. Any other devices have been signed out.');
    } catch (e) {
      const apiError = toApiError(e);
      if (!applyFieldErrors(setError, apiError)) setFailure(apiError.message);
    }
  });

  return (
    <Panel as="section" title={<h3 className="h4">Change password</h3>}>
      {failure && (
        <Alert tone="danger" role="alert" className="mb-6">
          {failure}
        </Alert>
      )}
      <form onSubmit={onSubmit} noValidate>
        <FormGrid>
          <Field label="Current password" error={errors.currentPassword?.message}>
            <PasswordInput autoComplete="current-password" {...register('currentPassword')} />
          </Field>
          <div aria-hidden="true" />
          <Field label="New password" error={errors.newPassword?.message}>
            <PasswordInput
              autoComplete="new-password"
              {...(errors.newPassword ? {} : { 'aria-describedby': rulesId })}
              {...register('newPassword')}
            />
          </Field>
          <Field label="Confirm new password" error={errors.confirm?.message}>
            <PasswordInput autoComplete="new-password" {...register('confirm')} />
          </Field>
          <div className="form-grid-full">
            <PasswordStrength value={next} id={rulesId} />
          </div>
        </FormGrid>
        <div className="row mt-8">
          <Button type="submit" variant="secondary" loading={isSubmitting}>
            Update password
          </Button>
        </div>
      </form>
    </Panel>
  );
};
