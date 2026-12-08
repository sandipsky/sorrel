import { useEffect, useRef } from 'react';
import { Button, Icon, Spinner } from '@/components/ui';
import { toApiError } from '@/lib';
import { toast } from '@/stores';
import { usePageTitle } from '@/features/content';
import { useCustomer, useResendVerification, useVerifyEmail } from '../auth.query';

export interface IVerifyEmailPageProps {
  /** From the emailed link: /verify-email?token=… */
  token?: string;
}

/**
 * /verify-email: confirms the address as soon as the page opens. The token works once, so the
 * request is sent once even when React runs the effect twice in development.
 */
export const VerifyEmailPage = ({ token }: IVerifyEmailPageProps) => {
  usePageTitle('Verify your email');
  const verify = useVerifyEmail();
  const resend = useResendVerification();
  const { isSignedIn } = useCustomer();
  const sent = useRef(false);

  useEffect(() => {
    if (!token || sent.current) return;
    sent.current = true;
    verify.mutate(token);
  }, [token, verify]);

  const onResend = () =>
    resend.mutate(undefined, {
      onSuccess: () => toast('A new link is on its way. Check your inbox.'),
      onError: (e) => toast(toApiError(e).message),
    });

  if (token && (verify.isIdle || verify.isPending)) {
    return (
      <div className="auth-sent">
        <Spinner label="Confirming your email" />
        <h1 className="h2">Confirming your email…</h1>
      </div>
    );
  }

  if (verify.isSuccess) {
    return (
      <div className="auth-sent" role="status">
        <div className="empty-icon">
          <Icon name="check" size="lg" />
        </div>
        <h1 className="h2">
          Your email is <em>confirmed</em>
        </h1>
        <p className="muted">
          Thanks, {verify.data.firstName}. We’ll send order updates to <strong>{verify.data.email}</strong>.
        </p>
        <Button href={isSignedIn ? '/account' : '/login'} size="lg" block className="mt-4">
          {isSignedIn ? 'Go to your account' : 'Sign in'}
        </Button>
        <Button href="/" variant="ghost" block>
          Continue shopping
        </Button>
      </div>
    );
  }

  const message = verify.error
    ? toApiError(verify.error).message
    : 'This link is incomplete. Copy the whole link from the email.';

  return (
    <div className="auth-sent failed" role="alert">
      <div className="empty-icon">
        <Icon name="alert" size="lg" />
      </div>
      <h1 className="h2">
        That link didn’t <em>work</em>
      </h1>
      <p className="muted">{message}</p>
      {isSignedIn ? (
        <Button size="lg" block className="mt-4" onClick={onResend} loading={resend.isPending}>
          Send a new link
        </Button>
      ) : (
        <Button href="/login?redirect=%2Faccount" size="lg" block className="mt-4">
          Sign in to get a new link
        </Button>
      )}
    </div>
  );
};
