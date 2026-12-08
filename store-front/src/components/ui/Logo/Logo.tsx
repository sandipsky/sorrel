import type { MouseEventHandler } from 'react';
import { HrefLink } from '../HrefLink';
import './Logo.scss';

export interface ILogoProps {
  size?: 'md' | 'lg';
  /** Makes the logo a link. */
  href?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  className?: string;
}

/** The wordmark: live text, not an image. */
export const Logo = ({ size = 'md', href, onClick, className }: ILogoProps) => {
  const classes = ['logo', size === 'lg' && 'lg', className].filter(Boolean).join(' ');
  const mark = (
    <>
      Sorrel<i>.</i>
    </>
  );

  if (!href) return <span className={classes}>{mark}</span>;

  return (
    <HrefLink className={classes} href={href} aria-label="Sorrel — home" onClick={onClick}>
      {mark}
    </HrefLink>
  );
};
