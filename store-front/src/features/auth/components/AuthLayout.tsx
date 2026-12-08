import { Outlet, useLocation } from '@tanstack/react-router';
import { HrefLink, Icon, Logo, SkipLink, type IconName } from '@/components/ui';
import './Auth.scss';

const PERKS: { icon: IconName; text: string }[] = [
  { icon: 'package', text: 'Track orders and start returns in two clicks' },
  { icon: 'ruler', text: 'We remember your sizes across every category' },
  { icon: 'bell', text: 'First to know about restocks and small-batch drops' },
  { icon: 'scissors', text: 'Book a free repair straight from your order history' },
];

const IMAGES = {
  login: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1400&h=1800&q=74',
  other: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&h=1800&q=74',
};

/** The split sign-in frame around every page in routes/_auth/: the form on the left, a photograph on the right. */
export const AuthLayout = () => {
  const { pathname } = useLocation();
  const onLogin = pathname === '/login';

  return (
    <>
      <SkipLink />
      <main className="auth" id="main">
        <section className="auth-panel">
          <header className="auth-top">
            <Logo href="/" />
            {onLogin ? (
              <HrefLink className="auth-back" href="/">
                <Icon name="arrow-left" size="sm" /> Back to shop
              </HrefLink>
            ) : (
              <HrefLink className="auth-back" href="/login">
                <Icon name="arrow-left" size="sm" /> Back to sign in
              </HrefLink>
            )}
          </header>

          <div className="auth-body">
            <Outlet />
          </div>

          <footer className="auth-foot">
            <span>© {new Date().getFullYear()} Sorrel Clothing Co.</span>
            <HrefLink href="/pages/privacy">Privacy</HrefLink>
            <HrefLink href="/pages/terms">Terms</HrefLink>
            <HrefLink href="/help">Help</HrefLink>
          </footer>
        </section>

        <aside className="auth-aside" aria-hidden="true">
          <div className="media">
            <img src={onLogin ? IMAGES.login : IMAGES.other} alt="" />
          </div>
          {onLogin && (
            <div className="auth-card">
              <span className="eyebrow">With an account</span>
              <h2 className="h3">
                A few things get <em>easier</em>
              </h2>
              <ul>
                {PERKS.map((perk) => (
                  <li key={perk.icon}>
                    <Icon name={perk.icon} /> {perk.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </main>
    </>
  );
};
