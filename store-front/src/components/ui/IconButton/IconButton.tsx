import type { MouseEventHandler } from 'react';
import { HrefLink } from '../HrefLink';
import { Icon, type IconName } from '../Icon';
import './IconButton.scss';

interface IIconButtonBaseProps {
  icon: IconName;
  /** Required: an icon-only control has no other accessible name. Include the count in it when there is one, e.g. "Open bag, 2 items". */
  label: string;
  variant?: 'plain' | 'bordered' | 'solid';
  size?: 'sm' | 'md';
  /** A small badge on the corner. Hidden at 0. Shown to sighted users only: put it in `label` too. */
  count?: number;
  className?: string;
}

interface IIconButtonAsLink extends IIconButtonBaseProps {
  /** Renders a link instead of a button. Internal paths navigate in the app; full URLs leave it. */
  href: string;
}

interface IIconButtonAsButton extends IIconButtonBaseProps {
  href?: undefined;
  /** For toggles, such as "save to wishlist". */
  pressed?: boolean;
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  'aria-haspopup'?: 'dialog' | 'menu' | boolean;
}

export type IIconButtonProps = IIconButtonAsLink | IIconButtonAsButton;

const classNames = ({ variant = 'plain', size = 'md', className }: IIconButtonBaseProps) =>
  ['icon-btn', variant !== 'plain' && variant, size === 'sm' && 'sm', className].filter(Boolean).join(' ');

const Inner = ({ icon, size = 'md', count }: IIconButtonBaseProps) => (
  <>
    <Icon name={icon} size={size === 'sm' ? 'sm' : 'md'} />
    {count ? (
      <span className="icon-btn-count" aria-hidden="true">
        {count}
      </span>
    ) : null}
  </>
);

/** The mockup's `.icon-btn`: a round, icon-only button or link. */
export const IconButton = (props: IIconButtonProps) => {
  if (props.href !== undefined) {
    return (
      <HrefLink className={classNames(props)} href={props.href} aria-label={props.label}>
        <Inner {...props} />
      </HrefLink>
    );
  }

  return (
    <button
      className={classNames(props)}
      type={props.type ?? 'button'}
      disabled={props.disabled}
      onClick={props.onClick}
      aria-label={props.label}
      aria-pressed={props.pressed}
      aria-expanded={props['aria-expanded']}
      aria-controls={props['aria-controls']}
      aria-haspopup={props['aria-haspopup']}
    >
      <Inner {...props} />
    </button>
  );
};
