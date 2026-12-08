import { Button } from '@/components/ui';
import type { IBannerSection } from '../home.types';
import './CollectionBanner.scss';

/** The mockup's `.banner`: a full-bleed photograph with a heading and a way in. */
export const CollectionBanner = ({ section }: { section: IBannerSection }) => (
  <section className="banner" aria-labelledby="banner-title">
    <img className="banner-img" src={section.image} alt="" loading="lazy" width={2000} height={900} />
    <div className="container banner-body">
      <span className="eyebrow plain">{section.eyebrow ?? 'New collection'}</span>
      <h2 className="h1" id="banner-title">
        {section.title}
      </h2>
      {section.text && <p>{section.text}</p>}
      {section.cta && (
        <Button variant="inverse" size="lg" href={section.cta.href}>
          {section.cta.label}
        </Button>
      )}
    </div>
  </section>
);
