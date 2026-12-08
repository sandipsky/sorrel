import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { Alert, Button, Field, HrefLink, Icon, PasswordInput } from '@/components/ui';
import { applyFieldErrors, toApiError } from '@/lib';
import { toast } from '@/stores';
import { usePageTitle } from '@/features/content';
import { useResetPassword } from '../auth.query';
import { resetPasswordSchema, type IResetPasswordValues } from '../auth.schemas';
import { PasswordStrength } from './PasswordStrength';

/** The link is missing, wrong or used up: one way forward, a new link. */
const BadLink = ({ message }: { message: string }) => (
  <div className="auth-sent failed" role="alert">
    <div className="empty-icon">
      <Icon name="alert" size="lg" />
    </div>
    <h1 className="h2">
      That link has <em>expired</em>
    </h1>
    <p className="muted">{message}</p>
    <Button href="/forgot-password" size="lg" block className="mt-4">
      Send a new link
    </Button>
  </div>
);

export interface IResetPasswordPageProps {
  /** From the emailed link: /reset-password?token=… */
  token?: string;
}

/** /reset-password: two password fields and the strength meter. Signs in on success (API §2.1). */
export const ResetPasswordPage = ({ token }: IResetPasswordPageProps) => {
  usePageTitle('Choose a new password');
  const navigate = useNavigate();
  const rulesId = useId();
  const reset = useResetPassword();
  const [tokenError, setTokenError] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<IResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirm: '' },
  });
  const password = useWatch({ control, name: 'password' });

  if (!token) return <BadLink message="This link is incomplete. Copy the whole link from the email, or ask for a new one." />;
  if (tokenError) return <BadLink message={tokenError} />;

  const onSubmit = handleSubmit(async ({ password: next }) => {
    setFailure(undefined);
    try {
      const customer = await reset.mutateAsync({ token, password: next });
      toast(`Password changed. You’re signed in, ${customer.firstName}.`);
      void navigate({ to: '/account', replace: true });
    } catch (e) {
      const apiError = toApiError(e);
      if (apiError.code === 'token_invalid') setTokenError(apiError.message);
      else if (!applyFieldErrors(setError, apiError)) setFailure(apiError.message);
    }
  });

  return (
    <>
      <h1 className="h1 auth-title">
        Choose a new <em>password</em>
      </h1>
      <p className="auth-lead">Make it at least 8 characters. You’ll be signed in once it’s saved.</p>
      {failure && (
        <Alert tone="danger" role="alert" className="auth-alert">
          {failure}
        </Alert>
      )}
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <Field label="New password" error={errors.password?.message}>
          <PasswordInput
            autoComplete="new-password"
            {...(errors.password ? {} : { 'aria-describedby': rulesId })}
            {...register('password')}
          />
        </Field>
        <PasswordStrength value={password} id={rulesId} />
        <Field label="Confirm new password" error={errors.confirm?.message}>
          <PasswordInput autoComplete="new-password" {...register('confirm')} />
        </Field>
        <Button type="submit" size="lg" block loading={isSubmitting}>
          Save password
        </Button>
      </form>
      <p className="small muted mt-6">
        Remembered it?{' '}
        <HrefLink className="link" href="/login">
          Sign in
        </HrefLink>
      </p>
    </>
  );
};
