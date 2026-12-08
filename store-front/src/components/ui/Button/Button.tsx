import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import { HrefLink } from '../HrefLink';
import { Icon, type IconName } from '../Icon';
import './Button.scss';

export type IButtonVariant = 'primary' | 'secondary' | 'accent' | 'ghost' | 'inverse' | 'inverse-outline';

interface IButtonOwnProps {
  variant?: IButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  /** Full width. */
  block?: boolean;
  /** Shows a spinner, sets aria-busy and blocks clicks. The label stays for screen readers. */
  loading?: boolean;
  /** An icon before the label. */
  icon?: IconName;
  /** An icon after the label. */
  iconEnd?: IconName;
  className?: string;
  children?: ReactNode;
}

type IButtonAsLink = IButtonOwnProps & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: string };
type IButtonAsButton = IButtonOwnProps & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
export type IButtonProps = IButtonAsLink | IButtonAsButton;

/** The mockup's `.btn`. Renders a link when `href` is set. */
export const Button = (props: IButtonProps) => {
  const { variant = 'primary', size = 'md', block, loading, icon, iconEnd, className, children, ...rest } = props;
  const classes = cx(
    'btn',
    variant !== 'primary' && variant,
    size !== 'md' && size,
    block && 'block',
    loading && 'is-loading',
    className,
  );
  const inner = (
    <>
      {icon && <Icon name={icon} />}
      {children}
      {iconEnd && <Icon name={iconEnd} />}
    </>
  );

  if (rest.href !== undefined) {
    const { href, ...anchor } = rest as IButtonAsLink;
    return (
      <HrefLink className={classes} href={href} aria-busy={loading || undefined} {...anchor}>
        {inner}
      </HrefLink>
    );
  }

  const { type = 'button', onClick, ...button } = rest as IButtonAsButton;
  return (
    <button
      className={classes}
      type={type}
      aria-busy={loading || undefined}
      onClick={loading ? (e) => e.preventDefault() : onClick}
      {...button}
    >
      {inner}
    </button>
  );
};
