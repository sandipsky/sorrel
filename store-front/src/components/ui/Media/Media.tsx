import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';
import type { IImage } from '@/types';

export type IMediaRatio = '4x5' | '3x4' | '1x1' | '3x2' | '16x9' | '2x3';

export interface IMediaProps {
  image: IImage | null | undefined;
  ratio?: IMediaRatio;
  /** Above the fold: load at once, with high priority. Otherwise lazy. */
  priority?: boolean;
  /** The image's rendered width at each breakpoint, for the browser to pick a size. */
  sizes?: string;
  /** Overrides the image's own alt text. Pass "" for a decorative image. */
  alt?: string;
  className?: string;
  imgClassName?: string;
  /** Overlays inside the frame: badges, buttons. */
  children?: ReactNode;
}

/**
 * The mockup's `.media` frame (styled in styles/_base.scss): every image sits in a fixed ratio,
 * so the layout never shifts while it loads.
 */
export const Media = ({ image, ratio = '4x5', priority, sizes, alt, className, imgClassName, children }: IMediaProps) => (
  <div className={cx('media', `ratio-${ratio}`, className)}>
    {image && (
      <img
        className={imgClassName}
        src={image.url}
        alt={alt ?? image.alt}
        width={image.width}
        height={image.height}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        sizes={sizes}
      />
    )}
    {children}
  </div>
);
