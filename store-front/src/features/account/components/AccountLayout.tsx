import { Outlet, useLocation } from '@tanstack/react-router';
import { PageHead } from '@/components/layout';
import { Alert, Button, EmptyState } from '@/components/ui';
import { useCustomer, useResendVerification } from '@/features/auth';
import { formatDate, toApiError } from '@/lib';
import { toast } from '@/stores';
import { AccountNav } from './AccountNav';
import './Account.scss';

/** "Confirm your email": shown until the customer follows the link from their welcome email. */
const VerifyBanner = ({ email }: { email: string }) => {
  const resend = useResendVerification();
  return (
    <Alert tone="warning" className="account-verify" title="Confirm your email address.">
      We sent a link to {email}.{' '}
      <button
        type="button"
        className="link"
        disabled={resend.isPending}
        onClick={() =>
          resend.mutate(undefined, {
            onSuccess: () => toast('A new link is on its way. Check your inbox.'),
            onError: (e) => toast(toApiError(e).message),
          })
        }
      >
        Send it again
      </button>
    </Alert>
  );
};

/**
 * The frame for routes/_shop/account/: greeting, section nav and the section. routes/_shop/account.tsx
 * already sends signed-out visitors to /login; this covers a session that ends while the page is open.
 */
export const AccountLayout = () => {
  const { customer } = useCustomer();
  const { href } = useLocation();

  if (!customer) {
    return (
      <div className="container">
        <EmptyState
          icon="user"
          title="You’re signed out"
          action={<Button href={`/login?redirect=${encodeURIComponent(href)}`}>Sign in</Button>}
        >
          Sign in again to see your orders, addresses and details.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="container">
      <PageHead
        crumbs={[{ label: 'Home', href: '/' }, { label: 'Account' }]}
        title={
          <>
            Hello, <em>{customer.firstName}</em>
          </>
        }
        aside={
          <p className="page-head-desc small">
            Member since {formatDate(customer.createdAt, { month: 'long', year: 'numeric' })}
            <br />
            {customer.email}
          </p>
        }
      />
      {!customer.emailVerified && <VerifyBanner email={customer.email} />}
      <div className="account">
        <AccountNav />
        <div className="account-main">
          <Outlet />
        </div>
      </div>
    </div>
  );
};
