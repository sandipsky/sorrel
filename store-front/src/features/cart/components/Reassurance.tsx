import { HrefLink, Icon } from '@/components/ui';

/** The mockup's `.cart-trust`: why it's safe to check out. */
export const Reassurance = () => (
  <ul className="cart-trust">
    <li>
      <Icon name="shield" />
      <span>
        <strong>Encrypted, secure payment</strong>
        <br />
        <span className="muted">We never store your card details.</span>
      </span>
    </li>
    <li>
      <Icon name="returns" />
      <span>
        <strong>Free returns for 30 days</strong>
        <br />
        <span className="muted">Prepaid label in every box.</span>
      </span>
    </li>
    <li>
      <Icon name="chat" />
      <span>
        <strong>Need a hand?</strong>
        <br />
        <span className="muted">
          <HrefLink className="link" href="/help">
            Contact us
          </HrefLink>{' '}
          or call 1-800-555-0142.
        </span>
      </span>
    </li>
  </ul>
);
