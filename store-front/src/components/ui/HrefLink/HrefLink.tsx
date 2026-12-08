import type { AnchorHTMLAttributes } from 'react';
import { Link, type ActiveOptions } from '@tanstack/react-router';

export interface IHrefLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** An app path, with optional ?query and #hash ("/help#returns"), or a full URL ("https://…"). */
  href: string;
  /** How closely the current URL must match for the link to get aria-current="page". App paths only. */
  activeOptions?: ActiveOptions;
}

const hasScheme = (href: string) => /^([a-z][a-z\d+.-]*:|\/\/)/i.test(href);

/**
 * A link from a plain string, such as the ones GET /navigation returns.
 * Use the router's <Link to="…"> when the destination is known in code: it is type-checked.
 *
 * App paths go through the router, so they navigate without a reload, preload on hover and
 * mark themselves active. Full URLs render a plain <a>.
 */
export const HrefLink = ({ href, activeOptions, ...props }: IHrefLinkProps) => {
  if (hasScheme(href)) return <a href={href} {...props} />;

  // At runtime `href` wins: the router parses it into path, search and hash (router-core's
  // buildLocation). `to="."` is only there because the types require a `to`.
  return <Link {...props} to="." href={href} activeOptions={activeOptions} />;
};
