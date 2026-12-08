import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Checkbox, Field, FormGrid, HrefLink, Input, PasswordInput } from '@/components/ui';
import { applyFieldErrors, toApiError } from '@/lib';
import type { IApiError, ICustomer } from '@/types';
import { useRegister } from '../auth.query';
import { registerSchema, type IRegisterValues } from '../auth.schemas';
import { PasswordStrength } from './PasswordStrength';

export interface IRegisterFormProps {
  onRegistered: (customer: ICustomer) => void;
  /** "An account with that email already exists": offers the sign-in tab. */
  onSignInInstead: () => void;
}

/** Name, email, password with the strength meter, and the newsletter opt-in. */
export const RegisterForm = ({ onRegistered, onSignInInstead }: IRegisterFormProps) => {
  const rulesId = useId();
  const registerAccount = useRegister();
  const [failure, setFailure] = useState<IApiError>();
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<IRegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '', marketing: false },
  });
  const password = useWatch({ control, name: 'password' });

  const onSubmit = handleSubmit(async (values) => {
    setFailure(undefined);
    try {
      onRegistered(await registerAccount.mutateAsync(values));
    } catch (e) {
      const apiError = toApiError(e);
      const matched = applyFieldErrors(setError, apiError);
      if (apiError.code === 'email_taken' || !matched) setFailure(apiError);
    }
  });

  return (
    <>
      {failure && (
        <Alert tone="danger" role="alert" className="auth-alert">
          {failure.message}
          {failure.code === 'email_taken' && (
            <>
              {' '}
              <button type="button" className="link" onClick={onSignInInstead}>
                Go to sign in
              </button>
            </>
          )}
        </Alert>
      )}

      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <FormGrid>
          <Field label="First name" error={errors.firstName?.message}>
            <Input autoComplete="given-name" {...register('firstName')} />
          </Field>
          <Field label="Last name" error={errors.lastName?.message}>
            <Input autoComplete="family-name" {...register('lastName')} />
          </Field>
        </FormGrid>
        <Field label="Email" error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="name@example.com"
            {...register('email')}
          />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {/* The rules describe the field until there's an error, which then takes over aria-describedby. */}
          <PasswordInput
            autoComplete="new-password"
            {...(errors.password ? {} : { 'aria-describedby': rulesId })}
            {...register('password')}
          />
        </Field>
        <PasswordStrength value={password} id={rulesId} />
        <Checkbox
          label={
            <>
              Email me about new collections and restocks. <span className="muted">10% off your first order.</span>
            </>
          }
          {...register('marketing')}
        />
        <Button type="submit" size="lg" block loading={isSubmitting}>
          Create account
        </Button>
        <p className="small muted text-center">
          By creating an account you agree to our{' '}
          <HrefLink className="link" href="/pages/terms">
            Terms
          </HrefLink>{' '}
          and{' '}
          <HrefLink className="link" href="/pages/privacy">
            Privacy Policy
          </HrefLink>
          .
        </p>
      </form>
    </>
  );
};
