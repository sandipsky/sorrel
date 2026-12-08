import { HrefLink, Icon, IconButton, PayMarks } from '@/components/ui';
import { NewsletterForm } from '../NewsletterForm';
import type { INavColumn, INavLink, ISocialLink } from '../layout.types';
import './Footer.scss';

export interface IFooterProps {
  /** The link columns, from GET /navigation. Up to three sit beside the fixed "Visit" column. */
  columns: INavColumn[];
  /** Privacy, terms … in the bottom bar. */
  legalLinks: INavLink[];
  socialLinks?: ISocialLink[];
  payMethods?: string[];
}

/** The dark site footer: newsletter and link columns, then a bottom bar with legal links, payment marks and social links. */
export const Footer = ({ columns, legalLinks, socialLinks = [], payMethods = [] }: IFooterProps) => (
  <footer className="footer on-dark">
    <div className="container">
      <div className="footer-top">
        <div className="footer-news">
          <span className="eyebrow">Newsletter</span>
          <h2 className="h2">
            Letters from the <em>studio</em>
          </h2>
          <p className="muted">
            New collections, restocks and the occasional essay on making things properly. Twice a month. 10% off your
            first order.
          </p>
          <NewsletterForm />
          <p className="footer-consent">
            By subscribing you agree to our <HrefLink href="/pages/privacy">Privacy Policy</HrefLink>. Unsubscribe any
            time.
          </p>
        </div>

        <div className="footer-cols">
          {columns.map((column) => (
            <nav key={column.title} className="footer-col" aria-label={column.title}>
              <h3 className="label">{column.title}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <HrefLink href={link.href}>{link.label}</HrefLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          {/* TODO: the flagship store's details belong in content (GET /config or /pages/story) */}
          <div className="footer-col">
            <h3 className="label">Visit</h3>
            <address>
              14 Tanner Row
              <br />
              Portland, OR 97209
            </address>
            <p className="small mt-3">
              Mon–Sat 10–7
              <br />
              Sun 11–5
            </p>
            <p className="mt-3">
              <HrefLink className="link" href="/about#stores">
                All stores
              </HrefLink>
            </p>
          </div>
        </div>
      </div>
    </div>

    <div className="footer-bottom">
      <div className="container row between wrap">
        <ul>
          <li>© {new Date().getFullYear()} Sorrel Clothing Co.</li>
          {legalLinks.map((link) => (
            <li key={link.href}>
              <HrefLink href={link.href}>{link.label}</HrefLink>
            </li>
          ))}
        </ul>
        {payMethods.length > 0 && <PayMarks methods={payMethods} />}
        <div className="row" style={{ gap: 'var(--sp-5)' }}>
          {/* Plain text until a market and currency switcher is decided (REQUIREMENTS §13) */}
          <span className="footer-locale">
            <Icon name="globe" size="sm" /> United States · USD $
          </span>
          {socialLinks.length > 0 && (
            <div className="footer-social">
              {socialLinks.map((social) => (
                <IconButton key={social.href} size="sm" icon={social.icon} label={social.label} href={social.href} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  </footer>
);
