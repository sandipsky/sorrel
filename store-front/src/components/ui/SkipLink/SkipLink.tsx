import type { ReactNode } from 'react';

export interface ISkipLinkProps {
  /** The id of the element to jump to. Browsers move the Tab starting point there, so it needs no tabIndex. */
  targetId?: string;
  children?: ReactNode;
}

/**
 * The first focusable element on the page; hidden until focused (`.skip-link` in styles/_base.scss).
 * A plain anchor on purpose: the router must not treat the jump as a navigation.
 */
export const SkipLink = ({ targetId = 'main', children = 'Skip to content' }: ISkipLinkProps) => (
  <a className="skip-link" href={`#${targetId}`}>
    {children}
  </a>
);
