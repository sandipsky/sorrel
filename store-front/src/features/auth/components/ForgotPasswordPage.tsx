import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Field, HrefLink, Icon, Input } from '@/components/ui';
import { toApiError } from '@/lib';
import { toast } from '@/stores';
import { usePageTitle } from '@/features/content';
import { useForgotPassword } from '../auth.query';
import { forgotPasswordSchema, type IForgotPasswordValues } from '../auth.schemas';

/**
 * /forgot-password: asks for the email, then says the same thing whether or not it has an
 * account (the API always answers 204), so nobody can find out who shops here.
 */
export const ForgotPasswordPage = () => {
  usePageTitle('Reset your password');
  const forgot = useForgotPassword();
  const [sentTo, setSentTo] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<IForgotPasswordValues>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: '' } });

  const onSubmit = handleSubmit(async ({ email }) => {
    setFailure(undefined);
    try {
      await forgot.mutateAsync(email);
      setSentTo(email);
    } catch (e) {
      setFailure(toApiError(e).message);
    }
  });

  const resend = () => {
    if (!sentTo) return;
    forgot.mutate(sentTo, {
      onSuccess: () => toast('Sent again — check your inbox.'),
      onError: (e) => toast(toApiError(e).message),
    });
  };

  if (sentTo) {
    return (
      <div className="auth-sent" role="status">
        <div className="empty-icon">
          <Icon name="mail" size="lg" />
        </div>
        <h1 className="h2">
          Check your <em>inbox</em>
        </h1>
        <p className="muted">
          If there’s an account for <strong>{sentTo}</strong>, a reset link is on its way. It expires in an hour.
        </p>
        <Button href="/login" size="lg" block className="mt-4">
          Back to sign in
        </Button>
        <p className="small muted">
          Nothing after a few minutes? Check spam, or{' '}
          <button type="button" className="link" onClick={resend} disabled={forgot.isPending}>
            send it again
          </button>
          .
        </p>
      </div>
    );
  }

  return (
    <>
      <h1 className="h1 auth-title">
        Forgot your <em>password?</em>
      </h1>
      <p className="auth-lead">
        It happens. Enter the email you signed up with and we’ll send a link to choose a new one.
      </p>
      {failure && (
        <Alert tone="danger" role="alert" className="auth-alert">
          {failure}
        </Alert>
      )}
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <Field label="Email" error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="name@example.com"
            {...register('email')}
          />
        </Field>
        <Button type="submit" size="lg" block loading={isSubmitting}>
          Send reset link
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
