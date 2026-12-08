import { Outlet, useLocation } from '@tanstack/react-router';
import { HrefLink, Icon, Logo, SkipLink } from '@/components/ui';
import './MinimalFrame.scss';

export interface IMinimalHeaderProps {
  /** "Back to bag" on checkout. Left out on the payment screen, where there's no going back. */
  back?: { label: string; href: string };
  /** Shown on the right beside a lock: "Secure checkout". */
  secureLabel?: string;
  /** The payment screen's logo isn't a link: leaving mid-payment shouldn't be one click away. */
  logoHref?: string;
}

/** The mockup's `.header-min`: back link, logo, "Secure checkout". Used on checkout and payment. */
export const MinimalHeader = ({ back, secureLabel = 'Secure checkout', logoHref = '/' }: IMinimalHeaderProps) => (
  <header className="header-min">
    <div className="container header-min-inner">
      {back ? (
        <HrefLink className="header-min-back" href={back.href}>
          <Icon name="arrow-left" size="sm" /> <span>{back.label}</span>
        </HrefLink>
      ) : (
        <span />
      )}
      <Logo href={logoHref || undefined} />
      <span className="header-min-secure">
        <Icon name="lock" size="sm" /> <span className="hide-mobile">{secureLabel}</span>
      </span>
    </div>
  </header>
);

/** The mockup's `.footer-min`: policy links and a way to get help, under the checkout form. */
export const MinimalFooter = () => (
  <footer className="footer-min">
    <div className="footer-min-inner">
      <ul>
        <li>
          <HrefLink href="/pages/returns">Returns policy</HrefLink>
        </li>
        <li>
          <HrefLink href="/pages/shipping">Shipping</HrefLink>
        </li>
        <li>
          <HrefLink href="/pages/privacy">Privacy</HrefLink>
        </li>
        <li>
          <HrefLink href="/pages/terms">Terms</HrefLink>
        </li>
      </ul>
      <span>
        Need help?{' '}
        <HrefLink className="link" href="/help">
          Contact us
        </HrefLink>{' '}
        or call 1-800-555-0142
      </span>
    </div>
  </footer>
);

/** The frame for routes/_checkout/: the minimal header and the page. No site navigation to leak out of checkout. */
export const CheckoutLayout = () => {
  const { pathname } = useLocation();
  const paying = pathname.startsWith('/checkout/payment');
  return (
    <>
      <SkipLink />
      {paying ? (
        <MinimalHeader secureLabel="Secure payment" logoHref="" />
      ) : (
        <MinimalHeader back={{ label: 'Back to bag', href: '/cart' }} />
      )}
      <main id="main">
        <Outlet />
      </main>
    </>
  );
};
