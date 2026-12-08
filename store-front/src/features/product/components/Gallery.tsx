import { useState } from 'react';
import { productBadge } from '@/components/commerce';
import { Badge, IconButton } from '@/components/ui';
import type { IImage, IProduct } from '@/types';
import { resized } from '../product.utils';
import { ZoomModal } from './ZoomModal';
import './Gallery.scss';

export interface IGalleryProps {
  product: IProduct;
  images: IImage[];
  /** For the alt text: "Belted Wool Trench in Camel". */
  colorName?: string;
}

/** The mockup's `.pdp-gallery`: thumbnails, the main image with previous / next, and a zoom. */
export const Gallery = ({ product, images, colorName }: IGalleryProps) => {
  const [picked, setPicked] = useState(0);
  const [zoom, setZoom] = useState(false);
  const count = images.length;
  // A new colour may have fewer photos
  const index = count ? picked % count : 0;
  const current = images[index];
  const badge = productBadge(product);
  const alt = (img: IImage | undefined) =>
    img?.alt || `${product.name}${colorName ? ` in ${colorName}` : ''}`;

  const step = (by: number) => setPicked((index + by + count) % count);

  return (
    <section className="pdp-gallery" aria-label="Product images">
      {count > 1 && (
        <div className="pdp-thumbs" role="tablist" aria-label="Choose image">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              className="pdp-thumb"
              role="tab"
              aria-selected={i === index}
              aria-label={`Image ${i + 1} of ${count}`}
              onClick={() => setPicked(i)}
            >
              <img src={resized(img.url, 160, 200)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      <div className="pdp-stage">
        <button type="button" className="pdp-stage-media media" onClick={() => setZoom(true)} aria-label="Zoom image">
          {current && (
            <img
              key={current.url}
              src={current.url}
              alt={alt(current)}
              width={current.width}
              height={current.height}
              fetchPriority={index === 0 ? 'high' : undefined}
            />
          )}
        </button>
        {badge && (
          <div className="pdp-stage-badges">
            <Badge tone={badge.tone}>{badge.text}</Badge>
          </div>
        )}
        <IconButton className="pdp-zoom" variant="solid" icon="expand" label="Zoom image" onClick={() => setZoom(true)} />
        {count > 1 && (
          <div className="pdp-stage-nav">
            <IconButton variant="solid" icon="arrow-left" label="Previous image" onClick={() => step(-1)} />
            <span className="pdp-counter num" aria-live="polite">
              {index + 1} / {count}
            </span>
            <IconButton variant="solid" icon="arrow-right" label="Next image" onClick={() => step(1)} />
          </div>
        )}
      </div>

      <ZoomModal open={zoom} onClose={() => setZoom(false)} image={current} alt={alt(current)} />
    </section>
  );
};
