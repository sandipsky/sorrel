import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Field, HrefLink, Input, PasswordInput } from '@/components/ui';
import { applyFieldErrors, toApiError } from '@/lib';
import type { ICustomer } from '@/types';
import { useLogin } from '../auth.query';
import { signInSchema, type ISignInValues } from '../auth.schemas';

export interface ISignInFormProps {
  onSignedIn: (customer: ICustomer) => void;
}

/** Email and password. A wrong pair is one message above the form, never a hint at which field was wrong. */
export const SignInForm = ({ onSignedIn }: ISignInFormProps) => {
  const login = useLogin();
  const [failure, setFailure] = useState<'credentials' | string>();
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ISignInValues>({ resolver: zodResolver(signInSchema), defaultValues: { email: '', password: '' } });

  const onSubmit = handleSubmit(async (values) => {
    setFailure(undefined);
    try {
      onSignedIn(await login.mutateAsync(values));
    } catch (e) {
      const apiError = toApiError(e);
      if (apiError.code === 'invalid_credentials') {
        setFailure('credentials');
        setFocus('password', { shouldSelect: true });
      } else if (!applyFieldErrors(setError, apiError)) {
        setFailure(apiError.message);
      }
    }
  });

  return (
    <>
      {failure === 'credentials' ? (
        <Alert tone="danger" role="alert" className="auth-alert" title="That email and password don’t match.">
          Try again, or{' '}
          <HrefLink className="link" href="/forgot-password">
            reset your password
          </HrefLink>
          .
        </Alert>
      ) : (
        failure && (
          <Alert tone="danger" role="alert" className="auth-alert">
            {failure}
          </Alert>
        )
      )}

      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <PasswordInput autoComplete="current-password" {...register('password')} />
        </Field>
        <div className="auth-row end">
          <HrefLink className="link" href="/forgot-password">
            Forgot password?
          </HrefLink>
        </div>
        <Button type="submit" size="lg" block loading={isSubmitting}>
          Sign in
        </Button>
      </form>
    </>
  );
};
