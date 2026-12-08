import { icons, type IconName } from './icons';

export interface IIconProps {
  name: IconName;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Gives the icon a text alternative. Leave it out when the icon sits next to visible text or inside a labelled control. */
  label?: string;
  className?: string;
}

/**
 * The mockup's `.icon` (styled in styles/_base.scss). Decorative by default.
 * The drawings are static strings from icons.ts, so injecting them is safe.
 */
export const Icon = ({ name, size = 'md', label, className }: IIconProps) => {
  const classes = ['icon', size !== 'md' && size, className].filter(Boolean).join(' ');
  const a11y = label
    ? { role: 'img', 'aria-label': label }
    : { 'aria-hidden': true as const, focusable: 'false' as const };

  return (
    <svg
      className={classes}
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      {...a11y}
      dangerouslySetInnerHTML={{ __html: icons[name] }}
    />
  );
};
