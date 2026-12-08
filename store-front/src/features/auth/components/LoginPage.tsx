import { useNavigate } from '@tanstack/react-router';
import { LinkArrow, Tabs, tabPanelProps } from '@/components/ui';
import { toast } from '@/stores';
import type { ICustomer } from '@/types';
import { usePageTitle } from '@/features/content';
import type { IAuthTab } from '../auth.schemas';
import { RegisterForm } from './RegisterForm';
import { SignInForm } from './SignInForm';

const TABS: { value: IAuthTab; label: string }[] = [
  { value: 'signin', label: 'Sign in' },
  { value: 'register', label: 'Create account' },
];

export interface ILoginPageProps {
  /** Where to go once signed in (?redirect=). /account by default. */
  redirect?: string;
  /** ?tab=register opens "Create account". */
  tab?: IAuthTab;
}

/** /login: sign in or create an account, as two tabs. */
export const LoginPage = ({ redirect, tab = 'signin' }: ILoginPageProps) => {
  usePageTitle(tab === 'register' ? 'Create an account' : 'Sign in');
  const navigate = useNavigate();

  const setTab = (next: IAuthTab) =>
    void navigate({ to: '/login', search: { redirect, tab: next === 'signin' ? undefined : next }, replace: true });

  const goOn = () => void navigate({ href: redirect ?? '/account', replace: true });

  const onSignedIn = (customer: ICustomer) => {
    toast(`Welcome back, ${customer.firstName}.`);
    goOn();
  };

  const onRegistered = (customer: ICustomer) => {
    toast(`Welcome to Sorrel, ${customer.firstName}. Check your inbox to confirm your email.`);
    goOn();
  };

  return (
    <>
      <Tabs items={TABS} value={tab} onChange={setTab} label="Account" idPrefix="auth" />

      {tab === 'signin' ? (
        <div {...tabPanelProps('auth', 'signin')}>
          <h1 className="h1 auth-title">
            Welcome <em>back</em>
          </h1>
          <p className="auth-lead">Sign in to track orders, start a return and check out faster.</p>
          <SignInForm onSignedIn={onSignedIn} />
          <div className="auth-guest">
            <span className="muted">Just here to buy something?</span>
            <LinkArrow href="/checkout">Check out as guest</LinkArrow>
          </div>
        </div>
      ) : (
        <div {...tabPanelProps('auth', 'register')}>
          <h1 className="h1 auth-title">
            Join <em>Sorrel</em>
          </h1>
          <p className="auth-lead">One account for orders, returns and your saved sizes. Takes about a minute.</p>
          <RegisterForm onRegistered={onRegistered} onSignInInstead={() => setTab('signin')} />
        </div>
      )}
    </>
  );
};
