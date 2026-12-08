import type { MouseEventHandler, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { HrefLink } from '../HrefLink';
import { Icon } from '../Icon';
import './LinkArrow.scss';

export interface ILinkArrowProps {
  /** Renders a link; leave it out for a button. */
  href?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  /** "left" puts a back arrow before the text: "← Continue shopping". */
  direction?: 'right' | 'left';
  className?: string;
  children: ReactNode;
}

/** The mockup's `.link-arrow`: an uppercase text action with an arrow that travels on hover. */
export const LinkArrow = ({ href, onClick, direction = 'right', className, children }: ILinkArrowProps) => {
  const classes = cx('link-arrow', direction === 'left' && 'left', className);
  const inner =
    direction === 'left' ? (
      <>
        <Icon name="arrow-left" /> {children}
      </>
    ) : (
      <>
        {children} <Icon name="arrow-right" />
      </>
    );
  if (href !== undefined)
    return (
      <HrefLink className={classes} href={href} onClick={onClick}>
        {inner}
      </HrefLink>
    );
  return (
    <button type="button" className={classes} onClick={onClick}>
      {inner}
    </button>
  );
};
